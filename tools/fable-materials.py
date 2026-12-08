"""Generate the original material plates for this repository's Fable-style film.
Requires Blender 4.3+ and FFmpeg; uses no downloaded assets.
"""
import bpy, math, json, argparse, sys, os, subprocess
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
p=argparse.ArgumentParser(description='Original shared-spline material studies for Motion Skills.')
p.add_argument('--output','--out',dest='out',default=os.path.join(os.getcwd(),'dist','fable-plates'))
p.add_argument('--width',type=int,default=1920);p.add_argument('--height',type=int,default=1080)
p.add_argument('--light-phase',type=float,default=0.0)
p.add_argument('--samples',type=int,default=96);p.add_argument('--material',choices=['paper','chrome','glass','all'],default='all')
a=p.parse_args(argv); os.makedirs(a.out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=a.samples
scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.035
scene.cycles.caustics_reflective=False;scene.cycles.caustics_refractive=False
scene.cycles.sample_clamp_indirect=2.0;scene.cycles.blur_glossy=1.0
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.resolution_x=a.width;scene.render.resolution_y=a.height;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=False
scene.world.color=(.15,.15,.15)
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.32,.36,.42,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.4

def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-15,8.1));cam=bpy.context.object;aim(cam,(0,0,2.75));cam.data.type='ORTHO';cam.data.ortho_scale=13.8;cam.data.lens=50;scene.camera=cam

def light(name,loc,power,color,size,shape='DISK',size_y=None):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape=shape;d.size=size
 if size_y:d.size_y=size_y
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;aim(o,(0,0,.8));return o
key=light('Large warm window',(-4,-5,8),1200,(1,.83,.65),6,'RECTANGLE',5)
fill=light('Cool softbox',(5,2,5),1700,(.55,.75,1),5,'RECTANGLE',3)
rim=light('Long edge strip',(0,4,7),2200,(1,.74,.42),8,'RECTANGLE',.7)
front=light('Front reflected strip',(0,-8,2),900,(1,.95,.88),9,'RECTANGLE',1.5)

# One authored motion path. The uneven two crests are the project's own gesture.
def center(u):
 x=-7.4+14.8*u
 y=.18*math.sin(x*.57)
 z=.20+1.86*math.exp(-((x+2.65)/1.95)**2)+1.48*math.exp(-((x-2.7)/2.25)**2)
 return x,y,z

def surf(u,v,offset=0):
 x,y,z=center(u)
 tilt=.22*math.sin(x*.62+.3)
 return x,y+v*1.12,z+v*tilt+.12*(1-v*v)+offset

def ribbon(name,thick=.27,offset=0):
 nu=300;nv=14;verts=[]
 for bottom in [False,True]:
  for i in range(nu+1):
   for j in range(nv+1):verts.append(surf(i/nu,-1+2*j/nv,offset-(thick if bottom else 0)))
 n=(nu+1)*(nv+1);faces=[]
 for i in range(nu):
  for j in range(nv):
   q=i*(nv+1)+j
   faces.append((q,q+1,q+nv+2,q+nv+1));faces.append((q+n,q+nv+1+n,q+nv+2+n,q+1+n))
  q=i*(nv+1);r=(i+1)*(nv+1)
  faces.append((q,r,r+n,q+n));q+=nv;r+=nv;faces.append((q,q+n,r+n,r))
 for j in range(nv):
  faces.append((j,j+n,j+1+n,j+1))
  q=nu*(nv+1)+j;faces.append((q,q+1,q+1+n,q+n))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[tuple(reversed(f)) for f in faces]);mesh.update()
 o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o)
 for f in mesh.polygons:f.use_smooth=True
 bevel=o.modifiers.new('Gentle edges','BEVEL');bevel.width=min(.018,thick*.35);bevel.segments=3
 o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o
main=ribbon('The authored motion spline')
paper_layers=[ribbon('Sheet %02d'%i,.009,-i*.018) for i in range(15)]

bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.55));floor=bpy.context.object;floor.name='Seamless studio cyclorama'

def principled(name,color,metal=0,rough=.5,trans=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;bs=n.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 bs.inputs['Transmission Weight'].default_value=trans;bs.inputs['IOR'].default_value=1.47
 return m,bs
paper,bs=principled('Ivory cotton paper',(.81,.76,.65),rough=.76)
n=paper.node_tree.nodes;l=paper.node_tree.links
noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=280;noise.inputs['Detail'].default_value=3.5;noise.inputs['Roughness'].default_value=.65
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.015;l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
chrome,bs=principled('Brushed liquid silver',(.75,.82,.88),metal=1,rough=.15)
bs.inputs['Anisotropic'].default_value=.2
noise=chrome.node_tree.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=95;noise.inputs['Detail'].default_value=2
bump=chrome.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.04;bump.inputs['Distance'].default_value=.004
chrome.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);chrome.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
glass,bs=principled('Chromatic smoked amber',(.96,.19,.035),rough=.09,trans=.88)
bs.inputs['Coat Weight'].default_value=.25;bs.inputs['Coat Roughness'].default_value=.06
bs.inputs['Emission Color'].default_value=(1,.055,.006,1);bs.inputs['Emission Strength'].default_value=.05
vol=glass.node_tree.nodes.new('ShaderNodeVolumeAbsorption');vol.inputs['Color'].default_value=(1,.12,.015,1);vol.inputs['Density'].default_value=.7
glass.node_tree.links.new(vol.outputs['Volume'],glass.node_tree.nodes.get('Material Output').inputs['Volume'])

# Store dense projected boundaries for other skill modules to share this geometry.
coords={}
for name,v in [('center',0),('front',-1),('back',1)]:
 coords[name]=[]
 for i in range(401):
  u=i/400;w=surf(u,v,0);s=world_to_camera_view(scene,cam,Vector(w))
  coords[name].append({'u':u,'x':round(s.x*1920,5),'y':round((1-s.y)*1080,5),'world':list(w)})
coords['canvas']=[1920,1080];coords['camera']={'location':list(cam.location),'rotation':list(cam.rotation_euler),'orthographic_scale':cam.data.ortho_scale}
coords['description']='A two-crest authored spline; center and ribbon boundaries share the exact camera of every material plate.'
with open(os.path.join(a.out,'geometry.json'),'w') as f:json.dump(coords,f,indent=2)

targets = [('paper',0),('chrome',0),('glass',0),('paper',1)] if a.material=='all' else [(a.material,a.light_phase)]
for name, light_phase in targets:
 output_name = name + ('-light' if light_phase else '')
 for o in paper_layers:o.hide_render=name!='paper'
 main.hide_render=name=='paper'
 m={'paper':paper,'chrome':chrome,'glass':glass}[name]
 for o in [main]+paper_layers:o.data.materials.clear();o.data.materials.append(m)
 floor_mat,bs=principled('Backdrop '+name,{'paper':(.8,.56,.4),'chrome':(.14,.2,.25),'glass':(.009,.012,.019)}[name],rough=.66 if name!='glass' else .34)
 floor.data.materials.clear();floor.data.materials.append(floor_mat)
 if name=='paper':
  bs.inputs['Emission Color'].default_value=(.8,.61,.44,1);bs.inputs['Emission Strength'].default_value=.48
 if name=='paper':
  key.data.energy=1300;fill.data.energy=850;rim.data.energy=1400;front.data.energy=180
  key.data.color=(1,.87,.72);fill.data.color=(.74,.85,1);rim.data.color=(1,.8,.6)
 elif name=='chrome':
  key.data.energy=1500;fill.data.energy=2300;rim.data.energy=3000;front.data.energy=1000
  key.data.color=(1,.68,.43);fill.data.color=(.42,.65,1);rim.data.color=(1,.8,.52)
 else:
  key.data.energy=1700;fill.data.energy=3300;rim.data.energy=4300;front.data.energy=350
  key.data.color=(1,.29,.09);fill.data.color=(.15,.35,1);rim.data.color=(1,.55,.17)
 key.location.x=-4+5*light_phase;aim(key,(0,0,.8))
 fill.data.energy*=1-.2*light_phase
 rim.location.x=2.5*light_phase;aim(rim,(0,0,.8))
 scene.render.filepath=os.path.join(a.out,output_name+'-raw.png')
 bpy.ops.render.render(write_still=True)
 output=os.path.join(a.out,output_name+'.png')
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',scene.render.filepath,'-vf',('nlmeans=s=7:p=7:r=15' if name=='glass' else 'nlmeans=s=2.5:p=7:r=11'),'-frames:v','1',output],check=True)
 os.remove(scene.render.filepath)
 print('PLATE_COMPLETE',name,output,flush=True)
