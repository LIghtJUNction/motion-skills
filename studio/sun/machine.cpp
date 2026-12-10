// PENDULUM / mechanical sun. Orthographic surface renderer.
#include <bits/stdc++.h>
#include <omp.h>
using namespace std;
using F=float;
constexpr F pi=M_PI, tau=2*pi;
inline F sq(F x){return x*x;}
inline F sat(F x){return max(0.f,min(1.f,x));}
inline F sm(F x){x=sat(x);return x*x*(3-2*x);}
inline F S(F a,F b,F x){return sm((x-a)/(b-a));}
inline F mod1(F x){return x-floorf(x);}
inline F bell(F x){return 1/(1+x*x);}
inline F near1(F x){return abs(mod1(x+.5f)-.5f);}
struct V{
 F x=0,y=0,z=0;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(F b)const{return{x*b,y*b,z*b};}
 V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
 V operator/(F b)const{return *this*(1/b);}
 F dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 F len(){return sqrtf(dot(*this));}
 V unit(){return *this*(1/sqrtf(dot(*this)+1.e-20f));}
 V rotXY(F c,F s)const{return{x*c-y*s,y*c+x*s,z};}
 V rotYZ(F c,F s)const{return{x,y*c-z*s,z*c+y*s};}
 V rotXZ(F c,F s)const{return{x*c+z*s,y,z*c-x*s};}
 V rotXY(F a)const{return rotXY(cosf(a),sinf(a));}
};
inline V operator*(F a, V b){return b*a;}
template<class T> inline T mix(T a,T b,F v){return a+(b-a)*v;}
V white{1,1,1},fire{255,81,39},ivory{245,239,223},blue{113,160,178};
enum Mats {AIR,SUN,CHROME,BLACK,BRUSH,HATCH,COPPER,LUMEN,BALL,SCALE,IRIS,REED,SCREW,TOOTH,TRACK,INLAY,JEWEL};
int W,H;
F t,cn,sn,cr,sr,scale,panx,pany,elastic,focus,macro,spec,phase,globalSpin,air,dia;
struct Vertex{V p,n;F u,v;};
Vertex operator+(const Vertex&a,const Vertex&b){return {a.p+b.p,a.n+b.n,a.u+b.u,a.v+b.v};}
Vertex operator-(const Vertex&a,const Vertex&b){return {a.p-b.p,a.n-b.n,a.u-b.u,a.v-b.v};}
Vertex operator*(const Vertex&a,F b){return{a.p*b,a.n*b,a.u*b,a.v*b};}
Vertex mixV(const Vertex&a,const Vertex&b,F t){return a+(b-a)*t;}
inline V camera(V p){return p.rotXZ(cn,sn).rotXY(cr,sr);}
inline V point(V w){V p=camera(w); return {W*.5f+scale*(p.x-panx),H*.5f+scale*(p.y-pany),p.z};}
inline Vertex vertex(V p,V n,F u=0,F v=0){return {point(p),camera(n),u,v};}
struct Pix{F z; int m;V n;F u,v;};
vector<Pix> g;vector<V> raw,finalimg;vector<unsigned char> out;
inline void half(Vertex a,Vertex b,Vertex c,Vertex d,int m){
 int y0=max(0,int(ceilf(a.p.y))),y1=min(H,int(ceilf(b.p.y)));
 if(y0>=y1)return;
 auto s1=(b-a)*(1/(b.p.y-a.p.y)),s2=(d-c)*(1/(d.p.y-c.p.y));
 for(int y=y0;y<y1;y++){
   Vertex A=a+s1*(y-a.p.y), B=c+s2*(y-c.p.y);
   if(A.p.x>B.p.x)swap(A,B);
   int x0=max(0,int(ceilf(A.p.x))),x1=min(W,int(ceilf(B.p.x)));
   if(x0>=x1)continue;
   Vertex ds=(B-A)*(1/(B.p.x-A.p.x)),q=A+ds*(x0-A.p.x);
   Pix *row=&g[y*W];
   for(int x=x0;x<x1;x++){
     if(q.p.z>row[x].z)row[x]={q.p.z,m,q.n,q.u,q.v};
     q=q+ds;
   }
 }
}
inline void tri(Vertex a,Vertex b,Vertex c,int m){
 if(min(min(a.p.x,b.p.x),c.p.x)>=W || max(max(a.p.x,b.p.x),c.p.x)<0)return;
 if(a.p.y>b.p.y)swap(a,b);
 if(a.p.y>c.p.y)swap(a,c);
 if(b.p.y>c.p.y)swap(b,c);
 if(c.p.y<0||a.p.y>=H)return;
 half(a,b,a,c,m);half(b,c,a,c,m);
}
inline void quad(Vertex a,Vertex b,Vertex c,Vertex d,int m){tri(a,b,c,m);tri(a,c,d,m);}
struct Profile{F r,z,nr,nz;};
void surface(const vector<Profile>&pf,int m,F angle=0,F arc=tau,V ofs={},int steps=0,F scallop=0){
 if(!steps)steps=max(16,int(arc*min(102.f,max(31.f,scale*.245f))));
 int n=pf.size();
 Vertex rows[2][128];
 for(int j=0;j<=steps;j++){
   F a=arc*j/steps, u=a+angle,c=cosf(u),s=sinf(u);
   Vertex *row=rows[j&1],*pre=rows[1-(j&1)];
   for(int i=0;i<n;i++){
     Profile b=pf[i];
     F r=b.r,gn=b.nr;
     F k=scallop*cosf(a*12);
     row[i]=vertex({(r+k)*c+ofs.x,(r+k)*s+ofs.y,b.z+ofs.z},{gn*c,gn*s,b.nz},a,r);
     if(i && j)quad(pre[i-1],pre[i],row[i],row[i-1],m);
   }
   if(arc<tau-.0001f && (j==0||j==steps)){
     V normal=camera(V{-s,c,0}*(j==0?-1:1));
     for(int k=0;k<n-2;k++){
       auto h=row[0],l=row[k+1],q=row[k+2];h.n=l.n=q.n=normal;
       tri(h,l,q,BLACK);
     }
   }
 }
}
void ring(F a,F b,F z,F halfZ,F bevel,int mat,F rot=0,F arc=tau,V ofs={},int steps=0,F scallop=0){
 F q=min(bevel,min((b-a)*.498f,halfZ*.99f));
 vector<Profile> pf;
 F c=(a+b)/2,w=(b-a)/2;
 int samples=(q*scale<.6f?1:q*scale<4?3:6);
 for(int k=0;k<4;k++){
  F x=c+((k==0||k==3)?1:-1)*(w-q),y=z+(k<2?1:-1)*(halfZ-q);
  for(int i=0;i<=samples;i++){
   F an=pi*.5f*(k+F(i)/samples),u=cosf(an),v=sinf(an);
   pf.push_back({x+u*q,y+v*q,u,v});
  }
 }
 pf.push_back(pf[0]);
 surface(pf,mat,rot,arc,ofs,steps,scallop);
}
void orb(V pos,F rad,int mat,int count=36){
 vector<Profile> p;
 for(int i=0;i<=count/2;i++){
   F a=(2*F(i)/count-.5f)*pi;
   F s=sinf(a),c=cosf(a);
   p.push_back({c*rad,s*rad,c,s});
 }
 surface(p,mat,0,tau,pos,count);
}
F split(F d,F start,F finish){return d*(S(start,start+1.5,t)-S(finish,finish+.58,t));}
F ballphase,surfacephase,turbine,spread,loosen;
void cameraRig(){
 F az=.04f*S(.8,1.9,t)+.993f*S(1.6,4.95,t)+.10f*S(4.95,6.6,t)-.61f*S(6.2,8.3,t);
 F roll=-.33f*S(1.1,3.95,t)+.56f*S(3.5,7.7,t);
 F zoom=.165f+.006f*S(.7,2.1,t)-.039f*S(1.96,4.22,t)+.038f*S(5.65,7.52,t);
 panx=pany=0;macro=0;focus=0;
 globalSpin=-.35f*t+.8f*S(2,4,t)+1.3f*S(6,7.5,t);
 ballphase=-globalSpin*.7f-.32f*t-.8f*S(5,7.5,t);
 surfacephase=.21f*t+1.2f*S(2,4.5,t);
 turbine=-.16f*t-1.25f*S(5,7,t)-.85f*S(10,12,t);
 spread=S(2.3,4.4,t)-S(6,7.47,t);
 if(t>=7.5f&&t<9.5f){
   F u=(t-7.5f)/2;
   macro=1;az=.84f-.44f*u; roll=-.68f+.12f*u;
   zoom=.78f+.38f*S(0,1.4,u);
   F a=-.9f+u*.66f;
   V target=V{1.77f*cosf(a),1.77f*sinf(a),.15f}.rotXZ(cosf(az),sinf(az)).rotXY(roll);
   panx=target.x;pany=target.y;focus=target.z+.17f;
 }
 if(t>=9.5f&&t<11.5f){
   F u=(t-9.5f)/2;
   macro=2;az=-.8f-.30f*u; roll=.48f-.23f*u;
   zoom=.87f-.31f*u;
   F a=-.35f+.50f*u;
   V target=V{2.10f*cosf(a),2.10f*sinf(a),.32f}.rotXZ(cosf(az),sinf(az)).rotXY(roll);
   panx=target.x;pany=target.y;focus=target.z+.10f;
 }
 if(t>=11.5f){
   az=.73f*(1-S(11.43,13.62,t));
   roll=-.44f*(1-S(11.2,13.68,t));
   zoom=.37f-.20f*S(11.27,13.41,t)-.005f*S(13.35,15,t);
 }
 scale=H*zoom;
 cn=cosf(az);sn=sinf(az);cr=cosf(roll);sr=sinf(roll);
 air=S(13.5f,15.1f,t);
 spec=.43f*t+1.1f*S(1.7,3.5,t)+.55f*S(11.6,13.6,t);
 phase=S(1.57,3.2,t);
 dia=S(.06,.42,t)*(1-S(2.7,3.6,t));
}
void build(){
 if(t<15.4f){
 F z0=-.52f+split(-2.97f,2.32,6.84),z1=-.22f+split(-1.83f,2.43,6.69),z2=.10f+split(-.7f,2.57,6.43),z3=.32f+split(1.41f,2.65,6.23),z4=.50f+split(2.71f,2.74,6.01);
 F r=globalSpin,r2=surfacephase,r3=ballphase;
 F eject=7.2f*sq(S(13.6,15.32,t));
 F e=eject;
 if(t<.05f)return;
 // rear case
 ring(1.12+e,2.535+e,z0,.16,.058,BLACK,r);
 ring(2.54+e,2.58+e,z0,.124,.011,HATCH,r);
 ring(1.075+e,1.125+e,z0,.14,.01,CHROME,r);
 for(int i=0;i<3;i++)ring(2.553+e,2.595+e,z0-.116+i*.116,.009,.006,CHROME,r);
 e=eject*1.22;
 ring(1.22+e,2.428+e,z1,.125,.033,BRUSH,r2);
 ring(1.36+e,2.05+e,z1+.12,.026,.008,TRACK,r2);
 ring(2.422+e,2.48+e,z1,.091,.014,COPPER,r2);
 ring(2.454+e,2.501+e,z1-.055,.015,.009,CHROME,r2);
 for(int i=0;i<5;i++)ring(1.58f+.085f*i+e,1.60f+.085f*i+e,z1+.149,.006,.005,INLAY,r2);
 ring(1.148+e,1.225+e,z1,.1,.01,BLACK,r2);
 // carrier
 e=eject*1.54;
 ring(1.08+e,1.48+e,z2,.165,.035,BLACK,r2);
 ring(1.013+e,1.092+e,z2,.172,.026,CHROME,r2);
 ring(1.445+e,1.528+e,z2,.139,.019,CHROME,r2);
 ring(2.04+e,2.405+e,z2,.155,.027,BLACK,r2);
 ring(1.996+e,2.072+e,z2,.138,.013,CHROME,r2);
 ring(2.411+e,2.467+e,z2,.126,.014,HATCH,r2);
 for(int i=0;i<3;i++)ring(2.407+e,2.476+e,z2+.112f*(i-1),.007,.005,CHROME,r2);
 ring(1.742+e,1.775+e,z2-.024,.014,.01,COPPER,r3);
 for(int i=0;i<22;i++){
   F a=r3+tau*i/22;
   F rad=1.762f+e;
   V pos={rad*cosf(a),rad*sinf(a),z2+.056f};
   orb(pos,.213f,(i%11==0?JEWEL:BALL),macro==1?52:34);
 }
 // front ring carries screws and index
 e=eject*1.73;
 ring(2.054+e,2.391+e,z3,.052,.016,SCALE,r);
 ring(2.024+e,2.065+e,z3,.057,.008,CHROME,r);
 ring(2.375+e,2.44+e,z3,.060,.019,CHROME,r);
 ring(2.365+e,2.385+e,z3+.047,.01,.006,INLAY,r);
 ring(2.43+e,2.512+e,z3,.024,.012,BLACK,r);
 for(int i=0;i<8;i++){
   F a=r+tau*i/8+pi/8,rad=2.29f+e;
   V pos={rad*cosf(a),rad*sinf(a),z3+.047f};
   ring(.001,.072,0,.013,.008,TRACK,a,tau,pos,28);
   ring(.001,.063,.014,.012,.009,SCREW,a*2,tau,pos,28);
 }
 // independent fluted shutter petals
 e=eject*1.87f;
 F a0=turbine-1.25f*S(11.5,13.63,t)-1.1f*S(13.52,15,t);
 ring(1.022+e,1.137+e,z4,.11,.022,COPPER,a0);
 ring(1.017+e,1.044+e,z4+.102,.023,.008,LUMEN,a0);
 ring(1.111+e,1.146+e,z4+.091,.012,.005,CHROME,a0);
 for(int i=0;i<24;i++){
   F az=a0+tau*i/24;
   F rt=.05f*S(11.5,13.15,t);
   ring(1.148f+e,1.488f+e,z4-.062,.07,.033,i%4?IRIS:BRUSH,az,.2455f,{},16);
   ring(1.178f+e,1.398f+e,z4+.009,.004,.003,i%6?INLAY:LUMEN,az+.035,.012f,{},3);
 }
 ring(1.416+e,1.481+e,z4+.042,.031,.019,BLACK,a0);
 ring(1.455+e,1.489+e,z4+.063,.009,.006,CHROME,a0);
 }
}
inline unsigned hash32(unsigned n){n^=n>>16;n*=0x7feb352d;n^=n>>15;n*=0x846ca68b;return n^(n>>16);}
inline F randf(unsigned n){return (hash32(n)>>8)*(1.f/16777216.f);}
F csp,ssp;
inline V studio(V R,F rough){
 R=R.rotXY(csp,ssp).rotYZ(.932327f,.361615f);
 F x=R.x,y=R.y,z=R.z;
 F base=12+21*sat(-y)+38*sq(sat(-z));
 V col={base*.84f,base*.95f,base*1.1f};
 F top=S(.28f-rough,.93f,-y+.13f*x)*(1-S(.816f-rough,.82f+rough,-y+.13f*x));
 F stripe=bell((y+.837f-.13f*x)/(.013f+rough*.18f));
 F side=S(.63f-rough,.65f+rough,x)*(1-S(.67f,1.f,x));
 F blade=bell((x-.584f)/(.021f+rough*.23f));
 F rim=S(-.46f+rough,-.56f-rough,x)*S(.46f,.94f,z-y*.4f);
 F bottom=S(.22f,.96f,y)*S(0.f,.68f,z);
 col=col+V{1,.99f,.95f}*(330*top+stripe*205+blade*150+side*185);
 col=col+V{.74f,.87f,1}*(240*rim);
 col=col+V{1,.82f,.72f}*(196*bottom);
 F hair=bell((y-.46f-.2f*x)/(.009f+rough*.16f));
 col=col+V{1,.91f,.87f}*(132*hair);
 return col;
}
inline F ellipseDist(F a,F b){return sqrtf(a*a+b*b);}
inline F ringmask(F d,F target,F width){return sat(.5f+width-abs(d-target));}
inline F diag(Pix p,int x,int y,F r,F px,F py){
 F local=atan2f(py,px)/tau;
 F rel=mod1(local+.25f+.12f*t);
 F mark=0,speed=S(.08f,1.08f,t);
 F q=scale*.0025f;
 F dra=ringmask(r,2.709f*scale,.88f*q)+ringmask(r,2.748f*scale,.42f*q);
 dra+=float(mod1((local+.5f)*72)<.57f)*ringmask(r,1.767f*scale,1.12f*q);
 dra+=ringmask(r,1.01f*scale,.91f*q);
 mark+=dra*S(rel,rel+.028f,speed);
 F tg=phase*6;
 if(t<1.93f){
 F scale2=scale*2.7f;
 F dist=sat(near1(local*96-.05f*t)*scale2*(tau/96));
 if(r<scale2+2&&r>scale2-(near1(local*12)<.061f?19:6)*scale/180)mark+=1-dist;
 F w=S(.22f,.72f,t);
 F an=pi*1.15f+.58f*t;
 F a=px*cosf(an)+py*sinf(an),b=py*cosf(an)-px*sinf(an);
 mark+=sat(1.22f-abs(b))*S(.18f,.76f,t)*(a>scale*1.05f&&a<scale*2.9f);
 mark+=sat(1.6f-abs(ellipseDist(a-2.71f*scale,b)-4));
 }
 return sat(mark);
}
const F taui=1/tau;
void render(){
 cameraRig();csp=cosf(spec);ssp=sinf(spec);
 Pix clear={-50,AIR,{},0,0};
 fill(g.begin(),g.end(),clear);
 build();
 F coreShading=S(1.2f,2.45f,t)*(1-S(13.45f,15.3f,t));
 V jewelCenter=point({1.762f*cosf(ballphase+tau*4/22),1.762f*sinf(ballphase+tau*4/22),.156f+split(-.7f,2.57,6.43)});
 F lightingPulse=bell((t-13.87f)*4)*.78f+bell((t-7.31f)*5)*.2f;
 F x0=W*.5f-panx*scale,y0=H*.5f-pany*scale;
 const int rr=max(1,int(scale*.022f));
 int offsets[]={1,-W,-1,W,2*W+2,-W*2+2,-W*2-2,W*2-2};
 auto screen=[&](int x,int y)->V{
  int i=y*W+x;
  Pix p=g[i];
  F px=(x-x0),py=(y-y0),r=sqrtf(px*px+py*py),rho=r/scale;
  F nx=px/scale,ny=py/scale;
  F sphereZ=sqrtf(max(0.f,1-rho*rho));
  if(rho<1 && sphereZ>p.z){p={sphereZ,SUN,{nx,ny,sphereZ},0,0};}
  const F vignette=sat(1.15f-.7f*(sq((x-W*.5f)/H)+sq((y-H*.50f)/H)));
  V bg=mix(V{8,9,14},V{6,27,35},air);
  F off=sat(1.0f-abs(rho-1.9f)/2.f);
  bg=bg+V{9,13,19}*(vignette*(1-air)*S(.1f,1.55f,t));
  bg=bg+V{20,7,2}*(air*bell((rho-.5f)*1.7f));
  V col=bg;
  F normFacing=0;
  if(p.m==SUN){
    V n=p.n,R=n*(2*n.z)-V{0,0,1};
    F diffuse=sat(n.dot({-.34f,-.58f,.741f}));
    F edge=sq(1-n.z);
    V reflected=studio(R,.105f);
    V molten=V{235,39,4}+V{32,86,27}*diffuse+reflected*(.093f+edge*.21f);
    molten=molten+V{40,105,28}*(bell((n.z-.18f)*7)*.59f);
    molten=molten+V{85,147,61}*(lightingPulse*.85f);
    col=mix(fire,molten,coreShading);normFacing=n.z;
    return col;
  }
  if(p.m){
    const int mat=p.m;
    V n=p.n.unit(); if(n.z<0)n=n*(-1.f);
    F facing=n.z,dotxy=n.x*nx+n.y*ny;
    F rough=.038f;
    F brushed=0;
    if(mat==HATCH){
      F zLocal=(p.z*cn+(nx*cr+ny*sr)*sn);
      F rib1=near1(116*p.u*taui+6.25f*zLocal),rib2=near1(116*p.u*taui-6.25f*zLocal);
      F step=min(rib1,rib2);
      F knurl=sat(11*step);
      F delta=(1-knurl)*.86f;
      n=(n+V{n.y,-n.x,.9f}*(delta*(rib1>rib2?1:-1))).unit();
      rough=.129f;brushed=knurl*5-13;
    }
    if(mat==BRUSH||mat==IRIS||mat==SCALE||mat==COPPER){
     rough=.142f;
     brushed=9.f*(randf((int)floorf(1144*p.v+113*p.u))-.5f);
    }
    if(mat==IRIS){
      F q=(p.u-.121f)/.121f;
      n=(n+camera({cosf(turbine+p.u)*.16f*q,sinf(turbine+p.u)*.19f*q,.01f})).unit();
    }
    V R=n*(2*n.z)-V{0,0,1};
    V reflectedR=R;
    if(mat==BALL||mat==JEWEL){
     F delta=0.21f*nx+0.16f*ny;
     reflectedR=R.rotXY(1-.50f*sq(delta),delta);
    }
    V env=studio(reflectedR,rough);
    F diffuse=sat(n.dot({-.37f,-.83f,.42f}));
    F edge=sq(1-n.z);
    F dark=0;
    if(mat==BLACK||mat==TRACK||mat==HATCH||mat==INLAY||mat==IRIS)dark=1;
    V metal=env*(.89f+.28f*edge)+V{33,32,30}*(.46f+.54f*diffuse);
    if(mat==SCALE ||mat==BRUSH)metal=env*.63f+V{108,109,106}*(.52f+.47f*diffuse+.23f*sat(nx*.37f-ny*.28f));
    if(mat==COPPER)metal=(env*.86f+V{59,62,64}*(.7f+.3f*diffuse))*V{1.18f,.715f,.485f};
    if(dark){
      V hi=V{17,20,25}*(.60f+.6f*diffuse)+env*(.157f+.18f*edge);
      if(mat==IRIS)hi=hi*1.33f;
      if(mat==HATCH)hi=hi*1.35f;
      if(mat==INLAY)hi=hi*.31f;
      if(mat==TRACK)hi=hi*.54f;
      metal=hi;
    }
    if(mat==BALL){
      F sweep=bell((R.y-.26f+.33f*R.x)/.06f);
      metal=(env+V{6,8,10})*(.53f+.47f*sat(n.z*1.3f)) + V{1,.82f,.65f}*(147*sweep);
      metal=metal*(.53f+.47f*S(-.4f,.57f,-R.y+R.z));
      if(R.y>.52f)metal=metal+V{63,59,53}*S(.52,1,R.y);
    }
    if(mat==JEWEL){
     metal=V{168,27,0}+V{75,60,9}*diffuse+env*(.24f+.30f*edge);
    }
    if(mat==SCALE){
     metal=metal+white*(6*cosf(521*p.v)+11.f*(randf(int(p.v*1581))-.5f));
     F tick=near1(p.u*144*taui);
     F longTick=near1(p.u*24*taui);
     F edgebevel=2.13f+.074f*(longTick<.06f);
     F mark=sat(.5f+(0.062f-tick)*(.091f*scale))*S(2.05f,2.068f,p.v)*S(edgebevel+.002f,edgebevel,p.v);
     metal=mix(metal,near1(p.u*4*taui)<.004?V{235,43,1}:V{14,15,18},mark);
    }
    if(mat==SCREW){
     F line=abs(sinf(p.u))*p.v;
     metal=mix(metal,V{8,10,15},sat(.5f+(.011f-line)*scale)*(1-S(.046f,.056f,p.v)));
    }
    F front=0;
    if(mat!=BALL&&mat!=JEWEL)front=rough*13;
    F glint=sat((-nx*R.x-ny*R.y-p.z*R.z)/sqrtf(.0001f+rho*rho+p.z*p.z));
    F reflected=S(.46f,.99f,glint);
    F ember=S(2.05f,1.06f,rho)*S(-.03f,.7f,-dotxy/(rho+.02f))+.81f*reflected;
    F temperature=.47f+.7f*lightingPulse;
    V warmed=metal+V{239,70,15}*(temperature*ember);
    if(mat==LUMEN)warmed=V{255,94,21}+env*.125f;
    // screen-space contact shadows
    F shade=0;
    if(true){
      for(int j=0;j<8;j++){
        F d=g[clamp(i+offsets[j]*rr,0,H*W-1)].z-p.z;
        F k=d*scale/(rr*(j<4?1.f:2.82f));
        shade+=sat(k*.96f-.13f)*sat(1.36f-.028f*k);
      }
    }
    F occlusion=sat(1.03f-shade*.071f);
    col=(warmed+V{1,1,1}*brushed)*occlusion;
    normFacing=facing;
  }
  if(t<3.3f){
    F layer=S(-1.8f,1.4f,(phase-.5f)*10.f-nx-.32f*ny);
    F shown=S(.14f,.41f,t-.42f*max(0.f,rho-1.f)-.19f*mod1((atan2f(py,px)/tau)+.25f));
    F edge=0;
    if(p.m&&x>1&&x<W-2&&y>1&&y<H-2){
      for(int j=0;j<4;j++){
       Pix q=g[i+offsets[j]];
       if(q.m!=p.m || abs(q.z-p.z)>.035f || q.n.dot(p.n)<.92f)edge=1;
      }
    }
    V linecol=ivory;
    if(p.m==COPPER||p.m==LUMEN||p.m==JEWEL)linecol=fire;
    V draft=mix(bg,V{34,43,54},.25f*bool(p.m));
    F ink=edge*.70f;
    if(p.m==BALL||p.m==JEWEL){
      ink+=.5f*S(.027f,.004f,abs(normFacing-.63f));
      F cx=fabsf(p.n.x), cy=fabsf(p.n.y);
      ink+=.6f*(1-S(.012f,.047f,min(cx,cy)))*(1-S(.34f,.38f,max(cx,cy)));
    }
    draft=mix(draft,linecol,.85f*sat(ink));
    draft=mix(draft,V{181,197,207},.72f*diag(p,x,y,r,px,py)*dia);
    col=mix(bg,mix(draft,col,layer),shown);
  }
  col=col+V{247,82,20}*(coreShading*(.08f+.12f*lightingPulse)*bell((rho-1)*15));
  if(t>.45f && t<2.32f){
   F a=S(.47f,1.14f,t)*(1-S(2.02f,2.30f,t)),u=x-jewelCenter.x,v=y-jewelCenter.y;
   F R=scale*.24f, radius=ellipseDist(u,v);
   F halo=ringmask(radius,R,1.55f*H/1080)*a;
   F h=H/1080.f, run=(u+v)*.7071f, side=(u-v)*.7071f;
   F len=220*h;
   F guide=sat(h+.4f-abs(side))*(run>R && run<R+len*a);
   F vEnd=jewelCenter.y+.7071f*(R+len);
   F uEnd=jewelCenter.x+.7071f*(R+len);
   guide+=sat(h+.34f-abs(y-vEnd))*(x>uEnd&&x<uEnd+150*h*S(.88f,1.f,a));
   F tip=sat(h*5.2f-ellipseDist(x-uEnd-150*h,y-vEnd))*S(.98f,1.f,a);
   col=mix(col,fire,sat(halo+.94f*guide+tip));
   F tx=(x-uEnd)/h-42.f,ty=(y-vEnd)/h+28;
   if(tx > -12&&tx<83&&ty>-18&&ty<18){
     F ink=0;
     if(abs(tx)<7.5f&&abs(ty)<7.5f)ink=sat(2.f-abs(abs(tx)-abs(ty)));
     for(int c=0;c<2;c++){
       F xx=tx-27.f-23.f*c;
       if(abs(xx)>10.5f)continue;
       F arc2=ellipseDist(xx,ty+5);
       if(ty< -5 || (xx>0 && ty+5 < .88f*xx)) ink=max(ink,sat(1.66f-abs(arc2-8.f)));
       if(ty>-.1f&&ty<12.3f)ink=max(ink,sat(1.70f-.72f*abs(xx+ty-4.f)));
       if(xx> -9.f&&xx<9.f)ink=max(ink,sat(1.67f-abs(ty-12)));
     }
     col=mix(col,ivory,ink*S(.98f,1.f,a));
   }
  }
  return col;
 };
 #pragma omp parallel for num_threads(2) schedule(dynamic,16)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)raw[y*W+x]=screen(x,y);
 #pragma omp parallel for num_threads(2) schedule(dynamic,16)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
   int i=y*W+x;V c=raw[i];
   if(macro>0){
     F b=sat((abs(g[i].z-focus)-.04f)*1.93f);
     if(b>.055f){
      V total=c;
      const static F ox[14]={-.8f,.8f,.21f,-.21f,.84f,-.84f,.1f,-.1f,.5f,-.5f,.62f,-.62f,-.3f,.3f};
      const static F oy[14]={-.2f,.2f,.8f,-.8f,.48f,-.48f,-.46f,.46f,.05f,-.05f,-.73f,.73f,.28f,-.28f};
      for(int j=0;j<14;j++)total=total+raw[clamp(x+int(roundf(ox[j]*b*7.1f)),0,W-1)+W*clamp(y+int(roundf(oy[j]*b*7.1f)),0,H-1)];
      c=mix(c,total*(1.f/15.f),S(.035f,.24f,b));
     }
   }
   else if(x>0 && y>0 && x<W-1 && y<H-1){
     V cross=(raw[i+1]+raw[i-1]+raw[i+W]+raw[i-W])*.25f;F diff=abs(cross.y-c.y)+abs(cross.x-c.x);
     c=mix(c,cross,.39f*sat(diff*.02f));
   }
   auto shoulder=[](F x){ return x>207?207+48.f*(x-207)/(x-159):x; };
   if(g[i].m!=AIR && t>2.4f && (((x-x0)*(x-x0)+(y-y0)*(y-y0))>scale*scale ||g[i].z>1.f)){
    V c0={shoulder(c.x),shoulder(c.y),shoulder(c.z)};
    c=mix(c,c0,.85f*S(2.4f,2.75f,t));
   }
   F n=2.1f*(randf(i*31443)-.5f);
   out[3*i+0]=clamp(int(c.x+n+.5f),0,255);out[3*i+1]=clamp(int(c.y+n+.5f),0,255);out[3*i+2]=clamp(int(c.z+n+.5f),0,255);
 }
}
int main(int argc,char**argv){
 W=atoi(argv[1]);H=W*9/16;
 g.resize(W*H);raw.resize(W*H);out.resize(W*H*3);
 const auto start=omp_get_wtime();
 for(int i=atoi(argv[2]);i<atoi(argv[3]);i+=atoi(argv[4])){
   t=i*(1.f/30);render();
   fwrite(out.data(),1,out.size(),stdout);
   if(i%15==0)cerr<<i<<" "<<omp_get_wtime()-start<<" sec\n";
 }
 cerr<<"elapsed "<<omp_get_wtime()-start<<" seconds\n";
}
