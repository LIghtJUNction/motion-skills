#include <bits/stdc++.h>
using namespace std;
using F=float;
constexpr int W=1920,H=1080;
constexpr F pi=M_PI,tau=2*pi;
struct V{
 float x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(F s)const{return{x*s,y*s,z*s};}
 V operator*(V p)const{return{x*p.x,y*p.y,z*p.z};}
 V cr(V v)const{return {y*v.z-z*v.y,z*v.x-x*v.z,x*v.y-y*v.x};}
 float dot(V v)const{return x*v.x+y*v.y+z*v.z;}
 V u()const{return *this*(1/sqrtf(dot(*this)+1e-10f));}
 V rx(F a)const {return {x,y*cosf(a)-z*sinf(a),y*sinf(a)+z*cosf(a)};}
 V ry(F a)const {return {x*cosf(a)+z*sinf(a),y,z*cosf(a)-x*sinf(a)};}
 V rz(F a)const {return {x*cosf(a)-y*sinf(a),y*cosf(a)+x*sinf(a),z};}
};
inline float sat(F x){return min(1.f,max(0.f,x));}
inline F sq(F x){return x*x;}
inline F s(F x){return sat(x)*sat(x)*(3-2*sat(x));}
inline F e(F x,F a,F b){return s((x-a)/(b-a));}
template<typename T>T m(T a,T b,F u){return a+(b-a)*u;}
static V acc[W*H];
inline void split(int i,F f,F g,V c) {
 acc[i]=acc[i]+c*((1-f)*(1-g));acc[i+1]=acc[i+1]+c*(f*(1-g));
 acc[i+W]=acc[i+W]+c*((1-f)*g);acc[i+W+1]=acc[i+W+1]+c*(g*f);
}
inline void stroke(V p,V q,V c){
 float x=p.x+960,y=p.y+540,dx=q.x-p.x,dy=q.y-p.y;
 int n=1+int(max(abs(dx),abs(dy))*1.2f);
 c=c*(sqrtf(dx*dx+dy*dy+.26f)/n);
 if(n>150)return;
 dx/=n;dy/=n;
 for(int j=0;j<n;j++,x+=dx,y+=dy){
  if(x<0||y<0||x>=W-1||y>=H-1)continue;
  int i=x,k=y;split(k*W+i,x-i,y-k,c);
 }
}
float rn(unsigned n){n*=0x7feb352d;n^=n>>16;n*=0x846ca68b;n^=n>>15;return (n&16777215)/16777216.f;}
V orange{1,.165,.033};V honey{1,.44,.075};V ice{.08,.31,1.08};V cream{.99,.89,.67};
void plasma(float t){
 float a=e(t,.08,1.44),zoom=1+1.05*e(t,.25,2.1)+5.5*e(t,2.3,3.59);
 for(int i=0;i<20800;i++){
  float q=rn(i+3),h=q*2-1,mr=sqrtf(1-h*h),an=tau*rn(i+75022),l=rn(i+80123);
  V p={cosf(an)*mr,h,sinf(an)*mr};
  V north=p.cr({0,1,.2}).u();
  V east=p.cr(north);
  V prev;
  const F strength=.12+.88*rn(i+119214);
  V color=m(orange,honey,sq(sinf(6*p.y+2*p.z+t)))*strength;
  float alt=.042+.42*sq(l)+.1*sinf(5*p.x+p.z*3+t);
  float angle=2*p.x+2*p.z+t+sin(4*p.y-t);
  V tang=north*cosf(angle)+east*sinf(angle);
  V bitang=tang.cr(p);
  for(int j=0;j<=22;j++){
   float u=j/22.f, arc=u*alt*1.97f;
   V pt=(p*cosf(arc)+tang*sinf(arc))*(1+a*(alt*sinf(pi*u)+.023f*cosf(11*p.z+4*p.x-t*2)))+bitang*(.035f*sinf(pi*u)*sinf(4*u+11*p.y+t*4));
   pt=pt.ry(t*.53f).rz(t*.24f);
   F alpha=e(pt.z,-.48f,-.06f)+.12f;
   F v=sq(sinf(16*p.x+6*p.y+t*1.2f));
   V screen=(pt-V{.95f*e(t,2.3,3.8),.21f*e(t,2.3,3.8),0})*(zoom*171.f);
   F light=.16f+.53f*v+.92f*sq(1-sat(abs(pt.z)))+.91*powf(max(0.f,cosf(4*pi*u-t*7+an)),13);
   if(j) stroke(prev,screen,color*(a*alpha*light*.42f*(.65f+.27f*zoom)));
   prev=screen;
  }
 }
}
V fabric(float u,float v,float t){
 F w=t*1.65;
 float phi=3.7*u-2.5*v-w;
 float bend=cosf(1.81*u+w*.5)+sinf(v*3+w*.6);
 F h=185*sinf(phi+.77f*bend)+106*cosf(4*u+2*v+.34f*w)+17*sinf(13*v+w+u*4);
 F k=sin(u*1.85+v*.8-w*.65);
 return V{u*710+77*sinf(v*3-.7*w+u),v*345+206*k+82*cosf(v*4+u*3.8+w),h}.rx(.32+sinf(w*.56)*.41).rz(.26*cosf(.9*t)-.23);
}
void cloth(float t){
 float wide=e(t,-.1,1.55),b=e(t,1.78,4.6),z=m(1.5f,1.f,wide)+e(t,4.5,5.3)*.75f;
 for(int i=0;i<=780;i++){
  F v=i/390.f-1;
  F vv=v+.00064f*(rn(2+i)-.5);
  V prev;
  F bright=(i%18==0?2.8f:(.35f+1.1f*rn(4560+i)))*(i%5?1:.19);
  for(int j=0;j<=900;j++){
   F u=j/225.f-2;
   V p=fabric(u,vv,t);
   V a=(fabric(u+.0028,vv,t)-p).u();
   V c=(fabric(u,vv+.003,t)-p).u();
   V n=a.cr(c).u();
   F d=abs(n.dot({.35f,-.38f,.852f}));
   F spec=.18f+1.1*powf(d,5)+4*powf(d,56);
   F ne=sin(2*u-v*3+t);
   F br=.072f*bright*spec*(1.04f+.58f*ne);
   V s=m(m(orange,honey,.5f+.45f*ne),m(ice,cream,powf(d,4)*.97f),b);
   if(i%90<2)s=cream;
   F fog=.66f+.32f*tanhf(p.z*.008f);
   // Advect a short packet along each warp thread. Speed is a field over the weft coordinate.
   F flow=.47+.29f*cosf(2.12f*v);
   F phase=(u-flow*t+.39f*v)*3.45f;
   F packet=powf(sat(.5f+.5f*cosf(phase)),30);
   if(i%12<2) {s=m(s,cream,.7f*packet);br+=packet*flow*.83f;}
   F vp=z*1740/(1740-p.z);
   V pt=p*vp;
   if(j)stroke(prev,pt,s*(br*fog*(1.5f+.45f*cosf(2.03f*j+.72f*i))));
   if(j%9==0 && i>1)stroke(pt,fabric(u,vv-.00254f,t)*vp,s*(.15f*fog*spec));
   prev=pt;
  }
 }
}
V knot(float u,float t) {
 F v=cosf(u*3+t*.66);
 F r=312+120*v;
 F z=sin(3*u+t*.66)*159;
 return V{r*cosf(2*u),r*sinf(2*u),z}.rx(.81*sin(.81*t)).ry(t*.74-.6).rz(t*.58);
}
void helix(F t){
 float expand=e(t,0,1.4),un=e(t,3.35,4.6);
 float spread=expand*(1-un);
 float Z=1.26-.32*expand-.40*un;
 for(int j=0;j<=342;j++){
  F v=(j/342.f-.5f)*2;
  V prev;
  F brightness=(.32f+.68f*rn(3+j))*(j%16==0?2.8f:1.f);
  for(int i=0;i<=1584;i++){
   F u=tau*i/1584;
   V P=knot(u,t);
   V T=(knot(u+.003,t)-P).u();
   V N=T.cr(P.u()).u();
   V B=T.cr(N);
   F theta=4*u+.48*t+1.35f*v;
   V nor=N*cosf(theta)+B*sinf(theta);
   V pt=P+(nor*72.f+B*(v*34))*spread;
   F r=7.f+35.f*expand;
   pt=m(pt,V{cosf(u)*320,sinf(u)*320,0}+V{cosf(u),sinf(u),0}*(v*30),un);
   pt=pt*(Z*1650.f/(1650-pt.z));
   F br=(.04f+.31f*sq(nor.dot({.67,-.57,.47}))+.13f*sq(sinf(8*u-t*2)))*brightness;
   F light=.36+.64*sat(.4f+P.z/355);
   V co=m(m(ice,cream,sq(sinf(theta*1.5f))),m(orange,honey,v*.36f+.4f),e(t,1.4,3)+.1f*sinf(4*u));
   F show=e(t,-.16f+abs(v)*.67f,.11f+abs(v)*.81f);
   if(i&&show>0)stroke(prev,pt,co*(light*br*show*(.24f+.76f*spread)));
   prev=pt;
  }
 }
}
extern "C" void shine(V *output,float t,int mode){
 memset(acc,0,sizeof(acc));
 if(mode==0)plasma(t);
 if(mode==1)cloth(t);
 if(mode==2)helix(t);
 memcpy(output,acc,sizeof(acc));
}
