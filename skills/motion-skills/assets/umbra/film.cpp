// UMBRA · units are screen half-heights, positive y up, positive z toward camera.
#include "wing.h"
#include "sky.h"
#include "mark.h"
#include <omp.h>

namespace umbra {
struct Clock {
    float t, bass, air, attack, travel, span, focus, radius, roll, open;
};
struct Fleck {
    float x,y,z,seed,size;
    int side;
    V color,letter;
};
vector<Fleck> scales(const Wing& w) {
    Random noise{73891};
    vector<Fleck> points;
    const auto title=lettering();
    Random type{48412};
    for(int i=0;i<346000;i++){
        float x=noise()*1.11f,y=noise()*1.5f-.76f;
        auto sample=w.read(x,y,1);
        if(sample.alpha<.44f) continue;
        float b=noise();
        auto line=title[int(type()*title.size())];
        V target=mix(line.a,line.b,type())*.143f;
        target.x+=type.normal()*.0033f;
        target.y+=type.normal()*.0033f;
        points.push_back({x,y,noise.normal(),noise(),b,noise()>.5f?1:-1,sample.rgb,target});
    }
    return points;
}
void dust(Frame& f,const Clock& c,bool near) {
    float t=c.t;
    Random gen{near?731u:11111u};
    float drift=.065f*t+.125f*c.travel;
    float a=1-.96f*fade(11.5f,13.6f,t)+.8f*fade(15.5f,17.f,t);
    for(int i=0;i<(near?128:5200);++i) {
        float d=gen(),phase=tau*gen(),warm=gen();
        float z=d*d*(near?2.4f:.7f)+.12f;
        float x=5.4f*(fract(gen()+drift*z*.21f)-.5f)+.15f*std::cos(t*.87f+phase);
        float y=3*(fract(gen()+drift*z*.17f)-.5f)+.078f*std::sin(1.2f*t+phase);
        float pulse=.33f+.67f*sq(std::cos(t*z*1.5f+phase));
        V p=f.screen({x,y});
        float r=f.unit*(near?(.004f+.046f*d*d):(.0006f+z*.0027f));
        V col=mix(ice,brass,warm)*(a*pulse*(near?.004f+.065f*d:.076f+.28f*d));
        f.dot(p.x,p.y,r,col);
    }
}
void leading(Frame& f,const Wing& wing,const Clock& c) {
    float t=c.t;
    if(t>10.95f&&t<23.65f) return;
    float depart=fade(4.55f,7.5f,t),exit=fade(7.7f,10.75f,t);
    float speed=fade(3.3f,6.7f,t);
    float beat=1.2f*t+std::max(0.f,t-3.6f)*4.5f+std::max(0.f,t-6.5f)*7.5f;
    float flap=.24f+.122f*std::sin(t*2.1f)+(.18f+.59f*speed)*std::sin(beat);
    float tilt=.22f*std::cos(.95f*t)-.22f*depart;
    Moth hero{{},c.span,c.roll,tilt,.24f*std::sin(t*1.1f)+speed*.32f,flap,
        -.35f*std::cos(beat)-.14f,1.06f-.83f*std::sin(t*1.4f),.65f+.2f*c.bass,1,depart*.63f};
    if(t<11){
        V pupil=hero.surface(.778f,.316f,1);
        hero.center=V{.03f,-.018f,0}-pupil*(c.span*c.focus);
        hero.center.x+=depart*(-.66f+.18f*std::cos(t*2.7f))+exit*1.32f;
        hero.center.y+=depart*(.125f+.16f*std::sin(t*3.1f))+.21f*exit;
        hero.power*=1-.94f*depart;
        hero.opacity=1-fade(10.1f,10.92f,t);
        hero.draw(f,wing,pupil.z*c.focus,18+170*c.focus);
    } else {
        float born=fade(24.03f,25.7f,t);
        hero.center={.032f*std::sin(2.4f*t),.006f+.034f*std::sin(t*3)+.05f*fade(27,28,t),0};
        hero.flap=.35f+.76f*std::sin(7.6f*t);
        hero.twist=-.39f*std::cos(7.6f*t);
        hero.roll=.23f*std::cos(3.4f*t);
        hero.pitch=.29f;
        hero.power=1.1f; hero.opacity=born; hero.heat=.25f;
        hero.draw(f,wing,0,6);
    }
}

void swarm(Frame& f,const Wing& texture,const Clock& c,const Sun& sun) {
    float t=c.t;
    if(t<5.44f||t>16.7f) return;
    float enter=fade(5.44f,7.15f,t),gather=fade(8.4f,12.38f,t);
    float total=fade(11.4f,13.99f,t),breakout=fade(15.72f,16.7f,t);
    float time=t+.22f*c.travel;
    Random random{9631};
    for(int i=0;i<4600;i++) {
        float layer=float(i)/4600;
        float z=.96f*layer*layer;
        float phase=random()*tau,a=random(),b=random(),jitter=random.normal();
        float mass=random(),u=random(),v=random(),rhythm=random();
        float length=1/(1-z*.94f);
        float position=fract(a+.12f*time+z*.07f*time);
        float x=(position-.5f)*6.6f;
        float lift=.44f*std::sin(1.34f*x+1.85f*t+2.1f*layer);
        float y=lift+.12f*std::sin(x*2.6f-.9f*time)+jitter*(.12f+.06f*length);
        x-=3.4f*(1-enter);
        float w=fade(.02f,1.f,enter*1.5f-.5f*b)*(1-breakout);
        w*=mix(fade(0,.13f,position)*fade(1,.87f,position),1.f,fade(.97f,1.f,gather));
        float spiral=phase+time*(.51f+v*.26f)+b*3.4f;
        float radial=.94f*b+.35f*std::sqrt(a)+sun.r*.56f+.074f*jitter;
        float arrival=fade(11.08f+b*1.26f,13.64f+.63f*b,t);
        radial=mix(radial,sun.r*(.68f+.27f*u+.141f*jitter),arrival);
        radial+=breakout*(1.48f+.52f*jitter);
        float turn=spiral+3.57f*radial+.14f*std::sin(3*spiral+t);
        float ax=radial*std::cos(turn),ay=radial*std::sin(turn);
        x=mix(x,ax,gather); y=mix(y,ay,gather);
        float k=time*(8.f+6*rhythm)+phase;
        float r=(.0068f+.014f*mass)*length*mix(1.f,.56f,gather);
        float ox=.017f*std::cos(k*.48f)*length,oy=.019f*std::sin(k*.53f)*length;
        x+=ox*(1-.89f*arrival);y+=oy*(1-.89f*arrival);
        float dist=std::sqrt(sq(x-sun.p.x)+sq(y-sun.p.y));
        float backlit=fade(sun.r+.35f,sun.r-.01f,dist);
        float power=(.047f+.26f*sq(v))*(1-.91f*backlit)+.12f*gather;
        float roll=-1.31f+.47f*std::cos(1.34f*x+1.85f*t);
        float follow=turn-spiral+phase+(time-11)*(.51f+v*.26f);
        roll+=gather*(follow-roll-2*tau);
        power+=.34f*bell((b-.5f)*4)*sq(std::cos(k))*(.4f+c.air);
        w*=1-total*fade(sun.r+.15f,sun.r-.05f,dist);
        w*=1-.92f*total;
        float passing=bell((t-8.35f-1.1f*u)*5.f)*fade(.947f,1,layer);
        r*=1+passing*2.8f;
        Moth m{{x,y},r,roll+.51f*std::sin(k*.24f),.8f*std::sin(phase+t*2),
               .37f+.41f*std::sin(k*.91f),.13f+1.05f*std::sin(k),.28f*std::cos(k),u,
               power*(1-.94f*passing),w,.89f};
        m.draw(f,texture);
    }
}

// Follow actual wing samples through the corona. The curl is phase coherent:
// adjacent scales travel along adjacent paths until the last downstroke.
void firewing(Frame& f,const vector<Fleck>& particles,const Clock& c) {
    float t=c.t;
    if(t<12.7f||t>=28) return;
    float ignite=fade(12.7f,15.79f,t),lift=fade(15.79f,17.52f,t);
    float open=fade(16.23f,20.42f,t);
    float time=t+.24f*c.travel;
    float beat=t*2.95f;
    float strong=fade(18.92f,21.19f,t);
    Moth moth{{},c.span,.098f*std::sin(time*1.32f),.23f*std::sin(time*1.78f),-.19f,
        .25f+.69f*strong*std::sin(beat)+.61f*(1-open)-.21f*c.open,
        -.48f*std::cos(beat)*strong-.21f,.7f,1,1,0};
    float body=fade(18.95f,20.06f,t)*fade(23.54f,22.25f,t);
    if(body>.002f) {
        for(int i=0;i<5500;i++) {
            const auto& a=particles[i];
            float v=a.seed,u=a.size;
            V b=i<4300?moth.axis(.016f*a.z,-.372f+.526f*v,.022f*std::sin(31*u)):
                moth.axis(a.side*(.012f+.112f*v+.132f*v*v),.13f+.385f*v-.092f*v*v*v,.07f*v);
            V pos=f.screen(b*(c.span*2.75f/(2.75f-b.z*c.span)));
            f.dot(pos.x,pos.y,(.4f+u)*f.unit/480,mix(brass,ice,u)*(.58f*body));
        }
    }
    float unit=f.unit;
    float size=unit/480.f;
    for(const auto& p:particles) {
        float u=p.x,v=p.y,q=p.seed,g=p.z,sg=p.side;
        if(q>ignite*.095f+lift && t<17.52f) continue;
        float delay=.62f*u+.45f*q;
        float join=fade(15.87f+delay,19.41f+delay,t);
        float explode=fade(21.98f+1.1f*(1-u)+q*.41f,25.25f+q*1.5f,t);
        float spread=1-join;
        V wing=moth.surface(u,v,p.side);
        float angle=sg*1.57f+v*3.85f+u*1.36f+.14f*g+2.4f*spread+time*.67f;
        float braid=.18f*std::sin(v*14+time*2.6f)+.12f*std::cos(28*u+time*1.2f);
        float d=c.radius+sq(lift)*(1.04f*u+.073f*g+.26f*v+braid)+.022f*g;
        float twist=angle+3.8f*d-.77f*std::sin(3*v+time)+q*.44f;
        V curl={std::cos(twist)*d,std::sin(twist)*d,.48f*std::sin(angle*3.5f)};
        float sweep=6*u+5.9f*v+time*2.7f;
        V path=mix(curl,wing*c.span,join);
        float turbulence=spread*lift*.065f+.012f+explode*.28f;
        path.x+=turbulence*(.57f*std::sin(sweep*2+g*.25f)+.4f*g);
        path.y+=turbulence*(std::cos(sweep+v*5)+.24f*g);
        path.z+=g*(.009f+.041f*spread);
        path.x+=explode*(sg*(2*u+2*q+.48f*g)+std::sin(twist)*1.46f);
        path.y+=explode*(v*3.3f+.68f*g+.23f*std::cos(sweep));
        path.z+=explode*(g*.95f+.78f);
        float projection=2.75f/std::max(1.06f,2.75f-path.z);
        float lock=(q<.18f)?fade(23.88f+.45f*p.size,25.82f+.46f*u,t):0;
        V screen=f.screen(mix(path*projection,p.letter,lock));
        if(screen.x<-8||screen.x>=f.w+8||screen.y<-8||screen.y>=f.h+8) continue;
        float intensity=.22f+.64f*sq(std::sin(time*4.19f+q*15.4f+v*11))+c.attack*.25f;
        V col=p.color;
        float luminance=.46f*col.x+.39f*col.y+.15f*col.z;
        V pigment=mix(ember,brass,sat(luminance*1.8f+q*.32f));
        pigment=mix(pigment,V{1.43f,1.64f,1.47f},sat((luminance-.8f)*.84f));
        V fire=pigment*(.082f+1.53f*luminance);
        float cool=fade(19.9f,21.96f,t)*fade(24.05f,22.76f,t);
        fire=mix(fire,col*1.38f,cool);
        float sparkle=.24f+sq(p.size)*1.15f;
        V energy=fire*(intensity*sparkle*ignite*fade(26.8f,24.15f,t));
        energy=mix(energy,V{1.85f,1.71f,1.39f}*(.047f+.089f*p.size),lock);
        float r=(.68f+1.49f*sq(p.size))*size*projection;
        float blur=std::abs(path.z)*1.6f*(1-lock);
        r=mix(r,size*1.77f,lock);
        f.dot(screen.x,screen.y,r*(1+blur),energy*(1.45f/sq(1+blur)));
        if(p.size>.985f&&luminance>.29f&&lock<.99f)
            f.dot(screen.x,screen.y,(5+blur)*size,energy*(.58f/(1+blur)));
    }
}

Frame render(const Clock& c,int w,int h,const Wing& wing,
                              const Weather& weather,const vector<Fleck>& points) {
    Frame f(w,h);
    Sun sun(c.t,c.radius,c.attack);
    sun.paint(f,weather);
    dust(f,c,false);
    swarm(f,wing,c,sun);
    firewing(f,points,c);
    leading(f,wing,c);
    dust(f,c,true);
    return f;
}
} // namespace umbra

int main(int argc,char** argv) {
    using namespace umbra;
    if(argc!=6) { std::cerr<<"film WIDTH HEIGHT WING CLOCK SAMPLES\n"; return 2; }
    int w=std::atoi(argv[1]),h=std::atoi(argv[2]);
    if(w<512||h<256||w>4096||h>2048||w!=h*2) return 2;
    int samples=std::atoi(argv[5]);
    if(samples!=1&&samples!=2) return 2;
    Wing wing(argv[3]);
    Weather weather;
    const auto points=scales(wing);
    std::ifstream input(argv[4]);
    vector<Clock> frames; Clock row;
    while(input>>row.t>>row.bass>>row.air>>row.attack>>row.travel>>row.span>>row.focus>>row.radius>>row.roll>>row.open)
        frames.push_back(row);
    if(!input.eof()||frames.empty()||frames.size()%samples) return 3;
    std::cerr<<points.size()<<" scales, "<<frames.size()/samples<<" frames\n";
    #pragma omp parallel for ordered schedule(dynamic,1)
    for(int i=0;i<int(frames.size())/samples;i++){
        const Clock& c=frames[i*samples];
        auto film=render(c,w,h,wing,weather,points);
        if(samples==2){
            auto other=render(frames[i*samples+1],w,h,wing,weather,points);
            for(size_t j=0;j<film.data.size();j++) film.data[j]=mix(film.data[j],other.data[j],.5f);
        }
        auto bytes=film.finish((.97f+.061f*c.bass)*fade(28,27.15f,c.t),i);
        #pragma omp ordered
        {
            if(std::fwrite(bytes.data(),1,bytes.size(),stdout)!=bytes.size()) std::exit(4);
            if(i%48==0) std::cerr<<i<<" / "<<frames.size()/samples<<"\n";
        }
    }
    return std::fflush(stdout)!=0;
}
