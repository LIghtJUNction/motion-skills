import {readFileSync} from 'node:fs';
import {drawBunny, drawFox} from './characters.mjs';

export const plan=JSON.parse(readFileSync(new URL('./timeline.json',import.meta.url),'utf8'));
const P=plan.palette, W=900,H=1200,TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const lerp=(a,b,t)=>a+(b-a)*t;
const pop=x=>x<=0?0:x>=1?1:1-Math.exp(-7*x)*Math.cos(11*x);
const bump=(t,a,d=.35)=>t<a||t>a+d?0:Math.sin((t-a)/d*Math.PI);
function path(c,fill,stroke,width,f){c.beginPath();f(c);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()}}
function ellipse(c,x,y,rx,ry,fill,stroke=null,lw=3){path(c,fill,stroke,lw,()=>c.ellipse(x,y,rx,ry,0,0,TAU))}
function rr(c,x,y,w,h,r,fill,stroke=null,lw=3){path(c,fill,stroke,lw,()=>c.roundRect(x,y,w,h,r))}
function font(c,size,weight=800){weight=Math.round(weight/100)*100;c.font=`${weight} ${size}px "Noto Sans CJK SC",sans-serif`;c.textAlign='center';c.textBaseline='middle'}
function text(c,s,x,y,size,fill=P.ink,weight=800){font(c,size,weight);c.fillStyle=fill;c.fillText(s,x,y)}
function inkText(c,s,x,y,size,fill='#fff4cc',rot=0,outline=6){c.save();c.translate(x,y);c.rotate(rot);font(c,size,900);c.lineJoin='round';c.strokeStyle=P.ink;c.lineWidth=outline;c.strokeText(s,0,0);c.fillStyle=fill;c.fillText(s,0,0);c.restore()}
function star(c,x,y,r,fill,rot=0){c.save();c.translate(x,y);c.rotate(rot);path(c,fill,null,0,()=>{for(let i=0;i<8;i++){let a=i*Math.PI/4-Math.PI/2,rr=i%2?r*.32:r;let xx=Math.cos(a)*rr,yy=Math.sin(a)*rr;i?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.closePath()});c.restore()}
function sparkle(c,x,y,t,offset=0){const a=.65+.35*Math.sin(t*2+offset);c.save();c.globalAlpha=a;star(c,x,y,14+2*Math.sin(t*3+offset),P.orange,.15);c.restore()}
function background(c,t,mode='normal'){
  c.fillStyle=mode==='meme'?'#efdff3':P.paper;c.fillRect(0,0,W,H);
  c.save();c.globalAlpha=.60;
  ellipse(c,-80,180,300,280,mode==='meme'?'#f7c9d6':'#f7e3dd');
  ellipse(c,980,690,230,360,mode==='meme'?'#ddd5f1':'#e7eee2');
  c.restore();
  // A paper-like stage, with a single grounded horizon.
  path(c,'#efe6d9',null,0,()=>{c.moveTo(0,1034);c.bezierCurveTo(200,1003,650,1008,900,1038);c.lineTo(900,1200);c.lineTo(0,1200);c.closePath()});
  if(mode!=='meme'){
    c.save();c.globalAlpha=.26;path(c,null,'#cfb9ad',2,()=>{c.moveTo(28,1035);c.bezierCurveTo(250,1007,650,1010,876,1038)});c.restore();
  }
}
function mouth(id,t){const line=plan.lines.find(l=>l.id===id);if(!line||t<line.start||t>line.end)return 0;const f=(t-line.start)*line.mouth_envelope.fps, i=Math.floor(f),v=line.mouth_envelope.values;return lerp(v[i]||0,v[i+1]||0,f-i)*.86}
function speakerMouth(s,t){const line=plan.lines.find(l=>l.speaker===s&&t>=l.start&&t<=l.end);return line?mouth(line.id,t):0}
function pA(t,extra={}){return {t,mouth:speakerMouth('A',t),mood:'talk',gaze:.35,seed:1,...extra}}
function pB(t,extra={}){return {t,mouth:speakerMouth('B',t),mood:'talk',gaze:-.35,seed:3,...extra}}
function actor(c,fn,x,y,s,p,squash=0){c.save();c.translate(x,y);c.scale(1+squash,1-squash);fn(c,0,0,s,p);c.restore()}
function petal(c,x,y,r,rot,fill){c.save();c.translate(x,y);c.rotate(rot);ellipse(c,0,0,r,r*.48,fill);c.restore()}
function confetti(c,t,start,originX=450,originY=500,amount=30){const a=t-start;if(a<0)return;for(let i=0;i<amount;i++){let an=(i*.63)%TAU,vel=140+(i*39)%200;let x=originX+Math.cos(an)*vel*a,y=originY+Math.sin(an)*vel*a+100*a*a; if(y>1200)continue;c.save();c.globalAlpha=clamp(1-a/4);petal(c,x,y,5+(i%5),a*(i%2?2:-2),[P.purple,P.mint,P.orange,P.pink][i%4]);c.restore()}}
function title(c,t){
 const a=pop((t-.04)/.50);c.save();c.translate(450,185);c.scale(a,a);inkText(c,'中文？',-90,-23,91,'#fff9e9',-.07,7);c.restore();
 const b=pop((t-1.86)/.35);if(b>0){c.save();c.translate(570,304);c.rotate(.08);c.scale(b,b);inkText(c,'拿捏！',0,0,104,'#d4c4ec',0,7);c.restore()}
 sparkle(c,198,327,t);sparkle(c,735,159,t,2);
}
function number(c,label,x,y,s=1,rot=0,col='#d9c8ee'){
 c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);ellipse(c,0,20,75,18,'#b79c8b14');rr(c,-80,-87,160,166,35,'#fffcf2',P.ink,4);rr(c,-68,-75,136,141,26,col);inkText(c,label,0,-1,label.length>2?62:82,'#fffaf2',-.035,4);c.restore();
}
function lion(c,x,y,s=1,r=0){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);for(let i=0;i<10;i++){let a=i/10*TAU;ellipse(c,Math.cos(a)*38,Math.sin(a)*38,20,22,'#d6a172',P.ink,3)}ellipse(c,0,0,43,41,'#ffda8f',P.ink,4);ellipse(c,-16,-8,4,6,P.ink);ellipse(c,16,-8,4,6,P.ink);ellipse(c,-23,8,10,5,'#efab98');ellipse(c,23,8,10,5,'#efab98');path(c,P.ink,null,0,()=>{c.moveTo(-6,3);c.lineTo(6,3);c.lineTo(0,9);c.closePath()});path(c,null,P.ink,3,()=>{c.moveTo(0,9);c.lineTo(0,17);c.moveTo(-12,18);c.quadraticCurveTo(0,25,12,18)});c.restore()}
function fruit(c,x,y,s=1,r=0){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);ellipse(c,0,4,43,38,'#f0a163',P.ink,4);path(c,'#92bb8c',P.ink,3,()=>{c.moveTo(0,-29);c.quadraticCurveTo(-27,-47,-28,-25);c.lineTo(-5,-20);c.quadraticCurveTo(9,-3,18,-14);c.lineTo(12,-29);c.quadraticCurveTo(35,-38,23,-43);c.closePath()});ellipse(c,-16,-3,6,13,'#ffd3a1');c.restore()}
function badge(c,label,x,y,time,start,col='#f1b4aa',size=58){let a=pop((time-start)/.35);if(a<=0)return;c.save();c.translate(x,y);c.rotate(-.08);c.scale(a,a);font(c,size,900);const w=c.measureText(label).width+65;rr(c,-w/2,-size*.82,w,size*1.65,20,'#fffaf0',P.ink,4);rr(c,-w/2+9,-size*.82+9,w-18,size*1.65-18,13,col);text(c,label,0,0,size);c.restore()}
function cloud(c,x,y,s=1,alpha=1){c.save();c.globalAlpha=alpha;c.translate(x,y);c.scale(s,s);path(c,'#fffcf5',P.ink,4,()=>{c.moveTo(-106,32);c.bezierCurveTo(-161,18,-138,-50,-96,-47);c.bezierCurveTo(-88,-99,-20,-99,-3,-61);c.bezierCurveTo(39,-108,101,-77,97,-44);c.bezierCurveTo(153,-48,157,29,105,36);c.closePath()});c.restore()}
function speechMarker(c,x,y,dir=1){path(c,null,P.ink,5,()=>{c.moveTo(x,y);c.lineTo(x+dir*13,y-17);c.moveTo(x+dir*17,y+8);c.lineTo(x+dir*38,y+4)})}
function reactionLines(c,x,y,t){for(let i=0;i<3;i++){const a=-.8+i*.35;path(c,null,'#a693bc',4,()=>{c.moveTo(x+Math.cos(a)*28,y+Math.sin(a)*28);c.lineTo(x+Math.cos(a)*(48+3*Math.sin(t*8+i)),y+Math.sin(a)*(48+3*Math.sin(t*8+i)))})}}
function knot(c,x,y,t){const a=pop((t-21.65)/.35);if(a<=0)return;c.save();c.translate(x,y);c.scale(a,a);c.rotate(Math.sin(t*9)*.07);path(c,null,P.ink,14,()=>{c.moveTo(-4,0);c.bezierCurveTo(-75,-72,-94,49,-25,35);c.bezierCurveTo(39,17,10,-54,55,-32);c.bezierCurveTo(110,-3,36,65,4,18);c.bezierCurveTo(-30,-34,28,-41,33,18);c.bezierCurveTo(41,64,-2,67,-20,92)});path(c,null,'#ee9fad',8,()=>{c.moveTo(-4,0);c.bezierCurveTo(-75,-72,-94,49,-25,35);c.bezierCurveTo(39,17,10,-54,55,-32);c.bezierCurveTo(110,-3,36,65,4,18);c.bezierCurveTo(-30,-34,28,-41,33,18);c.bezierCurveTo(41,64,-2,67,-20,92)});c.restore()}
function captions(c,t){
 const sub=plan.captions.find(s=>t>=s.start&&t<s.end);if(!sub)return;
 const size=sub.text.length>14?35:40;
 font(c,size,750);const width=Math.min(826,c.measureText(sub.text).width+70);
 c.save();const a=ease((t-sub.start)/.08);c.globalAlpha=a;
 rr(c,450-width/2,1090,width,81,27,'#fffaf3',null,0);
 ellipse(c,450-width/2+22,1130,5,5,sub.speaker==='A'?P.purple:P.orange);
 text(c,sub.text,458,1129,size,P.ink,750);c.restore();
}
function opening(c,t){
 title(c,t);
 const thumb=t>1.7?'point':'idle';
 actor(c,drawBunny,420,1250,2.05,pA(t,{mood:t<1.7?'confident':'smug',gaze:.30,arm:thumb,headTilt:-.025,tilt:-.013,bounce:4*bump(t,1.86,.5)}),.025*bump(t,1.86,.4));
 if(t>2.4){const a=ease((t-2.4)/.35);c.save();c.globalAlpha=a;text(c,'♪',743,527+Math.sin(t*5)*8,58,P.orange,800);c.restore()}
}
function invite(c,t){
 cloud(c,440,245,1.30);text(c,'好呀。',440,225,76);
 sparkle(c,201,340,t);sparkle(c,714,352,t,2);
 actor(c,drawFox,447,1250,2.34,pB(t,{mood:'happy',arm:t>4.2?'point':'idle',gaze:-.25,headTilt:.06}),0);
}
function easy(c,t){
 text(c,'先来个简单的',450,176,44,'#846e79',600);
 const s1=pop((t-5.65)/.35),s2=pop((t-6.704)/.35);
 if(s1>0)number(c,'4',285,352,s1,-.07,'#d9c8ee');
 if(s2>0)number(c,'10',610,352,s2,.07,'#cce3d7');
 if(t>6.9)text(c,'✓',285,476,43,'#88b39b',800);
 actor(c,drawBunny,257,1010,1.23,pA(t,{mood:'confident',arm:'idle',gaze:.9,headTilt:.04}),0);
 actor(c,drawFox,650,1010,1.23,pB(t,{mood:'talk',arm:'point',gaze:-.8,headTilt:-.025}),0);
}
function repeat(c,t){
 const q=ease((t-10.05)/.18);
 number(c,'4',260-30*q,284,1-q*.4,-.1,'#d9c8ee');number(c,'10',625+35*q,284,1-q*.4,.08,'#cce3d7');
 if(q>0){c.save();c.globalAlpha=q;inkText(c,'就这？',450,139,87,'#ffdfb7',-.07,5);c.restore()}
 actor(c,drawBunny,353,1140,1.65,pA(t,{mood:t>10.04?'smug':'confident',gaze:.8,arm:t>10.04?'point':'idle',headTilt:t>10.04?-.06:0,bounce:8*bump(t,10.12,.5)}),.03*bump(t,10.1,.45));
 actor(c,drawFox,800,1040,1.03,pB(t,{mood:'deadpan',gaze:-1,headTilt:.04}),0);
}
function challenge(c,t){
 const dt=t-11.45;
 if(dt<2.55){
   text(c,'那就……',450,142,42,'#947a84',650);
   let a=pop(dt/.3),b=pop((dt-1.20)/.3);if(a>0)number(c,'14',290,350,a,-.10,'#d9c8ee');if(b>0)number(c,'40',610,350,b,.1,'#f3d2a7');
 }else{
   const swirl=dt-2.55;
   for(let i=0;i<6;i++){
    const a=swirl*(.9+i*.035)+i*TAU/6,x=450+Math.cos(a)*263,y=340+Math.sin(a)*125;
    number(c,i%2?'40':'14',x,y,.40+Math.sin(a)*.05,a*.16,i%2?'#f0cfaa':'#d5c5e8');
   }
   if(t>=14.77){const a=pop((t-14.77)/.3);lion(c,345,334,a*1.37,Math.sin(t*3)*.09)}
   if(t>=16.58){const a=pop((t-16.58)/.3);fruit(c,574,331,a*1.30,-.10)}
   if(t>=16.1){for(let i=0;i<3;i++)text(c,'?',220+i*215,522+Math.sin(t*4+i)*10,39,'#a78fbd',800)}
 }
 const stunned=ease((t-14.3)/.5);
 actor(c,drawBunny,250-8*stunned,1020,1.30,pA(t,{mood:t<14.3?'confident':t<16.2?'confused':'shocked',gaze:.75-stunned*.6,arm:t>16.2?'panic':'idle',headTilt:-.05*stunned,tilt:-.02*stunned}),.02*stunned*Math.sin(t*11));
 actor(c,drawFox,650,1020,1.28,pB(t,{mood:'talk',gaze:-.8,arm:'point',headTilt:.025,bounce:2.2*Math.sin(t*3)}),0);
}
function puzzled(c,t){
 const dt=t-17.5;
 if(dt<.5){for(let i=0;i<8;i++){let a=i/8*TAU;path(c,null,'#d5bdd8',4,()=>{c.moveTo(450+Math.cos(a)*400,690+Math.sin(a)*400);c.lineTo(450+Math.cos(a)*530,690+Math.sin(a)*530)})}}
 for(let i=0;i<4;i++){let a=t*.75+i*TAU/4;const x=450+Math.cos(a)*225,y=310+Math.sin(a)*85; if(i===0)lion(c,x,y,.72,-a*.2);else if(i===2)fruit(c,x,y,.82,a*.2);else number(c,i===1?'14':'40',x,y,.48,Math.sin(t+i)*.1,'#e5d7f0')}
 inkText(c,'？',450,397,86,'#fff3d7',Math.sin(t*4)*.1,5);
 actor(c,drawBunny,450,1280,2.13,pA(t,{mood:'confused',gaze:Math.sin(t*2.5)*.7,headTilt:Math.sin(t*2)*.045,arm:'idle'}),0);
 if(t>20.45){reactionLines(c,735,635,t)}
}
function tongueKnot(c,t){
 text(c,t<23.12?'等、等一下！':'……',450,242,t<23.12?65:83,P.ink,900);
 actor(c,drawFox,755,1035,1.03,pB(t,{mood:'deadpan',gaze:-1,headTilt:-.03}),0);
 actor(c,drawBunny,337,1080,1.62,pA(t,{mood:t<23.12?'shocked':'deadpan',gaze:.4,arm:t<23.12?'panic':'idle',headTilt:-.035,tilt:Math.sin(t*13)*.008*(t<23.12?1:0)}),.025*bump(t,21.35,.7));
 if(t<23.65)knot(c,331,1080-201*1.62,t);
 else{let a=1-ease((t-23.65)/.3);c.save();c.globalAlpha=a;knot(c,331,1080-201*1.62,t);c.restore()}
 if(t>23.12){text(c,'·',340,465,48,'#ae99b7');text(c,'·',450,465,48,'#ae99b7');text(c,'·',560,465,48,'#ae99b7')}
}
function suggestion(c,t){
 const a=pop((t-24.7)/.4);if(a>0){c.save();c.translate(450,327);c.rotate(-.06);c.scale(a,a);rr(c,-168,-138,336,250,24,'#fffaf5',P.ink,4);text(c,'表情包',0,-64,41);ellipse(c,0,24,48,42,'#e5d7f1',P.ink,3);ellipse(c,-17,17,4,7,P.ink);ellipse(c,17,17,4,7,P.ink);ellipse(c,0,41,7,10,P.ink);c.restore()}
 actor(c,drawBunny,250,1010,1.25,pA(t,{mood:t>25.6?'happy':'confused',gaze:1,headTilt:t>25.6?.05:-.035,arm:'idle'}),0);
 actor(c,drawFox,650,1010,1.25,pB(t,{mood:'talk',arm:'point',gaze:-.75,headTilt:-.045}),0);
}
function ready(c,t){
 let j=bump(t,26.42,.65)*44;
 actor(c,drawFox,790,1030,1.02,pB(t,{mood:'happy',gaze:-1}),0);
 let q=bump(t,27.43,.40);
 actor(c,drawBunny,400,1130,1.74,pA(t,{mood:t<27.4?'happy':'confident',arm:t<27.4?'wave':'hug',gaze:.2,bounce:j,headTilt:-.04}),.13*q);
 badge(c,'这个我会！',450,289,t,26.30,'#d7c7eb',62);
 if(t>26.5){sparkle(c,177,399,t);sparkle(c,730,455,t,2)}
}
function meme(c,t){
 const dt=t-27.85;
 background(c,t,'meme');
 // The performance becomes a sticker, rather than a screenshot of the same pose.
 c.save();c.translate(450,650);for(let i=0;i<12;i++){let a=i*TAU/12+.07;path(c,'#f9edc4',null,0,()=>{c.moveTo(Math.cos(a)*210,Math.sin(a)*210);c.lineTo(Math.cos(a-.08)*950,Math.sin(a-.08)*950);c.lineTo(Math.cos(a+.08)*950,Math.sin(a+.08)*950);c.closePath()})}c.restore();
 const sc=pop(dt/.25);c.save();c.translate(450,230);c.rotate(-.075);c.scale(sc,sc);inkText(c,'啊 ？',0,0,192,'#fff8df',0,10);c.restore();
 const z=2.13+.13*bump(t,27.85,.4);
 actor(c,drawBunny,450,1325,z,pA(t,{mood:dt<1.6?'shocked':'happy',gaze:0,arm:dt<1.6?'panic':'wave',headTilt:0,bounce:5*Math.sin(dt*8)*Math.exp(-dt*2)}),-.09*bump(t,27.85,.35));
 if(t>29.05){const a=ease((t-29.05)/.3);c.save();c.globalAlpha=a;drawFox(c,757,1075,1.02,pB(t,{mood:'happy',arm:'wave',gaze:-.8,headTilt:-.06}));c.restore()}
 if(t>=29.25){badge(c,'可爱满分',450,418,t,29.25,'#b8d7c0',65);confetti(c,t,29.25,450,400,38)}
 if(t>30.55){c.save();c.globalAlpha=ease((t-30.55)/.4);rr(c,202,1090,496,81,27,'#fffaf3');text(c,'今天也靠可爱过关了。',450,1129,33,'#795e6c',650);c.restore()}
}
export function render(c,t,width,height){
 c.save();c.scale(width/W,height/H);c.lineCap='round';c.lineJoin='round';
 background(c,t);
 if(t<3.05)opening(c,t);
 else if(t<5.50)invite(c,t);
 else if(t<7.88)easy(c,t);
 else if(t<11.20)repeat(c,t);
 else if(t<17.50)challenge(c,t);
 else if(t<21.15)puzzled(c,t);
 else if(t<24.0)tongueKnot(c,t);
 else if(t<26.18)suggestion(c,t);
 else if(t<27.85)ready(c,t);
 else meme(c,t);
 if(t<30.6)captions(c,t);
 c.restore();
}
