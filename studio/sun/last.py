import sol
from sol import *
lib=ct.CDLL('./silk.so')
lib.shine.argtypes=[ct.c_void_p,ct.c_float,ct.c_int]
img=np.empty((1080,1920,3),np.float32)
def silk(t,mode):
 lib.shine(img.ctypes.data,t,mode)
 # Light scattering with two radii
 g=cv.resize(img,(480,270),interpolation=cv.INTER_AREA)
 h=cv.GaussianBlur(g,(13,13),3)
 g2=cv.resize(g,(120,68),interpolation=cv.INTER_AREA)
 g2=cv.GaussianBlur(g2,(29,29),8)
 halo=cv.addWeighted(h,.31,g*0+cv.resize(g2,(480,270)),.56,0)
 k=[1.38,6.7,1.45][mode]
 out=cv.addWeighted(img,-k,cv.resize(halo,(1920,1080)),-k,0)
 arr=cv.convertScaleAbs(1-cv.exp(out),alpha=251)
 arr=cv.add(arr,(8,9,14,0))
 if mode==0:
  screen(B);dot(960,540,173,O)
  z=E(t,0,.72)
  arr=cv.addWeighted(arr,z,plate(),1-z,0)
 return arr
def test(t):
 if t<3.5:return silk(t,0)
 if t<8:return silk(t-3.5,1)
 return silk(.285+.94*(t-8),2)

def solar(t):
 if t<3.50:
  a=silk(t,0)
  if t>3.22:
   z=E(t,3.22,3.5)
   a=cv.addWeighted(a,1-z,silk(t-3.5,1),z,0)
  return a
 if t<8:
  a=silk(t-3.5,1)
  if t>7.6:
   z=E(t,7.60,8)
   a=cv.addWeighted(a,1-z,silk(.285+.94*(t-8),2),z,0)
  return a
 a=silk(.285+.94*(t-8),2)
 if t>11.89:
  put(a)
  dot(960,540,173*Q(t,11.89,12.6),O)
  return plate()
 return a
if __name__=='__main__':
 init()
 if 'render' in sys.argv:render(solar,0,380,'silk')
 else:sheet(solar,[3.48,4.69,6.81,7.65,8,8.42,9,10,10.5,11.22,12.17,12.6],'silk-revise')
