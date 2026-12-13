#pragma once
#include "optics.h"

namespace umbra {
// Build a stationary cloud volume projection once. Its slow differential drift
// and the much faster angular corona use different parts of the same field.
struct Weather {
    static constexpr int size=2048;
    vector<float> map;
    Weather():map(size*size) {
        #pragma omp parallel for
        for(int j=0;j<size;j++) for(int i=0;i<size;i++){
            float x=i*.0037f,y=j*.0037f;
            float m=mist(x+2,y+18);
            map[i+j*size]=mist(x+1.8f*m,y+.93f*m);
        }
    }
    float operator()(float x,float y) const {
        x=std::clamp(x,0.f,float(size-2));y=std::clamp(y,0.f,float(size-2));
        int ix=x,iy=y;
        auto p=&map[ix+iy*size];
        return mix(mix(p[0],p[1],x-ix),mix(p[size],p[size+1],x-ix),y-iy);
    }
};

struct Sun {
    float t,r,light,inside,cover,flare,heat;
    V p;
    Sun(float seconds,float radius,float energy): t(seconds),r(radius) {
        float rise=fade(4.5f,6.4f,t),night=fade(10.7f,13.45f,t);
        float burst=fade(15.72f,16.48f,t),after=fade(24.f,26.f,t);
        light=rise*(1-burst);
        inside=rise*(1-night*.97f)*(1-burst);
        cover=fade(9.7f,13.6f,t);
        flare=(bell((t-13.15f)*3.7f)*2.2f+bell((t-15.94f)*6.5f)*3.8f)*(.86f+.31f*energy);
        heat=.82f*rise-.62f*night-.19f*burst+.45f*after;
        p={-.63f*(1-fade(6,11.2f,t)),.20f*(1-fade(7,11.4f,t)),0};
    }
    void paint(Frame& f,const Weather& noise) const {
        float inv=1.f/f.unit;
        float opening=1-fade(4.25f,6.8f,t),dawn=fade(24.4f,26.8f,t);
        float nimbus=fade(9.4f,13,t)*light;
        float diamond=2.54f+(t-13)*.92f;
        float fx=std::cos(diamond)*r,fy=std::sin(diamond)*r;
        // Distant haze is half-resolution. Preserve a full-resolution solar limb.
        Image sky(f.w/2,f.h/2);
        for(int j=0;j<sky.h;++j) for(int i=0;i<sky.w;++i){
            float x=(i*2+.5f-f.w*.5f)*inv-p.x,y=(j*2+.5f-f.h*.5f)*inv-p.y;
            float d=std::sqrt(x*x+y*y);
            float q=noise(825+251*x+7*t,900+522*y-58*x-5*t);
            float clouds=noise(916+x*290-t*10,958+y*380+61*q);
            float band=sq(sat(.5f+(q-.53f)*3));
            V fog=V{.0028f,.0052f,.009f}+V{.007f,.034f,.056f}*((.26f+band)*(.56f+.33f*x)*(.88f+opening));
            V ash=V{.027f,.012f,.009f} + brass*(.031f*band+.015f*clouds);
            V c=mix(fog,ash,heat);
            float a=1/(1+1.33f*d*d);
            c+=V{.76f,.326f,.083f}*(inside*a*(.12f+.78f*band+.6f*clouds));
            c+=V{.32f,.08f,.023f}*((.1f+band)*bell(y*2.7f+.59f)*dawn*.27f);
            if(nimbus>.001f){
                float theta=std::atan2(y,x);
                float rad=std::max(0.f,d-r);
                float warp=.072f*std::sin(5*theta+t*.6f)*rad+.33f*rad*rad;
                float u=theta+warp+.068f*t;
                float m=noise(840+576.f*std::cos(u),799+496.f*std::sin(u)+147*rad+8*t);
                float rays=std::pow(sat(.39f+(m-.48f)*2.15f),3.f);
                float gas=noise(968+x*412+105*m,891+y*529+t*11);
                V fire=mix(V{1.17f,.32f,.057f},V{1.12f,.90f,.54f},sat(1-9*rad));
                c+=fire*((.24f+rays*2.7f)*nimbus*(.25f+gas)*std::exp(-rad*(4.1f+5.f*q)));
                c+=ember*(nimbus*bell(rad*19)*(.72f+3*sq(gas)));
            }
            sky.at(i,j)=c;
        }
        float qx=r*(1-cover)*3.46f,qy=-qx*.24f;
        float size=r*(.28f+.716f*cover);
        float rimGain=2.2f+.62f*std::sin(t*3);
        for(int j=0;j<f.h;++j) for(int i=0;i<f.w;++i){
            float x=(i-f.w*.5f)*inv-p.x,y=(j-f.h*.5f)*inv-p.y;
            V c=sky.read(i*.5f-.25f,j*.5f-.25f);
            if(light>.0001f){
                float d=std::sqrt(sq(x)+sq(y));
                float edge=d-r;
                float star=fade(inv*1.5f,-inv*1.5f,edge);
                float eclipse=fade(size+inv,size-inv,std::sqrt(sq(x-qx)+sq(y-qy)))*fade(.42f,.59f,cover);
                float sunspot=noise(990+x*211-t*8,1040+y*450+18*x);
                c+=V{2.5f,1.29f,.54f}*(star*light*(.69f+1.01f*sunspot+.48f*y));
                c+=brass*(light*.16f/(.039f+std::abs(edge)*5.2f));
                c=mix(c,V{.0024f,.0023f,.003f},eclipse*light);
                c+=brass*(light*rimGain*bell(edge*174)*cover*(1-eclipse*(1-fade(.96f,1.f,cover))));
                if(flare>.001f) {
                    float a=x-fx,b=y-fy;
                    c+=V{1.9f,1.52f,1.02f}*(flare*(.008f/(.00087f+a*a+b*b)+.16f*bell(b*92)*bell(a*1.12f)));
                }
            }
            f.at(i,j)=c;
        }
    }
};
} // namespace umbra
