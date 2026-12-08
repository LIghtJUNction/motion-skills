"""Original macro ink study. Blender 4.3; artistic volume model, not chemistry."""
import bpy, math, os, sys, argparse, time
from mathutils import Vector
TIMELINE = {'fps': 24, 'duration': 14.0, 'needle_enter': 1.6, 'contact': 3.3, 'release': 3.8, 'withdrawn': 5.3, 'growth_end': 10.0}
FPS=TIMELINE['fps']
def frame_at(seconds):return round(seconds*FPS)+1
p=argparse.ArgumentParser();p.add_argument('--output',default='macro-droplet-frame.png');p.add_argument('--frame',type=int,default=250);p.add_argument('--width',type=int,default=540);p.add_argument('--height',type=int,default=960);p.add_argument('--samples',type=int,default=32);p.add_argument('--device',choices=['auto','cpu','cuda','optix'],default='cpu');p.add_argument('--denoise',action='store_true');p.add_argument('--start',type=int,default=0);p.add_argument('--end',type=int,default=0);p.add_argument('--save',action='store_true');p.add_argument('--frames',type=int,nargs='+');a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=a.samples;s.cycles.use_denoising=a.denoise;s.cycles.max_bounces=8;s.cycles.transmission_bounces=6;s.cycles.volume_bounces=1;s.cycles.volume_step_rate=2.0;s.render.threads_mode='FIXED';s.render.threads=8
if a.device!='cpu':
 prefs=bpy.context.preferences.addons['cycles'].preferences
 modes=['OPTIX','CUDA'] if a.device=='auto' else [a.device.upper()]
 for mode in modes:
  try:
   prefs.compute_device_type=mode;prefs.get_devices()
   found=False
   for dev in prefs.devices:
    dev.use=dev.type!='CPU';found=found or dev.use
   if found:s.cycles.device='GPU';print('RENDER_DEVICE',mode);break
  except Exception as e:print('DEVICE_UNAVAILABLE',mode,str(e))
 else:
  if a.device!='auto':raise RuntimeError('Requested GPU device unavailable')
if a.denoise and s.cycles.device=='GPU' and prefs.compute_device_type=='OPTIX':s.cycles.denoiser='OPTIX'
s.cycles.seed=17;s.cycles.use_animated_seed=False
s.render.resolution_x=a.width;s.render.resolution_y=a.height;s.render.resolution_percentage=100;s.render.fps=FPS;s.frame_start=1;s.frame_end=round(TIMELINE['duration']*FPS);s.world.color=(.08,.08,.08)
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.film_transparent=False

def mat(name,col,rough=.5,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;q=m.node_tree.nodes.get('Principled BSDF');q.inputs['Base Color'].default_value=(*col,1);q.inputs['Roughness'].default_value=rough;q.inputs['Metallic'].default_value=metal;return m
paper=mat('sealed ivory fiber paper',(.62,.585,.51),.85)
n=paper.node_tree.nodes;l=paper.node_tree.links;bs=n.get('Principled BSDF');tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=90;tex.inputs['Detail'].default_value=3;tex.inputs['Roughness'].default_value=.72
geom=n.new('ShaderNodeNewGeometry');l.new(geom.outputs['Position'],tex.inputs['Vector']);ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.18;ramp.color_ramp.elements[0].color=(.42,.405,.37,1);ramp.color_ramp.elements[1].position=.85;ramp.color_ramp.elements[1].color=(.82,.78,.68,1);l.new(tex.outputs['Fac'],ramp.inputs['Fac']);l.new(ramp.outputs['Color'],bs.inputs['Base Color'])
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.3;bump.inputs['Distance'].default_value=.002;l.new(tex.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=200);plane=bpy.context.object;plane.name='paper';plane.data.materials.append(paper)
ink=mat('faded graphite print',(.055,.06,.056),.8)
def line(name,points,radius=.005,material=ink):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=2;c.bevel_depth=radius;c.bevel_resolution=2;sp=c.splines.new('POLY');sp.points.add(len(points)-1)
 for v,co in zip(sp.points,points):v.co=(*co,1)
 ob=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(ob);ob.data.materials.append(material);return ob
# Off-center drafted contour and very sparse original registration marks on paper.
for j in range(3):
 pts=[]
 for i in range(100):
  t=i/99*math.pi*1.2+.1;r=.72+j*.15;pts.append((-1.15+r*math.cos(t),.65+r*.65*math.sin(t),.003))
 line('printed contour',pts,.006)
for x,y in [(-1.4,-.8),(1.35,.8),(.95,-1.2)]:
 line('fine register',[(x-.08,y,.003),(x+.08,y,.003)],.004);line('fine register',[(x,y-.08,.003),(x,y+.08,.003)],.004)
def text(body,loc,size,rot=0):
 c=bpy.data.curves.new('printed note','FONT');c.body=body;c.size=size;c.space_character=1.2;c.extrude=0;c.align_x='LEFT';o=bpy.data.objects.new(body,c);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler[2]=rot;o.data.materials.append(ink)
# Leave only original physical registration marks, with no labels or wordmarks.
line('continuous refracted ruling',[(x,-.2,.003) for x in [-2,-1,0,1,2]],.006)
line('offset refracted ruling',[(x,.28,.003) for x in [-2,-1,0,1,2]],.003)
# Spherical cap with flat, grounded underside.
R=1.05;cz=.10;bottom=.012;end=math.acos((bottom-cz)/R);rings=72;segs=144;verts=[];faces=[]
for j in range(rings+1):
 th=end*j/rings
 for i in range(segs):
  ph=2*math.pi*i/segs;rr=R*math.sin(th);verts.append((rr*math.cos(ph),rr*math.sin(ph),cz+R*math.cos(th)))
for j in range(rings):
 for i in range(segs):
  a0=j*segs+i;b0=j*segs+(i+1)%segs;c0=(j+1)*segs+(i+1)%segs;d0=(j+1)*segs+i;faces.append((a0,d0,c0,b0))
faces.append(tuple(reversed([rings*segs+i for i in range(segs)])))
me=bpy.data.meshes.new('spherical cap');me.from_pydata(verts,[],faces);me.update();drop=bpy.data.objects.new('grounded water droplet',me);bpy.context.collection.objects.link(drop)
for q in me.polygons:q.use_smooth=True
me.polygons[-1].use_smooth=False
water=bpy.data.materials.new('clear water with shadow transmission');water.use_nodes=True;n=water.node_tree.nodes;n.clear();l=water.node_tree.links;o=n.new('ShaderNodeOutputMaterial');glass=n.new('ShaderNodeBsdfGlass');glass.inputs['Color'].default_value=(.96,.99,1,1);glass.inputs['Roughness'].default_value=.006;glass.inputs['IOR'].default_value=1.333;trans=n.new('ShaderNodeBsdfTransparent');trans.inputs['Color'].default_value=(.63,.67,.7,1);path=n.new('ShaderNodeLightPath');mix=n.new('ShaderNodeMixShader');l.new(path.outputs['Is Shadow Ray'],mix.inputs[0]);l.new(glass.outputs[0],mix.inputs[1]);l.new(trans.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],o.inputs['Surface']);drop.data.materials.append(water)
# The grounded base touches paper. A transparent boundary avoids introducing a
# fictional water-air interface and its total-internal-reflection horizon.
bottommat=bpy.data.materials.new('liquid paper contact');bottommat.use_nodes=True
bn=bottommat.node_tree.nodes;bn.clear();bo=bn.new('ShaderNodeOutputMaterial');bt=bn.new('ShaderNodeBsdfTransparent');bottommat.node_tree.links.new(bt.outputs[0],bo.inputs['Surface'])
drop.data.materials.append(bottommat);me.polygons[-1].material_index=1
# Lightly absorbing neutral host medium: an illustrative material, not pure water.
absorbhost=n.new('ShaderNodeVolumeAbsorption');absorbhost.inputs['Color'].default_value=(.45,.48,.5,1);absorbhost.inputs['Density'].default_value=1.35;l.new(absorbhost.outputs[0],o.inputs['Volume'])
# Ink volume: coherent concentration ribbon with warped edges. Local field is artistic.
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,0,.46));vol=bpy.context.object;vol.name='advected pigment volume';vol.scale=(.9,.9,.43)
vmat=bpy.data.materials.new('cyan pigment concentration');vmat.use_nodes=True;n=vmat.node_tree.nodes;n.clear();l=vmat.node_tree.links
out=n.new('ShaderNodeOutputMaterial');coord=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');l.new(coord.outputs['Generated'],sep.inputs[0])
def val(v):
 q=n.new('ShaderNodeValue');q.outputs[0].default_value=v;return q.outputs[0]
def mathn(op,x,y=None):
 q=n.new('ShaderNodeMath');q.operation=op
 if isinstance(x,(int,float)):q.inputs[0].default_value=x
 else:l.new(x,q.inputs[0])
 if y is not None:
  if isinstance(y,(int,float)):q.inputs[1].default_value=y
  else:l.new(y,q.inputs[1])
 return q.outputs[0]
x=mathn('SUBTRACT',sep.outputs['X'],.5);y=mathn('SUBTRACT',sep.outputs['Y'],.5);z=mathn('SUBTRACT',sep.outputs['Z'],.5)
# Wobbling S centerline; compact, opening fan toward the far end.
phase=val(0);phase.node.name='flow-phase';front=val(-.55);front.node.name='dye-front';gain=val(0);gain.node.name='dye-density'
yphase=mathn('ADD',mathn('MULTIPLY',y,11),phase);lead=mathn('ADD',y,.29);cx=mathn('SUBTRACT',mathn('MULTIPLY',mathn('EXPONENT',mathn('MULTIPLY',lead,-8)),.4),mathn('MULTIPLY',mathn('SINE',mathn('ADD',mathn('MULTIPLY',lead,8),phase)),.16));czf=mathn('ADD',mathn('MULTIPLY',mathn('SINE',mathn('MULTIPLY',lead,5)),.16),-.02)
noise=n.new('ShaderNodeTexNoise');noise.noise_dimensions='4D';noise.inputs['Scale'].default_value=9;noise.inputs['Detail'].default_value=3.8;noise.inputs['Roughness'].default_value=.68;l.new(coord.outputs['Generated'],noise.inputs['Vector']);l.new(phase,noise.inputs['W'])
warp=mathn('MULTIPLY',mathn('SUBTRACT',noise.outputs['Fac'],.5),.19)
dx=mathn('SUBTRACT',mathn('SUBTRACT',x,cx),warp);dz=mathn('SUBTRACT',mathn('SUBTRACT',z,czf),mathn('MULTIPLY',warp,1.5))
# Thin folded sheets, rather than an opaque blue object.
xx=mathn('DIVIDE',mathn('MULTIPLY',dx,dx),.016);zz=mathn('DIVIDE',mathn('MULTIPLY',dz,dz),.0060);gaussian=mathn('EXPONENT',mathn('MULTIPLY',mathn('ADD',xx,zz),-1))
progress=mathn('MINIMUM',mathn('MAXIMUM',mathn('MULTIPLY',mathn('SUBTRACT',front,y),20),0),1)
fade=mathn('MINIMUM',mathn('MAXIMUM',mathn('MULTIPLY',mathn('ADD',y,.30),40),0),1)
density=mathn('MULTIPLY',mathn('MULTIPLY',mathn('MULTIPLY',gaussian,progress),fade),gain)
absorb=n.new('ShaderNodeVolumeAbsorption');absorb.inputs['Color'].default_value=(.015,.35,.65,1);l.new(mathn('MULTIPLY',density,2),absorb.inputs['Density'])
scatter=n.new('ShaderNodeVolumeScatter');scatter.inputs['Color'].default_value=(.02,.34,.5,1);scatter.inputs['Anisotropy'].default_value=.2;l.new(mathn('MULTIPLY',density,.25),scatter.inputs['Density']);add=n.new('ShaderNodeAddShader');l.new(absorb.outputs[0],add.inputs[0]);l.new(scatter.outputs[0],add.inputs[1]);l.new(add.outputs[0],out.inputs['Volume']);vol.data.materials.append(vmat)
for sec,f,g,ph in [(0,-.34,0,0),(TIMELINE['contact'],-.34,0,0),(3.5,-.27,1.0,0),(5,-.10,2.0,.06),(7,.13,2.3,.14),(TIMELINE['growth_end'],.32,2.2,.25),(TIMELINE['duration'],.36,2.0,.4)]:
 fr=frame_at(sec)
 for sock,v in [(front,f),(gain,g),(phase,ph)]:sock.default_value=v;sock.keyframe_insert('default_value',frame=fr)

# A thin pleated precipitate sheet gives the pigment a visible folded structure.
# The base coordinate is exactly the capillary tip; reveal and relaxation share time.
ru,rv=150,28
rverts=[];rfaces=[];ruvs=[]
def ribbon_vertex(u,v,t):
    x=.72*math.exp(-4.8*u)-.28*math.sin(5.2*u)
    y=-.52+1.10*u
    z=.44+.12*math.sin(math.pi*u)
    w=.004+.22*math.sin(math.pi*u)**.8
    damp=math.sin(math.pi*u)**.6
    x+=v*w*(1+.13*math.sin(u*23+t*.08))
    y+=damp*.018*math.sin(v*5+u*14+t*.12)
    z+=damp*(.052*math.sin(v*2.8+u*11+t*.15)+.011*math.sin(u*77+v*8+2.1*math.sin(u*21+v*5)+t*.25))
    return x,y,z
for i in range(ru+1):
    for j in range(rv+1):
        u=i/ru;v=j/rv*2-1;rverts.append(ribbon_vertex(u,v,0));ruvs.append((u,(v+1)/2))
for i in range(ru):
    for j in range(rv):
        a0=i*(rv+1)+j;rfaces.append((a0,a0+rv+1,a0+rv+2,a0+1))
rmesh=bpy.data.meshes.new('pigment folds');rmesh.from_pydata(rverts,[],rfaces);rmesh.update()
uvlayer=rmesh.uv_layers.new(name='growth coordinates')
for poly in rmesh.polygons:
    poly.use_smooth=True
    for li in poly.loop_indices:uvlayer.data[li].uv=ruvs[rmesh.loops[li].vertex_index]
ribbon=bpy.data.objects.new('growing cyan folded precipitate',rmesh);bpy.context.collection.objects.link(ribbon)
rm=bpy.data.materials.new('thin cyan pigment sheet');rm.use_nodes=True;n=rm.node_tree.nodes;n.clear();l=rm.node_tree.links
ro=n.new('ShaderNodeOutputMaterial');rp=n.new('ShaderNodeBsdfPrincipled');rp.inputs['Base Color'].default_value=(.004,.25,.45,1);rp.inputs['Roughness'].default_value=.24;rp.inputs['IOR'].default_value=1.38;rp.inputs['Transmission Weight'].default_value=.50
rt=n.new('ShaderNodeBsdfTransparent');rtex=n.new('ShaderNodeTexCoord');rsep=n.new('ShaderNodeSeparateXYZ');l.new(rtex.outputs['UV'],rsep.inputs[0])
rf=val(0);rf.node.name='sheet-growth'
ra=mathn('MINIMUM',mathn('MAXIMUM',mathn('MULTIPLY',mathn('SUBTRACT',rf,rsep.outputs['X']),35),0),1)
edge=mathn('MINIMUM',mathn('MULTIPLY',mathn('SUBTRACT',1,mathn('ABSOLUTE',mathn('SUBTRACT',mathn('MULTIPLY',rsep.outputs['Y'],2),1))),7),1)
alpha=mathn('MULTIPLY',mathn('MULTIPLY',ra,edge),.50)
rnoise=n.new('ShaderNodeTexNoise');rnoise.inputs['Scale'].default_value=34;rnoise.inputs['Detail'].default_value=4;l.new(rtex.outputs['Generated'],rnoise.inputs['Vector'])
rramp=n.new('ShaderNodeValToRGB');rramp.color_ramp.elements[0].position=.23;rramp.color_ramp.elements[0].color=(.001,.065,.17,1);rramp.color_ramp.elements[1].position=.78;rramp.color_ramp.elements[1].color=(.008,.65,.9,1);l.new(rnoise.outputs['Fac'],rramp.inputs[0]);l.new(rramp.outputs[0],rp.inputs['Base Color'])
rb=n.new('ShaderNodeBump');rb.inputs['Strength'].default_value=.13;rb.inputs['Distance'].default_value=.002;l.new(rnoise.outputs['Fac'],rb.inputs['Height']);l.new(rb.outputs[0],rp.inputs['Normal'])
rmix=n.new('ShaderNodeMixShader');l.new(alpha,rmix.inputs[0]);l.new(rt.outputs[0],rmix.inputs[1]);l.new(rp.outputs[0],rmix.inputs[2]);l.new(rmix.outputs[0],ro.inputs['Surface']);ribbon.data.materials.append(rm)
for sec,g in [(0,0),(TIMELINE['contact'],0),(3.5,.035),(5,.30),(7,.66),(TIMELINE['growth_end'],1.05),(TIMELINE['duration'],1.05)]:
    rf.default_value=g;rf.keyframe_insert('default_value',frame=frame_at(sec))
def update_ribbon(scene):
    t=(scene.frame_current-1)/FPS
    for i,vert in enumerate(rmesh.vertices):
        u,v=ruvs[i];vert.co=ribbon_vertex(u,v*2-1,t)
    rmesh.update()
bpy.app.handlers.frame_change_pre.append(update_ribbon)

# Narrow stainless capillary. Tool enters at right; depth tip reaches meniscus before dye appears.
metal=mat('satin stainless steel',(.55,.58,.60),.19,1)
needle=line('capillary needle',[(0,0,0),(2,0,0)],.028,metal);needle.location=(3,-.52,.44)
for sec,pos in [(0,(3,-.52,.44)),(TIMELINE['needle_enter'],(3,-.52,.44)),(TIMELINE['contact'],(.72,-.52,.44)),(TIMELINE['release'],(.72,-.52,.44)),(TIMELINE['withdrawn'],(3,-.52,.44)),(TIMELINE['duration'],(3,-.52,.44))]:needle.location=pos;needle.keyframe_insert('location',frame=frame_at(sec))
# Tiny pigment at the actual capillary contact, joining the internal field.
# Light shaped by a broad softbox and controlled dark cards.
def area(name,loc,power,size,colour=(1,1,1),scale=None):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='RECTANGLE';data.size=size;data.size_y=size*.65;data.color=colour;ob=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,0))-ob.location).to_track_quat('-Z','Y').to_euler();return ob
area('large window',(-3,-2,6),500,1.0,(1,.94,.85));area('slim reflected card',(-1,2,4),30,.6,(.84,.93,1))
world=s.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.035,.04,.05,1);world.node_tree.nodes['Background'].inputs[1].default_value=.35
flagmat=mat('unlit black studio flag',(.003,.004,.005),1)
bpy.ops.mesh.primitive_plane_add(size=2,location=(0,3,2.2));flag=bpy.context.object;flag.name='softbox negative fill';flag.scale=(2,1.5,1);flag.rotation_euler=(math.radians(90),0,0);flag.visible_camera=False;flag.visible_shadow=False;flag.data.materials.append(flagmat)
# Macro camera; fixed composition and focus.
bpy.ops.object.empty_add(location=(0,0,.42));focus=bpy.context.object;focus.name='locked interaction focus'
bpy.ops.object.camera_add(location=(0,-8.0,6.5));cam=bpy.context.object;cam.name='fixed macro camera';target=Vector((0,0,.28));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='PERSP';cam.data.lens=65;cam.data.sensor_width=36;cam.data.dof.use_dof=True;cam.data.dof.focus_object=focus;cam.data.dof.aperture_fstop=.18;cam.data.clip_start=.01;cam.data.clip_end=200;s.camera=cam
if a.save:bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(os.path.abspath(a.output)), 'macro-droplet.blend'))
os.makedirs(os.path.dirname(os.path.abspath(a.output)),exist_ok=True)
start=time.monotonic()
selected_frames=a.frames or (list(range(a.start or 1,a.end+1)) if a.end else [a.frame])
if len(selected_frames)>1 and '{frame}' not in a.output:
 raise ValueError('Multiple frames require {frame} in --output.')
for fr in selected_frames:
 s.frame_set(fr);s.render.filepath=a.output.replace('{frame}',f'{fr:04d}');bpy.ops.render.render(write_still=True)
print('ELAPSED_RENDER',time.monotonic()-start)
