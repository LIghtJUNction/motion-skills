#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

namespace umbra {
using std::min;
using std::max;
using std::vector;
constexpr float pi=3.14159265f, tau=pi*2;
inline float sat(float x) { return std::clamp(x,0.f,1.f); }
inline float sq(float x) { return x*x; }
inline float fade(float a,float b,float v) {
    float u=sat((v-a)/(b-a)); return u*u*(3-2*u);
}
inline float bell(float x) { return std::exp(-x*x); }
inline float fract(float x) { return x-std::floor(x); }
inline uint32_t hash(uint32_t v) {
    v ^= v>>16; v*=0x7feb352du; v^=v>>15; v*=0x846ca68bu; return v^(v>>16);
}
inline float rnd(uint32_t i) { return (hash(i)>>8)*(1.f/16777216); }
struct Random {
    uint32_t id;
    float operator()() { return rnd(++id); }
    float normal() { return ((*this)()+(*this)()+(*this)()+(*this)()-2)*1.73f; }
};
struct V {
    float x=0,y=0,z=0;
    V operator+(V q) const { return {x+q.x,y+q.y,z+q.z}; }
    V operator-(V q) const { return {x-q.x,y-q.y,z-q.z}; }
    V operator*(float a) const { return {x*a,y*a,z*a}; }
    V operator*(V a) const { return {x*a.x,y*a.y,z*a.z}; }
    V& operator+=(V q) { return *this=*this+q; }
};
template<class T> inline T mix(T a,T b,float u) { return a*(1-u)+b*u; }
constexpr V ice{.17f,.59f,1.22f}, brass{1.55f,.68f,.16f}, ember{2.15f,.23f,.042f};
inline float sampleNoise(float x,float y) {
    int i=std::floor(x),j=std::floor(y);
    uint32_t k=uint32_t(i)+uint32_t(j)*5119u;
    float u=x-i,v=y-j;
    u=u*u*(3-2*u); v=v*v*(3-2*v);
    return mix(mix(rnd(k),rnd(k+1),u),mix(rnd(k+5119),rnd(k+5120),u),v);
}
inline float mist(float x,float y) {
    float value=0.f,weight=.5f;
    for(int i=0;i<7;i++){
        value+=weight*sampleNoise(x,y);
        float u=x*1.72f-y*1.16f;
        y=y*1.72f+x*1.16f; x=u; weight*=.54f;
    }
    return value;
}
struct Image {
    int w,h;
    vector<V> data;
    Image(int width, int height):w(width),h(height),data(w*h) {}
    V& at(int x,int y) { return data[x+y*w]; }
    V read(float x,float y) const {
        x=std::clamp(x,0.f,w-1.001f); y=std::clamp(y,0.f,h-1.001f);
        int i=(int)x,j=(int)y; float a=x-i,b=y-j;
        const V *p=&data[i+j*w];
        return mix(mix(p[0],p[1],a),mix(p[w],p[w+1],a),b);
    }
    Image half() const {
        Image a(w/2,h/2);
        for(int y=0;y<a.h;y++) for(int x=0;x<a.w;x++){
            auto p=&data[2*(x+y*w)];
            a.at(x,y)=(p[0]+p[1]+p[w]+p[w+1])*.25f;
        }
        return a;
    }
    void blur(){
        vector<V> temp(w*h);
        for(int axis=0;axis<2;axis++){
            int d=axis?w:1, n=axis?h:w;
            for(int y=0;y<h;y++) for(int x=0;x<w;x++){
                int j=axis?y:x,k=x+w*y;
                V v=data[k]*6;
                for(int i=1;i<=2;i++)
                    v+=(data[k+min(n-j-1,i)*d]+data[k-min(j,i)*d])*(i==1?4.f:1.f);
                temp[k]=v*.0625f;
            }
            data.swap(temp);
        }
    }
};
inline float film(float x) {
    x=max(0.f,x-.0012f);
    float a=(x*(2.3f*x+.055f))/(x*(2.25f*x+.66f)+.18f);
    return std::sqrt(min(1.f,a));
}
struct Frame : Image {
    float unit;
    Frame(int width,int height):Image(width,height),unit(h*.5f) {}
    V screen(V p) const { return {p.x*unit+w*.5f,p.y*unit+h*.5f,p.z}; }
    void dot(float x,float y,float r,V color,float alpha=0) {
        if(x<-r||y<-r||x>=w+r||y>=h+r||r<=0) return;
        if(r<=1.25f && alpha==0){
            int i=std::floor(x),j=std::floor(y);
            if(i<0||i>=w-1||j<0||j>=h-1) return;
            float a=x-i,b=y-j;
            V* p=&at(i,j); color=color*(1.25f*r*r);
            p[0]+=color*((1-a)*(1-b));p[1]+=color*(a*(1-b));
            p[w]+=color*((1-a)*b);p[w+1]+=color*(a*b);
            return;
        }
        float inv=1/sq(r);
        int top=min(h-1,int(y+r)),right=min(w-1,int(x+r));
        for(int j=max(0,int(y-r));j<=top;++j){
            for(int i=max(0,int(x-r));i<=right;++i){
                float d=(sq(i-x)+sq(j-y))*inv;
                if(d>=1) continue;
                float coverage=alpha>0?sat((1-d)*max(1.f,r*.65f)):sq(1-d);
                V& p=at(i,j); p=p*(1-coverage*alpha)+color*coverage;
            }
        }
    }
    // Diffuse a fraction of linear radiance before applying the film curve.
    vector<unsigned char> finish(float gain,int seed) {
        Image glow=half();
        vector<Image> pyramid;
        for(int i=0;i<5;i++){
            pyramid.push_back(glow.half());
            glow=std::move(pyramid.back());
            glow.blur();
            pyramid.back()=glow;
        }
        for(int i=3;i>=0;i--){
            auto& im=pyramid[i]; auto& lo=pyramid[i+1];
            for(int y=0;y<im.h;y++) for(int x=0;x<im.w;x++)
                im.at(x,y)=im.at(x,y)*.50f+lo.read(x*.5f-.25f,y*.5f-.25f)*.65f;
        }
        vector<unsigned char> bytes(w*h*3);
        for(int y=0;y<h;y++) for(int x=0;x<w;x++){
            float v=sq((x-w*.5f)/w)+sq((y-h*.5f)/h);
            V g=pyramid[0].read(x*.25f-.375f,y*.25f-.375f);
            V c=(at(x,y)+g*.195f)*(gain*(1-1.27f*v));
            float grain=(rnd(x+w*y+uint32_t(seed)*4012213)-.5f)*3.3f;
            auto channel=[&](float f){ return (unsigned char)std::clamp(255.f*film(f)+grain+.5f,0.f,255.f); };
            unsigned char* p=&bytes[3*(x+w*(h-1-y))];
            p[0]=channel(c.x);p[1]=channel(c.y);p[2]=channel(c.z);
        }
        return bytes;
    }
};
} // namespace umbra
