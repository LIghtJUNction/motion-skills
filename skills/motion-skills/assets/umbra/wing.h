#pragma once
#include "optics.h"

namespace umbra {
struct Texel {
    V rgb;
    float alpha;
    Texel operator+(Texel b) const { return {rgb+b.rgb,alpha+b.alpha}; }
    Texel operator*(float f) const { return {rgb*f,alpha*f}; }
};
struct Wing {
    vector<vector<Texel>> mip;
    explicit Wing(const std::string& path) {
        std::ifstream source(path,std::ios::binary);
        for(int i=0;i<=8;i++){
            int n=(1536>>i)*(2048>>i);
            vector<unsigned char> bytes(n*4);
            if(!source.read((char*)bytes.data(),n*4)) throw std::runtime_error("Incomplete wing");
            vector<Texel> level(n);
            for(int j=0;j<n;j++){
                const auto* b=&bytes[4*j];
                level[j]={{4*sq(b[0]/255.f),4*sq(b[1]/255.f),4*sq(b[2]/255.f)},sq(b[3]/255.f)};
            }
            mip.emplace_back(std::move(level));
        }
    }
    Texel read(float x,float y,int level) const {
        int w=1536>>level,h=2048>>level;
        x=std::clamp(x*w/1.2f-.5f,0.f,w-1.001f);
        y=std::clamp((y+.8f)*h/1.6f-.5f,0.f,h-1.001f);
        int ix=x,iy=y;
        auto p=&mip[level][ix+iy*w];
        return mix(mix(p[0],p[1],x-ix),mix(p[w],p[w+1],x-ix),y-iy);
    }
};
// Camera-space thorax, two flexible wings and the angle of incidence of a moving key.
struct Moth {
    V center;
    float span, roll, bank, pitch, flap, twist, key, power, opacity, heat;
    V axis(float x,float y,float z) const {
        float a=x*std::cos(bank)-z*std::sin(bank), b=z*std::cos(bank)+x*std::sin(bank);
        float c=y*std::cos(pitch)-b*std::sin(pitch);
        return {a*std::cos(roll)-c*std::sin(roll), c*std::cos(roll)+a*std::sin(roll),
                y*std::sin(pitch)+b*std::cos(pitch)};
    }
    V rib(float s,int side) const {
        float angle=flap+twist*s;
        return axis(side*std::cos(angle),0,std::sin(angle));
    }
    V surface(float s,float v,int side) const {
        return axis(side*.019f,v,0)+(rib(0,side)+rib(s*.5f,side)*4+rib(s,side))*(s/6);
    }
    void draw(Frame& f,const Wing& wing,float focal=0,float aperture=0) const {
        V o=f.screen(center); float r=span*f.unit;
        if(o.x<-1.6f*r||o.y<-1.6f*r||o.x>f.w+1.6f*r||o.y>f.h+1.6f*r||opacity<.002f) return;
        const int slices=r>110?44:r>24?6:1;
        const V up=axis(0,1,0)*r;
        for(int z=0;z<2;z++){
            int side=((bank>0)==(z==0))?-1:1;
            V last=surface(0,0,side);
            for(int i=0;i<slices;i++){
                float step=1.2f/slices, left=step*i;
                V next=surface(left+step,0,side),sideVec=(next-last)*(r/step),p=o+last*r;
                last=next;
                float det=sideVec.x*up.y-sideVec.y*up.x;
                if(std::abs(det)<.001f) continue;
                float dx=up.y/det,dy=-up.x/det,ex=-sideVec.y/det,ey=sideVec.x/det;
                float centerU=left+step*.5f;
                V mid=p+sideVec*(step*.5f);
                float dw=std::abs(sideVec.x)*step*.5f+std::abs(up.x)*.8f;
                float dh=std::abs(sideVec.y)*step*.5f+std::abs(up.y)*.8f;
                int xmin=max(0,int(mid.x-dw)),xmax=min(f.w-1,int(mid.x+dw));
                int ymin=max(0,int(mid.y-dh)),ymax=min(f.h-1,int(mid.y+dh));
                float tilt=side*bank+flap+twist*centerU;
                float level=std::clamp(std::log2(1090.f/max(1.f,r)),0.f,7.99f);
                for(int j=ymin;j<=ymax;j++){
                    float vmin=(j-p.y)*dy;
                    int start=xmin,end=xmax;
                    if(std::abs(dx)>1e-7f){
                        float a=p.x-vmin/dx,b=a+step/dx;
                        start=max(start,int(std::floor(min(a,b))));
                        end=min(end,int(std::ceil(max(a,b))));
                    }
                    for(int k=start;k<=end;k++){
                        float u=(k-p.x)*dx+vmin,v=(k-p.x)*ex+(j-p.y)*ey;
                        if(u<0||u>=step||std::abs(v)>.8f) continue;
                        float lod=level;
                        if(aperture>0){
                            float depth=(p.z+sideVec.z*u+up.z*v-o.z)/r;
                            lod=std::clamp(std::log2(1+aperture*std::abs(depth-focal)+.59f*1280.f/r),0.f,7.99f);
                        }
                        int l=lod; u+=left;
                        Texel a=wing.read(u,v,l);
                        if(r>25) a=mix(a,wing.read(u,v,l+1),lod-l);
                        if(a.alpha<.0001f) continue;
                        float incidence=tilt+(u-centerU)*twist;
                        float shine=bell((u+.44f*v-key+.32f*incidence+.12f*side)*3.55f);
                        float teal=sq(std::cos(incidence*1.5f+.54f*v));
                        V iridescent=V{.71f,.60f+.32f*teal,.48f+.68f*teal}*(.57f+.65f*teal+1.9f*shine);
                        V c=a.rgb*iridescent;
                        c=mix(c,brass*(c.x*.77f+c.y*.34f+c.z*.13f),heat);
                        V& dst=f.at(k,j);
                        dst=dst*(1-opacity*a.alpha)+c*(power*opacity);
                    }
                }
            }
        }
        if(r<2) return;
        auto pos=[&](float x,float y,float z=0.f){ return o+axis(x,y,z)*r; };
        const V glint=mix(V{.09f,.235f,.29f},brass*.3f,heat)*power;
        auto mark=[&](V p,float width,V c){
            float radius=max(.58f,width*r),opacityHere=opacity*sat(1.55f*r*width);
            f.dot(p.x,p.y,radius,c*opacityHere,opacityHere);
        };
        // Tapered abdomen with a thin rim on each segment.
        int count=std::clamp(int(r*.75f),6,480);
        for(int i=0;i<=count;i++){
            float t=float(i)/count,y=-.374f+.52f*t;
            float width=.015f+.016f*std::sqrt(sat(t*3))+.017f*bell((y-.022f)*13);
            float b=.42f+.46f*bell((fract(t*9)-.72f)*5);
            mark(pos(0,y),width,glint*(.17f*b));
            if(r>40) mark(pos(-width*.63f,y),width*.21f,glint*(.65f*b));
        }
        if(r<24) return;
        for(int s:{-1,1}){
            int steps=int(r*.57f)+1;
            for(int i=0;i<=steps;i++){
                float t=float(i)/steps;
                float x=s*(.012f+.112f*t+.132f*t*t);
                float y=.13f+.385f*t-.092f*t*t*t;
                mark(pos(x,y,.07f*t),.0024f+.004f*bell((t-.966f)*23),glint*.94f);
            }
            mark(pos(.024f*s,.131f),.021f,glint*.22f);
            mark(pos(.028f*s,.138f),.008f,glint*2.5f);
        }
        if(r<100) return;
        Random hair{732};
        for(int i=0;i<1800;++i){
            float y=hair()*.19f-.094f,x=hair.normal()*.014f*std::sqrt(1-sq(y*10));
            V point=pos(x,y);
            mark(point,.0028f,glint*(.18f+.79f*hair()));
        }
    }
};
} // namespace umbra
