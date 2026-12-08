import bpy, math, os, sys, argparse, json, shlex
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from pathlib import Path
import numpy as np
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
p=argparse.ArgumentParser();p.add_argument('--world',default='chrome');p.add_argument('--out',default='proof.png');p.add_argument('--width',type=int,default=720);p.add_argument('--height',type=int,default=960);p.add_argument('--frame',type=int,default=40);p.add_argument('--animate',action='store_true');p.add_argument('--blend');p.add_argument('--metadata');p.add_argument('--fps',type=int,default=24);p.add_argument('--frames',type=int,default=48);p.add_argument('--samples',type=int,default=8);a=p.parse_args(args)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene
sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=a.width;sc.render.resolution_y=a.height;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False
sc.render.fps=a.fps;sc.frame_start=0;sc.frame_end=a.frames-1
sc.render.image_settings.color_mode='RGB'
sc.render.image_settings.compression=15
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-1.3 if a.world=='orange' else -.4
sc.world.color=(.23,.23,.23)
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.42,.42,.42,1) if a.world=='chrome' else (.035,.035,.035,1)
sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.7 if a.world=='chrome' else .18
# Packed high-dynamic-range reflection panels, generated in direction space.
# Perspective rays vary across the flat letter faces, so these panels create real moving metal bands.
w,h=1024,512
phi=np.linspace(-math.pi,math.pi,w,dtype=np.float32)[None,:]
lat=np.linspace(-math.pi/2,math.pi/2,h,dtype=np.float32)[:,None]
dx=np.cos(lat)*np.cos(phi);dy=np.cos(lat)*np.sin(phi);dz=np.sin(lat)*np.ones_like(phi)
def ss(lo,hi,x):
 t=np.clip((x-lo)/(hi-lo),0,1);return t*t*(3-2*t)
base=np.ones((h,w,3),dtype=np.float32)*.005
panel1=ss(.02,.08,dx)*(1-ss(.23,.32,dx))*ss(.6,.75,dz)
panel2=ss(-.6,-.42,dx)*(1-ss(-.2,-.13,dx))*ss(.4,.6,dz)
panel3=ss(.16,.19,dy)*(1-ss(.22,.26,dy))*ss(.5,.7,dz)
base+=panel1[:,:,None]*np.array([4.5,4.0,3.3],dtype=np.float32)
base+=panel2[:,:,None]*np.array([2.8,3.2,4.0],dtype=np.float32)
base+=panel3[:,:,None]*np.array([2.8,2.8,2.8],dtype=np.float32)
rgba=np.concatenate((base,np.ones((h,w,1),dtype=np.float32)),axis=2)
hdri=bpy.data.images.new('Packed studio softbox environment',width=w,height=h,float_buffer=True)
hdri.pixels.foreach_set(rgba.ravel());hdri.pack()
env=sc.world.node_tree.nodes.new('ShaderNodeTexEnvironment');env.image=hdri
sc.world.node_tree.links.new(env.outputs['Color'],sc.world.node_tree.nodes['Background'].inputs['Color'])
sc.render.image_settings.color_depth='8'
sc.eevee.taa_render_samples=a.samples

def mat(name,color,metal=0,rough=.25):
 m=bpy.data.materials.new(name);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 return m
if a.world=='chrome':
 surface=mat('Palladium',(.85,.9,1),1,.14)
 floor=mat('Ivory paper',(.77,.73,.66),0,.5)
else:
 surface=mat('Orange lacquer',(1,.045,.002),.08,.23)
 bs=surface.node_tree.nodes.get('Principled BSDF');bs.inputs['Coat Weight'].default_value=.3;bs.inputs['Coat Roughness'].default_value=.17;bs.inputs['Subsurface Weight'].default_value=0
 floor=mat('Warm graphite',(.004,.003,.004),0,.9)
 floor.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.08
font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');font.pack()
letters=[];cursor=0
for idx,ch in enumerate('print'):
 c=bpy.data.curves.new('glyph_'+ch,'FONT');c.body=ch;c.font=font;c.size=1.6;c.extrude=.30;c.bevel_depth=.025 if a.world=='chrome' else .022;c.bevel_resolution=5;c.resolution_u=12
 o=bpy.data.objects.new('letter_'+str(idx),c);sc.collection.objects.link(o);o.data.materials.append(surface)
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False)
 xs=[v.co.x for v in o.data.vertices];ys=[v.co.y for v in o.data.vertices];zs=[v.co.z for v in o.data.vertices]
 minx,maxx,miny,maxy,minz,maxz=min(xs),max(xs),min(ys),max(ys),min(zs),max(zs)
 cx=(minx+maxx)/2;cy=(miny+maxy)/2;cz=(minz+maxz)/2
 for v in o.data.vertices:v.co-=Vector((cx,cy,cz))
 width=maxx-minx;o.location=(cursor+width/2,cy,cz)
 cursor+=width+.045
 for poly in o.data.polygons:poly.use_smooth=True
 letters.append((o,o.location.copy()))
word_width=cursor-.045
for o,loc in letters:
 loc.x-=word_width/2;loc.y-=.55;o.location=loc
bounds_y=[v.co.y+loc.y for o,loc in letters for v in o.data.vertices]
center_y=(min(bounds_y)+max(bounds_y))/2
for o,loc in letters:
 loc.y-=center_y;o.location=loc
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.34));plane=bpy.context.object;plane.name='Studio ground';plane.data.materials.append(floor)
# Controlled broad highlights and their darker gaps model actual material.
def area(name,loc,power,color,size,shape='DISK',sizey=None):
 ld=bpy.data.lights.new(name,'AREA');ld.energy=power*(.55 if a.world=='orange' else 1);ld.color=color;ld.shape=shape;ld.size=size
 if sizey and hasattr(ld,'size_y'):ld.size_y=sizey
 ob=bpy.data.objects.new(name,ld);sc.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,0))-ob.location).to_track_quat('-Z','Y').to_euler();return ob
area('Long white key',(-3,2.5,5),800,(1,.94,.84),4,'RECTANGLE',1.2)
rim=area('Cold rim',(3.5,-.5,3.5),1100,(.76,.86,1),3,'RECTANGLE',.4)
area('Soft front',(0,-3.5,5.5),600,(1,1,1),5,'RECTANGLE',2)
area('Top line',(.5,4,2),700,(1,.65,.33) if a.world=='orange' else (1,1,1),3,'RECTANGLE',.25)
camd=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',camd);sc.collection.objects.link(cam);sc.camera=cam
camd.type='PERSP';camd.sensor_fit='HORIZONTAL';camd.sensor_width=36;camd.lens=55
front_z=.30
final_distance=word_width/.87*camd.lens/camd.sensor_width+front_z

def ease(x):return 1-(1-max(0,min(1,x)))**3

def pose(frame):
 t=frame/a.fps
 for i,(o,loc) in enumerate(letters):
  u=ease((t-i*.055)/.92)
  o.location=loc+Vector((0,(1-u)*(.25 if i%2 else -.25),(1-u)*(i*.14+.4)))
  o.rotation_euler=(math.radians(76)*(1-u)*(1 if i%2 else -1),math.radians(28)*(1-u)*(i-2),0)
  o.scale=(1,1,1)
  o.keyframe_insert('location',frame=frame);o.keyframe_insert('rotation_euler',frame=frame)
 # Camera reveals extrusion then returns to frontal shared cut anchor.
 tilt=.42*(1-ease(t/1.2))+.012
 pull=ease(t/1.3)
 distance=final_distance*(.60+.40*pull)
 cam.location=(0,-tilt*distance,distance)
 target=Vector((0,0,0));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.keyframe_insert('location',frame=frame);cam.keyframe_insert('rotation_euler',frame=frame)
 rim.location=(3.5*math.cos(t*.5),-.5+2*math.sin(t*.5),3.5)
 rim.rotation_euler=(-rim.location).to_track_quat('-Z','Y').to_euler()
 rim.keyframe_insert('location',frame=frame);rim.keyframe_insert('rotation_euler',frame=frame)
for f in range(a.frames):pose(f)
# Linear keyframes retain authored analytical motion.
for ob in [cam]+[o for o,_ in letters]:
 if ob.animation_data and ob.animation_data.action:
  for fc in ob.animation_data.action.fcurves:
   for kp in fc.keyframe_points:kp.interpolation='LINEAR'
def registration(frame):
 sc.frame_set(frame);bpy.context.view_layer.update()
 uv=[world_to_camera_view(sc,cam,o.matrix_world@v.co) for o,_ in letters for v in o.data.vertices]
 x0=min(v.x for v in uv);x1=max(v.x for v in uv);y0=1-max(v.y for v in uv);y1=1-min(v.y for v in uv)
 return {'frame':frame,'bbox_normalized_top_left':[x0,y0,x1,y1],'center_normalized':[(x0+x1)/2,(y0+y1)/2],'width_normalized':x1-x0,'height_normalized':y1-y0,'camera_location':list(cam.location)}
if a.metadata:
 record={'world':a.world,'engine':'Blender 4.3.2 / EEVEE','resolution':[a.width,a.height],'fps':a.fps,'frame_count':a.frames,'duration_seconds':a.frames/a.fps,'frame_pattern':'frame_%04d.png','frame_range':[0,a.frames-1],'font':'DejaVu Sans Bold (packed in blend)','text':'print','registration':[registration(0),registration(a.frames-1)],'command':shlex.join(sys.argv),'sampling':a.samples,'motion':'Macro, staggered character rotations, perspective camera pull to frontal word, moving rim light','source':os.path.abspath(__file__)}
 Path(a.metadata).write_text(json.dumps(record,indent=2))
sc.frame_set(a.frame)
sc.render.filepath=os.path.abspath(a.out)
if a.blend:bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.blend))
sc.render.filepath=os.path.abspath(a.out)
if a.animate:bpy.ops.render.render(animation=True)
else:bpy.ops.render.render(write_still=True)
