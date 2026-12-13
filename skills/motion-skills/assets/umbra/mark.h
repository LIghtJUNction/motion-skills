#pragma once
#include "optics.h"
namespace umbra {
// Twelve monoline letters. Keep the gap between the words for the live subject.
struct Stroke {
    V a,b;
};
inline vector<Stroke> lettering() {
    vector<Stroke> paths;
    const std::string title="MOTIONSKILLS";
    constexpr float widths[]={.91f,.92f,.84f,.1f,.92f,.83f, .74f,.82f,.1f,.65f,.65f,.74f};
    float left=0;
    for(int k=0;k<6;k++) left-=widths[k]+.37f;
    left-=1.17f;
    for(int k=0;k<12;k++) {
        if(k==6) left=1.54f;
        float w=widths[k];
        auto line=[&](float x,float y,float a,float b) {
            paths.push_back({{left+x*w,y-.5f},{left+a*w,b-.5f}});
        };
        auto arc=[&](float x,float y,float a,float b,float start,float end) {
            for(int i=0;i<24;i++){
                float u=mix(start,end,i/24.f)*pi,v=mix(start,end,(i+1)/24.f)*pi;
                line(x+a*std::cos(u),y+b*std::sin(u),x+a*std::cos(v),y+b*std::sin(v));
            }
        };
        switch(title[k]){
            case 'M': line(0,0,0,1); line(0,1,.5f,.25f); line(.5f,.25f,1,1); line(1,1,1,0); break;
            case 'O': arc(.5f,.5f,.5f,.514f,0,2);break;
            case 'T': line(0,1,1,1);line(.5f,1,.5f,0);break;
            case 'I': line(.5f,0,.5f,1);break;
            case 'N': line(0,0,0,1);line(0,1,1,0);line(1,0,1,1);break;
            case 'K': line(0,0,0,1);line(0,.4f,.98f,1);line(.384f,.635f,1,0);break;
            case 'L': line(0,1,0,0);line(0,0,1,0);break;
            case 'S': arc(.5f,.763f,.446f,.248f,.10f,1.42f);
                      line(.389f,.522f,.62f,.47f);
                      arc(.5f,.235f,.479f,.244f,.42f,-.91f);break;
        }
        left+=w+.37f;
    }
    vector<Stroke> even;
    for(auto s:paths){
        V d=s.b-s.a;
        int steps=max(1,int(96*std::hypot(d.x,d.y)));
        for(int i=0;i<steps;i++)
            even.push_back({mix(s.a,s.b,float(i)/steps),mix(s.a,s.b,float(i+1)/steps)});
    }
    return even;
}
} // namespace umbra
