#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdint>
using namespace std;
const int W=1920,H=1080,N=W*H;
static float z[N],v[N],rough[N],grain[N];
static int m[N];
static float sq(float x){return x*x;}
static float clamp1(float x){return max(0.f,min(1.f,x));}
extern "C" void init(float *no,float *fin){
 for(int i=0;i<N;i++){
  float x=(i%W)/1.5f,y=(i/W)/1.5f;
  float d=hypotf(x+35*cosf(y*.02f),y-430 +sin(x*.023)*12);
  float a=x-615,b=y-330;
  float k=sin(1.6f*sqrtf(sq(a+.21f*b)+sq(1.18*b))+.32*no[i]);
  float t=sin(.014f*x+.018f*y);
  v[i]=no[i];
  rough[i]=.85f*no[i]+.23f*fin[i]+.075f*k*max(0.f,t)+.065f*sinf(d*1.72f+.42f*no[i]);
  grain[i]=fin[i];
 }
}
extern "C" void build(float *ptr,int count, float *cover){
 fill(z,z+N,0);fill(m,m+N,0);
 for(int j=0;j<count;j++,ptr+=8){
  float cx=ptr[0]*1.5f,cy=ptr[1]*1.5f,rx=ptr[2]*1.5f,ry=ptr[3]*1.5f,cz=ptr[4],rz=ptr[5],c=cosf(ptr[6]),s=sinf(ptr[6]);
  int mat=ptr[7];
  float dx=hypotf(rx*c,ry*s),dy=hypotf(ry*c,rx*s);
  int left=max(0,(int)(cx-dx-1)),right=min(W,(int)(cx+dx+2));
  int top=max(0,(int)(cy-dy-1)),bottom=min(H,(int)(cy+dy+2));
  if(left>=right)continue;
  for(int y=top;y<bottom;y++){
   int i=y*W+left;
   float a=((left-cx)*c+(y-cy)*s)/rx,b=(-(left-cx)*s+(y-cy)*c)/ry;
   for(int x=left;x<right;x++,i++,a+=c/rx,b-=s/ry){
    float q=1-a*a-b*b;
    if(q<0)continue;
    float h=cz+rz*sqrtf(q);
    if(h>z[i]){z[i]=h;m[i]=mat;}
   }
  }
 }
 for(int i=0;i<N;i++){
  int k=i+int(clamp1(z[i]/220)*21)+W*int(clamp1(z[i]/220)*39);
  if(k<N && m[i])cover[k]=1;
 }
}
static float palette[][3]={
  {245,239,223},{32,39,54},{42,51,70},{18,21,29},{246,231,190},{255,179,27},{13,16,22},{255,80,37},{50,62,86},{250,247,218},{236,117,41}
};
extern "C" void shade(unsigned char *image,float *blur,float *near,float blend,int seed){
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  int i=y*W+x,ti=i;
  int j=max(2,min(W-3,x+int(v[i]*1.2f)))+max(2,min(H-3,y+int(v[(i+128267)%N]*1.2f)))*W;
  int mat=m[j];
  float lit=1,hi=0;
  if(!mat){
   float grad=.017f-.048f*(sq((x-730.f)/1200)+sq((y-380.f)/980));
   lit+= blend*(grad-.235f*blur[i]-.13f*near[i]+v[i]*.013f);
  }else{
   float px=(z[j-1]-z[j+1])*.75f+.47f*(rough[ti>0?ti-1:0]-rough[ti+1<N?ti+1:N-1]);
   float py=(z[j-W]-z[j+W])*.75f+.47f*(rough[ti>W?ti-W:0]-rough[ti+W<N?ti+W:N-1]);
   float nz=1.f/sqrtf(px*px+py*py+1),nx=px*nz,ny=py*nz;
   float d=clamp1(-.39f*nx-.68f*ny+.62f*nz),h=clamp1(-.235*nx-.365*ny+.9*nz);
   float ao=0;
   for(int a : {-1,1,-W,W}){
    int k=clamp(j+a*8,0,N-1),l=clamp(j+a*29,0,N-1);
    ao+=clamp1((z[k]-z[j]-4)/17)*.094f+clamp1((z[l]-z[j]-10)/43)*.069f;
   }
   float rim=1-nz;
   float amb=1-ao;
   lit=amb*(.49f+.62f*d+.05f*v[ti]+.12f*rim);
   h*=h;h*=h;h*=h;
   hi=(h*h*28 + 8*h + 12*rim*rim)*amb;
   if(mat==6 || mat==3) hi*=.63f;
   if(mat==7) {lit=1+(lit-1)*blend; hi*=blend*.66;}
  }
  float g=(grain[i]+.17f*grain[(i+seed*8824)%N])*(mat?3.6f:1.9f)*blend;
  for(int n=0;n<3;n++){
    float col=palette[mat][n]*lit+hi+g;
    if(mat==7)col=col*(.995f+blend*(n==0?.08f:0.f));
    image[3*i+n]=(unsigned char)clamp(col,0.f,255.f);
  }
 }
}
extern "C" void chalk(unsigned char* img,unsigned char* out,int seed, float analog, float flat){
 for(int y=0;y<H;y++){
 int jitter = (int)(grain[(seed*2032+y/3)%N]*1.4f*analog);
 float scan = 1-analog*(.25f*(y%4==0)+.10f*(y%4==1));
 for(int x=0;x<W;x++){
  int i=y*W+x;
  int j=(i+73837*seed)%N;
  int dx=roundf((v[j]*2.3f+grain[j]*.58f)*(1-analog)*flat);
  int dy=roundf((v[(j+54803)%N]*2.5f+grain[(j+38111)%N]*.66f)*(1-analog)*flat);
  int k=clamp(y+dy,0,H-1)*W+clamp(x+dx+jitter,0,W-1);
  float d=.915f+.22f*grain[j]+.07f*v[i]+.10f*rough[i];
  float g=(3.6f*grain[j]+3.5f*v[i]+1.f)*flat;
  float dry=1-(1-clamp1(d))*.9f*(1-analog)*flat;
  for(int c=0;c<3;c++){
   int q=(k/W)*W+clamp((k%W)+(int)((c-1)*3*analog),0,W-1);
   float v=img[3*q+c]*dry*scan+g;
   out[3*i+c]=(unsigned char)clamp(v,0.f,255.f);
  }
 }
 }
}
