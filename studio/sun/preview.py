"""Cut a silent, looping trailer from the finished master."""
import cv2 as cv, subprocess as sp
from PIL import Image
from pathlib import Path
cv.setNumThreads(1)
# Start frame and number of frames at 30 fps. Sample every second frame.
edits=[(663,42),(1136,36),(1314,30),(1556,42),(1756,32),(1892,40),(2054,30),(2149,36),(2452,28),(2536,60)]
target='Motion-Skills-Sun.gif'
cap=cv.VideoCapture('Motion-Skills-Sun.mp4')
def create(w,fps):
 p=sp.Popen(['ffmpeg','-v','error','-y','-filter_complex_threads','2','-f','rawvideo','-s',f'{w}x{w*9//16}','-pix_fmt','bgr24','-r',str(fps),'-i','-','-filter_complex','split[a][b];[a]palettegen=stats_mode=single:max_colors=256:reserve_transparent=0[pal];[b][pal]paletteuse=new=1:dither=bayer:bayer_scale=4','-loop','0','-gifflags','+offsetting',target],stdin=sp.PIPE)
 frames=0
 for first,count in edits:
  cap.set(cv.CAP_PROP_POS_FRAMES,first)
  for j in range(count):
   ret,im=cap.read()
   assert ret
   if j%(30//fps)==0:
    frames+=1
    p.stdin.write(cv.resize(im,(w,w*9//16),interpolation=cv.INTER_AREA).tobytes())
 p.stdin.close();assert p.wait()==0
 gif=Image.open(target);assert gif.n_frames==frames and gif.info.get('loop')==0
 total=0
 for i in range(gif.n_frames):
  gif.seek(i);total+=gif.info['duration']
  assert gif.convert('RGBA').getextrema()[3]==(255,255)
 print(gif.size,gif.n_frames,total,Path(target).stat().st_size)
for w in (544,480,432):
 create(w,15)
 if Path(target).stat().st_size < 7900000:break
