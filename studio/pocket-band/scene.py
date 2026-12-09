#!/usr/bin/env python3
"""POCKET BAND: deterministic character-played musical interface.
Render: blender -b -t 8 --python scene.py -- --frames 1,120,300,570,765
Animation: blender -b -t 8 --python scene.py -- --start 1 --end 780
All picture contacts and musical notes are read from timeline.json.
"""
import bpy, math, json, sys, argparse, time
from pathlib import Path
from mathutils import Vector
ROOT = Path(__file__).resolve().parent
D = json.loads((ROOT / 'timeline.json').read_text())
FPS = D['fps']
EVENT_BY_ID = {e['id']:e for e in D['events']}
PLAY_TIME = EVENT_BY_ID['play']['time']
EXPORT_TIME = EVENT_BY_ID['export-start']['time']
COMPLETE_TIME = EVENT_BY_ID['export-complete']['time']
SILENCE_START, SILENCE_END = D['silence'][0]
DEPTH_START, DEPTH_END = D['depth_transition']
RETURN_START, RETURN_END = D['return_transition']
NOTE_START = min(e['time'] for e in D['events'] if e['type']=='note')
DRUM_START = min(e['time'] for e in D['events'] if e['type'] in ('hat','clap','kick'))
BEAT = 60 / D['bpm']
INSTRUMENT_SWITCH = NOTE_START - BEAT
p = argparse.ArgumentParser(); p.add_argument('--frames', default=''); p.add_argument('--start', type=int, default=1); p.add_argument('--end', type=int, default=1); p.add_argument('--width', type=int, default=720); p.add_argument('--height', type=int, default=900); p.add_argument('--engine', default='workbench'); p.add_argument('--samples',type=int,default=16); p.add_argument('--out', default=str(ROOT/'frames')); p.add_argument('--save',action='store_true')
A = p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=Path(A.out); OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for data in list(bpy.data.materials): bpy.data.materials.remove(data)
S=bpy.context.scene
S.render.resolution_x=A.width; S.render.resolution_y=A.height; S.render.resolution_percentage=100
S.render.fps=FPS; S.frame_start=1; S.frame_end=round(D['duration']*FPS)
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGB'; S.render.image_settings.compression=20
S.render.film_transparent=False
S.view_settings.view_transform='Standard'; S.view_settings.look='Medium High Contrast' if 'Medium High Contrast' in [i.name for i in S.view_settings.bl_rna.properties['look'].enum_items] else 'None'; S.view_settings.exposure=.8; S.view_settings.gamma=1
# Workbench's studio shadow pass is deliberately chosen for a crisp miniature-toy finish.
if A.engine=='workbench':
 S.render.engine='BLENDER_WORKBENCH'; sh=S.display.shading
 S.display.render_aa=str(A.samples if A.samples in (5,8,11,16,32) else 16)
 sh.light='STUDIO'; sh.studio_light='paint.sl'; sh.studiolight_rotate_z=math.radians(20)
 sh.color_type='MATERIAL'; sh.show_shadows=True; sh.shadow_intensity=.35
 sh.show_cavity=True; sh.cavity_type='BOTH'; sh.cavity_ridge_factor=.3; sh.cavity_valley_factor=.55; sh.curvature_ridge_factor=.4; sh.curvature_valley_factor=.65
 sh.show_specular_highlight=False; sh.show_object_outline=False; sh.background_type='WORLD'
 S.display.light_direction=(-.5,-.4,-1)
else:
 S.render.engine='BLENDER_EEVEE_NEXT'; S.eevee.taa_render_samples=A.samples
S.world.color=(.82,.80,.74)
if S.world.use_nodes:
 S.world.node_tree.nodes['Background'].inputs[0].default_value=(.82,.80,.74,1)
 S.world.node_tree.nodes['Background'].inputs[1].default_value=.7

def rgb(h):
 h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def mat(name,h,rough=.65):
 m=bpy.data.materials.new(name); c=rgb(h); m.diffuse_color=(*c,1); m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=(*c,1); bs.inputs['Roughness'].default_value=rough
 return m
M={k:mat(k,h) for k,h in {
 'floor':'E9E3D5','paper':'F7F6F0','paper2':'EEECE3','ink':'30352E','muted':'888D81','line':'D7D9CE','stripe':'E6E7DD','coral':'DF7291','coral_dark':'C94571','coral_light':'F2CBDA','mint':'73B89D','mint_dark':'2C8D72','mint_light':'C6E5D4','blue':'568EC9','blue_light':'C4D8EC','blue_hi':'76A8DA','yellow':'E6BF62','yellow_light':'F4E5B7','char':'72B59B','char_side':'4B8E79','cheek':'EFD39F','white':'FFFFFF','dark':'24332E'}.items()}
def load_font(filename):
 for folder in (ROOT/'fonts',Path('/usr/share/fonts/truetype/dejavu'),Path('/usr/share/fonts/TTF')):
  candidate=folder/filename
  if candidate.is_file():return bpy.data.fonts.load(str(candidate))
 return None
FONT=load_font('DejaVuSans.ttf')
BOLD=load_font('DejaVuSans-Bold.ttf')
MONO=load_font('DejaVuSansMono.ttf')

def mesh_obj(name, verts, faces, material):
 me=bpy.data.meshes.new(name+'-mesh'); me.from_pydata(verts, [], faces); me.update(); ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); ob.data.materials.append(material); return ob

def box(name,loc,size,material,parent=None):
 x,y,z=(v/2 for v in size)
 vs=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
 fs=[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]
 ob=mesh_obj(name,vs,fs,material); ob.location=loc
 if parent: ob.parent=parent
 return ob

def rounded(name,loc,size,r,material,segments=6):
 w,h,z=size; r=min(r,w/2-.001,h/2-.001); pts=[]
 for cx,cy,ang in [(w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)]:
  for k in range(segments+1):
   a=math.radians(ang+k*90/segments); pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
 # clockwise-vs-counterclockwise ordering explicitly yields top face +Z.
 n=len(pts); vs=[(x,y,-z/2) for x,y in pts]+[(x,y,z/2) for x,y in pts]; fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]
 fs.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
 ob=mesh_obj(name,vs,fs,material); ob.location=loc; return ob

def text(name,s,xy,size=.2,material=None,z=.15,bold=False,mono=False,align='LEFT',parent=None):
 cu=bpy.data.curves.new(name,'FONT'); cu.body=s; cu.size=size; cu.align_x=align; cu.align_y='CENTER'; chosen_font=MONO if mono else BOLD if bold else FONT;
 if chosen_font:cu.font=chosen_font
 cu.space_character=1.05; cu.resolution_u=3
 ob=bpy.data.objects.new(name,cu); bpy.context.collection.objects.link(ob); ob.location=(xy[0],xy[1],z); ob.data.materials.append(material or M['ink'])
 if parent:ob.parent=parent
 return ob

def line(name,a,b,width,material,z=.15):
 dx=b[0]-a[0]; dy=b[1]-a[1]; ob=box(name,((a[0]+b[0])/2,(a[1]+b[1])/2,z),(math.hypot(dx,dy),width,.008),material);ob.rotation_euler[2]=math.atan2(dy,dx);return ob

def triangle(name,points,material,z=.25):return mesh_obj(name,[(x,y,z) for x,y in points],[(0,1,2)],material)

def ring(name,radius,material,parent=None):
 verts=[]; faces=[]; n=64; thickness=.012
 for i in range(n):
  a=2*math.pi*i/n
  for r in [radius-thickness/2,radius+thickness/2]:verts.append((r*math.cos(a),r*math.sin(a),0))
 for i in range(n): j=(i+1)%n; faces.append((2*i,2*i+1,2*j+1,2*j))
 ob=mesh_obj(name,verts,faces,material)
 if parent:ob.parent=parent
 return ob

floor=box('matte-paper-backdrop',(0,0,-.22),(200,200,.3),M['floor'])
# Three compact panels form one coherent music workstation.
transport=rounded('transport',(0,6.05,.03),(11.2,1.12,.12),.2,M['paper'])
arrange=rounded('arrangement',(0,3.94,.03),(11.2,2.66,.12),.2,M['paper'])
main=rounded('instrument-panel',(0,-.64,.03),(11.2,6.20,.12),.22,M['paper'])
play=rounded('play-button',(-4.8,6.05,.16),(.83,.70,.16),.15,M['mint_dark'])
playicon=triangle('play-symbol',[(-4.94,5.84),(-4.94,6.26),(-4.58,6.05)],M['white'],.255)
timer=text('transport-clock','00:00.00',(-4.08,6.1),.38,M['ink'],.14,bold=True,mono=True)
text('transport-project','pocket_band',(.10,6.2),.23,M['ink'],.14,bold=True)
text('transport-setting','120 BPM   /   C MAJOR',(.10,5.9),.15,M['muted'],.14)
text('brand','POCKET\nBAND',(5.04,6.05),.20,M['ink'],.14,bold=True,align='RIGHT')
# Discrete bar ruler and useful track labels; no editorial overlays.
track_colours=['coral','mint','blue','yellow']; track_names=['Drums','Bass','Melody','Keys']; track_y=[4.64,4.13,3.62,3.11]
for j,(lab,y,c) in enumerate(zip(track_names,track_y,track_colours)):
 rounded('track-icon-'+lab,(-5.07,y,.145),(.22,.22,.06),.05,M[c])
 text('track-'+lab,lab,(-4.84,y),.18,M['ink'],.15,bold=True)
for i in range(17):
 xx=-3.45+i*.52; line('arr-grid-'+str(i),(xx,2.85),(xx,4.95),.010 if i%4 else .018,M['line'],.12)
 if i%2==0: text('arr-bar-'+str(i),str(i//2+1),(xx+.03,5.09),.12,M['muted'],.13)
clips=[]
for j,(start,length) in enumerate([(0,16),(2,14),(4,12),(8,8)]):
 y=track_y[j];c=track_colours[j]
 cl=rounded('clip-'+str(j),(-3.45+(start+length/2)*.52,y,.145),(length*.52-.03,.35,.04),.06,M[c+'_light']); clips.append((cl,j))
 # A recognizable sequenced pattern rather than anonymous stripes.
 for n in range(length*2):
  xx=-3.45+(start+n*.5+.20)*.52
  sy=y+(.055 if j==0 else .055*math.sin(n*1.45+j))
  ob=box('clip-note-%d-%d'%(j,n),(xx,sy,.174),(.08,.14 if j==0 else .055,.012),M[c]);clips.append((ob,j))
arr_cursor=line('arr-playhead',(-3.45,2.85),(-3.45,4.98),.025,M['ink'],.25)
arr_tip=triangle('arr-playhead-tip',[(-3.53,5.03),(-3.37,5.03),(-3.45,4.93)],M['ink'],.26)
# The instrument shell persists across drum/piano mode.
inst_icon=rounded('instrument-icon',(-5.07,2.02,.15),(.30,.30,.06),.06,M['coral_dark'])
inst_title=text('instrument-name','Drums',(-4.79,2.02),.24,M['ink'],.15,bold=True)
inst_sub=text('instrument-description','step sequencer',(-3.75,2.02),.15,M['muted'],.15)
inst_meta=text('instrument-meta','1 BAR  /  8 STEPS',(5.12,2.02),.14,M['muted'],.15,align='RIGHT')
# Drum cells.
drum_objects=[]; drums={}
for r,lab in enumerate(['HAT','CLAP','KICK']):
 y=.79-r*1.36
 drum_objects.append(text('drum-label-'+lab,lab,(-5.05,y),.15,M['muted'],.15,bold=True))
 for col in range(8):
  xx=-3.82+col*1.22; selected=((r==0 and col%2==1) or (r==1 and col in (2,6)) or (r==2 and col in (0,3,4,7)))
  ob=rounded('pad-%d-%d'%(col,r),(xx,y,.22),(1.02,.93,.23),.12,M['coral'] if selected else M['paper2']); drums[(col,r)]=ob; drum_objects.append(ob)
  if r==0:drum_objects.append(text('step-'+str(col),str(col+1),(xx,1.48),.13,M['muted'],.14,align='CENTER'))
# Piano scale rows preserve musical pitch positions.
piano_objects=[]; cells={}; note_objects={}; rows=D['piano_rows_high_to_low']; dx=1.04; dy=.64
pitchlabels=['C6','A5','G5','E5','D5','C5','G4']
for r,lab in enumerate(pitchlabels):
 y=1.08-r*dy
 stripe=box('scale-row-'+lab,(.25,y,.109),(9.65,.625,.025),M['stripe'] if r in (1,3,6) else M['paper2']);piano_objects.append(stripe)
 piano_objects.append(text('pitch-'+lab,lab,(-5.08,y),.17,M['muted'],.16,mono=True,bold=True))
for col in range(10):
 x=-4.45+col*dx; piano_objects.append(line('piano-bar-'+str(col),(x,-3.08),(x,1.39),.018 if col%3==0 else .01,M['line'],.139))
 if col<9:piano_objects.append(text('piano-step-'+str(col),str(col+1),(x+.48,1.60),.13,M['muted'],.15,align='CENTER'))
for e in D['events']:
 if e['type']!='note':continue
 c,r=e['pad']; key=(c,r)
 if key in note_objects:continue
 x=-3.93+c*dx;y=1.08-r*dy
 ob=box('midi-note-%d-%d'%key,(x,y,.205),(.80,.55,.17),M['blue']);note_objects[key]=ob;piano_objects.append(ob)
 cells[key]=(x,y)
main_cursor=line('piano-playhead',(-4.45,-3.08),(-4.45,1.39),.025,M['ink'],.30);piano_objects.append(main_cursor)
# Pleasant pixel-shaped character, with a rigid identifiable silhouette.
hero=bpy.data.objects.new('mint-rabbit',None);bpy.context.collection.objects.link(hero)
hero_parts=[]
hero_parts.append(box('rabbit-head',(0,.46,.26),(1.03,.72,.37),M['char'],hero))
hero_parts.append(box('rabbit-chin',(0,.08,.24),(.70,.18,.32),M['char'],hero))
hero_parts.append(box('rabbit-left-cheek',(-.54,.38,.25),(.14,.37,.32),M['char'],hero))
hero_parts.append(box('rabbit-right-cheek',(.54,.38,.25),(.14,.37,.32),M['char'],hero))
ears=[]
for i,x in enumerate([-.31,.31]):
 ear=bpy.data.objects.new('ear-root-'+str(i),None);bpy.context.collection.objects.link(ear);ear.parent=hero;ear.location=(x,.78,.25);ears.append(ear)
 box('ear-'+str(i),(0,.28,0),(.21,.60,.28),M['char'],ear)
 box('ear-inner-'+str(i),(0,.31,.148),(.095,.34,.012),M['mint_light'],ear)
eyes=[]
for i,x in enumerate([-.23,.23]):
 eyes.append(box('eye-'+str(i),(x,.47,.452),(.065,.10,.02),M['dark'],hero))
 box('blush-'+str(i),(x*1.57,.30,.452),(.12,.045,.016),M['cheek'],hero)
box('nose',(0,.35,.457),(.055,.045,.02),M['dark'],hero)
feet=[]
for i,x in enumerate([-.28,.28]):feet.append(box('foot-'+str(i),(x,-.09,.17),(.22,.21,.29),M['char_side'],hero))
arms=[]
for i,x in enumerate([-.65,.65]):
 arm=box('arm-'+str(i),(x,.16,.23),(.20,.19,.24),M['char'],hero);arms.append(arm)
# Thin, useful contact ring: a beat signal, local to its target.
ripple=ring('contact-feedback',.75,M['blue_hi'])
# A single export chip belongs to the app and appears only at completion.
export_parent=bpy.data.objects.new('export-chip-root',None);bpy.context.collection.objects.link(export_parent)
export_parts=[]
ex=rounded('export-card',(0,1.68,.6),(6.85,1.24,.12),.15,M['paper']);export_parts.append(ex)
export_title=text('export-filename','pocket_band.wav',(-2.85,1.90),.25,M['ink'],.675,bold=True);export_parts.append(export_title)
export_small=text('export-format','WAV  /  48 kHz  /  stereo',(-2.85,1.50),.15,M['muted'],.675);export_parts.append(export_small)
export_track=rounded('export-progress-track',(.20,1.14,.677),(5.9,.07,.015),.02,M['line']);export_parts.append(export_track)
export_progress=rounded('export-progress',(-2.73,1.14,.69),(.05,.07,.02),.02,M['mint_dark']);export_parts.append(export_progress)
export_percent=text('export-percent','0%',(2.96,1.92),.22,M['mint_dark'],.675,bold=True,align='RIGHT');export_parts.append(export_percent)
# Keep the complete app export card above the highest note block during the tilt.
for ob in export_parts:ob.location.z+=1.4
# Sparse confetti exits quickly, and never covers important UI.
confetti=[]
for i in range(22):
 c=['coral','mint','blue','yellow'][i%4]; ob=box('confetti-'+str(i),(0,0,-20),(.06,.11,.04),M[c]);confetti.append(ob)
# Camera and lights are independent of the scene plane.
bpy.ops.object.camera_add();CAM=bpy.context.object;CAM.name='continuous-camera';CAM.data.type='ORTHO';CAM.data.clip_end=300;S.camera=CAM
for nm,loc,power,size in [('key',(-6,-5,11),1500,8),('fill',(5,3,9),700,7)]:
 bpy.ops.object.light_add(type='AREA', location=loc);ob=bpy.context.object;ob.name=nm;ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size;ob.rotation_euler=(Vector((0,0,0))-ob.location).to_track_quat('-Z','Y').to_euler()

def clamp(x):return max(0,min(1,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def smoother(x):x=clamp(x);return x*x*x*(x*(x*6-15)+10)
def mix(a,b,u):return a+(b-a)*u

def set_visible(objects,vis):
 for ob in objects:ob.hide_render=not vis

def keyblend(t,keys):
 if t<=keys[0][0]:return keys[0][1]
 for (a,x),(b,y) in zip(keys,keys[1:]):
  if t<=b:
   u=smoother((t-a)/(b-a));return [mix(q,r,u) for q,r in zip(x,y)]
 return keys[-1][1]

contact_events=[e for e in D['events'] if e['type'] in ('note','hat','clap','kick','play')]

def depth(t):
 return smoother((t-DEPTH_START)/(DEPTH_END-DEPTH_START))*(1-smoother((t-RETURN_START)/(RETURN_END-RETURN_START)))

def height_for(key,t):
 c,r=key;return .17+depth(t)*(.38+.11*(6-r)+.08*math.sin(c*1.4))

def target(e,t):
 if e['type']=='play':return (-4.8,6.05,.255)
 c,r=e['pad']
 if e['type']=='note':
  x,y=cells[(c,r)];return (x,y,.12+height_for((c,r),t))
 return(-3.82+c*1.22,.79-r*1.36,.335)

camkeys=[
 (0,[-2.15,5.15,9.4,0,0]),(1.15,[-2.15,5.15,9.4,0,0]),
 (2.1,[0,-.05,14.5,0,0]),(5.8,[0,-.05,14.5,0,0]),
 (7.4,[0,-.15,14.4,0,0]),(9.6,[0,-.15,14.4,0,0]),
 (11.8,[2,-2.0,8.7,0,0]),(13.075,[2,-2.0,8.7,0,0]),
 (13.5,[0,-.15,14.4,0,0]),(14.5,[0,-.15,14.4,0,0]),(17,[.0,.65,14.6,54,22]),
 (19,[.1,.0,10.5,56,-10]),(21.5,[.7,.55,11.2,52,-19]),
 (22.8,[0,1.25,15.2,48,-14]),(24.5,[0,1.55,15.3,0,0]),(26,[0,1.55,15.3,0,0])]

def update(t):
 S.frame_set(round(t*FPS)+1)
 d=depth(t)
 # Timers and clip progression communicate a real state change.
 elapsed=max(0,min(COMPLETE_TIME-PLAY_TIME,t-PLAY_TIME));timer.data.body=f'{int(elapsed//60):02d}:{int(elapsed%60):02d}.{int((elapsed%1)*100):02d}'
 piano=t>=INSTRUMENT_SWITCH
 set_visible(drum_objects,not piano);set_visible(piano_objects,piano)
 inst_title.data.body='Melody' if piano else 'Drums';inst_sub.data.body='soft keys' if piano else 'step sequencer'
 inst_meta.data.body='C MAJOR  /  9 STEPS' if piano else '1 BAR  /  8 STEPS'
 inst_icon.data.materials[0]=M['blue'] if piano else M['coral_dark']
 for ob,j in clips:
  ob.hide_render=t<[PLAY_TIME,DRUM_START+4*BEAT,INSTRUMENT_SWITCH,DEPTH_END-BEAT][j]
 # Playheads move forward through a fixed-length phrase.
 phase=max(0,t-PLAY_TIME)%(16*BEAT)/(16*BEAT)
 arr_cursor.location.x=-3.45+phase*8.32;arr_tip.location.x=phase*8.32
 main_cursor.location.x=-4.45+((max(0,t-NOTE_START)%(9*BEAT))/(9*BEAT))*9.36
 for key,ob in note_objects.items():
  h=height_for(key,t);ob.dimensions.z=h;ob.location.z=.12+h/2
  # Notes are already editable before the character arrives. Contact supplies emphasis.
  ts=[e['time'] for e in contact_events if e['type']=='note' and tuple(e['pad'])==key and e['time']<=t]
  dt=min([t-v for v in ts] or [10]);pulse=math.exp(-((dt)/.10)**2)
  ob.data.materials[0]=M['blue_hi'] if pulse>.25 else M['blue'] if ts else M['blue_light']
  ob.location.z-=.055*pulse
 for key,ob in drums.items():
  hits=[e['time'] for e in contact_events if e['type'] in ('hat','clap','kick') and tuple(e['pad'])==key and e['time']<=t]
  dt=min([t-v for v in hits] or [10]);pulse=math.exp(-(dt/.095)**2)
  ob.location.z=.22-.065*pulse
  if pulse>.15:ob.data.materials[0]=M['coral_dark']
  else:
   c,r=key;selected=((r==0 and c%2==1)or(r==1 and c in (2,6))or(r==2 and c in (0,3,4,7)))
   ob.data.materials[0]=M['coral'] if selected else M['paper2']
 # One stable hero. Anticipation and contact are anchored at the feet.
 previous={'time':PLAY_TIME-1.3,'type':'origin'};next_e=None
 for e in contact_events:
  if e['time']<=t:previous=e
  else:next_e=e;break
 if previous['type']=='origin':p0=(-5.0,6.35,.24)
 else:p0=target(previous,t)
 pos=list(p0);hop=0;u=0
 if next_e:
  span=next_e['time']-previous['time']
  # During the deliberate pause, wait before the next anticipatory takeoff.
  jumpdur=.46 if span<=.6 else min(.78,span-.08)
  launch=next_e['time']-jumpdur
  if t>=launch:
   u=clamp((t-launch)/jumpdur);p1=target(next_e,t);xy=smooth(u)
   pos=[mix(a,b,xy) for a,b in zip(p0,p1)]
   hop=math.sin(math.pi*u)*(.83 if span<=.6 else 1.35);pos[2]+=hop
 age=t-previous['time'];land=math.exp(-max(0,age)/.09) if age>=0 else 0
 hero.location=pos
 hero.rotation_euler=(d*math.radians(51),0,0)
 lean=(.10*math.sin(math.pi*u))*(1 if next_e and target(next_e,t)[0]>=p0[0] else -1)
 hero.rotation_euler[2]=lean
 if SILENCE_START<=t<SILENCE_END-.35:hero.rotation_euler[2]=.13*math.sin(math.pi*smooth((t-SILENCE_START)/.8))
 hero.scale=(1+.15*land-.035*math.sin(math.pi*u),1-.22*land+.08*math.sin(math.pi*u),1-.11*land+.06*math.sin(math.pi*u))
 # Keep the lowest shoe corner on the target after squash and scene tilting.
 sole=hero.rotation_euler.to_matrix() @ Vector((0,-.195*hero.scale.y,.025*hero.scale.z))
 hero.location=Vector(pos)-sole
 if previous['type'] in ('hat','clap','kick') and age<.25:hero.location.z-=.065*math.exp(-(age/.095)**2)
 if previous['type']=='note' and age<.25:hero.location.z-=.055*math.exp(-(age/.10)**2)
 for i,ear in enumerate(ears):ear.rotation_euler[2]=(-1 if i==0 else 1)*(.035+.13*math.sin(2*math.pi*u))+.025*math.sin(t*5+i)
 for i,arm in enumerate(arms):arm.rotation_euler[2]=(-1 if i==0 else 1)*(.1+.35*math.sin(math.pi*u))
 blink=1
 if SILENCE_START+.45<=t<=SILENCE_START+.62:blink=.12
 if COMPLETE_TIME+1.3<=t<=COMPLETE_TIME+1.45:blink=.12
 for eye in eyes:eye.scale.y=blink
 # Feedback ring expands once per real contact, never screen-fixed.
 if previous['type']!='origin' and 0<=age<.28 and t<EXPORT_TIME:
  q=target(previous,t);ripple.hide_render=False;ripple.location=(q[0],q[1],q[2]+.025);ripple.scale=(.45+age*2.8,)*2+(1,);ripple.data.materials[0]=M['blue_hi'] if previous['type']=='note' else M['coral']
 else:ripple.hide_render=True
 # Export establishes the result; progress is a genuine animation state.
 show=t>=EXPORT_TIME
 set_visible(export_parts,show)
 progress=clamp((t-EXPORT_TIME)/(COMPLETE_TIME-EXPORT_TIME))
 export_progress.scale.x=max(.01,progress*118)
 export_progress.location.x=-2.75+progress*2.95
 export_percent.data.body='DONE' if progress>=1 else f'{int(progress*100):d}%'
 for i,ob in enumerate(confetti):
  dt=t-COMPLETE_TIME
  ob.hide_render=not(0<=dt<1.5)
  if not ob.hide_render:
   angle=i*2.399;speed=.8+(i%5)*.25
   ob.location=(math.cos(angle)*speed*dt,1.8+math.sin(angle)*speed*dt,.8+1.5*dt-1.5*dt*dt)
   ob.rotation_euler=(dt*3+i,dt*2,dt*4)
 x,y,scale,theta,az=keyblend(t,camkeys)
 follow=.48*smoother((t-DEPTH_END)/1.7)*(1-smoother((t-(EXPORT_TIME-.5))/1.4))
 x=mix(x,pos[0],follow); y=mix(y,pos[1],follow*.55)
 theta=math.radians(theta);az=math.radians(az)
 focus=Vector((x,y,.22));radius=22
 offset=Vector((radius*math.sin(theta)*math.sin(az),-radius*math.sin(theta)*math.cos(az)-.0001,radius*math.cos(theta)))
 CAM.location=focus+offset;CAM.rotation_euler=(focus-CAM.location).to_track_quat('-Z','Y').to_euler();CAM.data.ortho_scale=scale

frames=[int(s) for s in A.frames.split(',') if s.strip()] if A.frames else range(A.start,A.end+1)
if A.save:
 update(0);bpy.ops.wm.save_as_mainfile(filepath=str(OUT.parent/'pocket-band.blend'))
start=time.time()
for frame in frames:
 update((frame-1)/FPS);S.render.filepath=str(OUT/f'{frame:04d}.png');bpy.ops.render.render(write_still=True)
 print(f'FRAME_DONE {frame} elapsed={time.time()-start:.2f}',flush=True)
print('RENDER_COMPLETE',time.time()-start,flush=True)
