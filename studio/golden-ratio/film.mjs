import {shotAt,plan} from './plan.mjs';
import {drawExtra} from './extra-worlds.mjs';
import {lettering,phi as drawPhi} from './glyphs.mjs';
import {PHI,GOLDEN_ANGLE as GA,ratioSplit,goldenSpiralPoint,phyllotaxisPoint} from '../../skills/fable-promo/scripts/ratio-geometry.mjs';
export {plan};
const W=1920,H=1080,TAU=Math.PI*2;
const cream='#eee9df',ink='#171917',rust='#bb4e30',blue='#2446a8',sage='#8f9d8c';
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
function bg(c,color){c.fillStyle=color;c.fillRect(0,0,W,H)}
function line(c,pts,color,width=2,close=false){if(!pts.length)return;c.beginPath();for(let i=0;i<pts.length;i++)c[i?'lineTo':'moveTo'](...pts[i]);if(close)c.closePath();c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();}
function shape(c,pts,color){c.beginPath();pts.forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.closePath();c.fillStyle=color;c.fill();}
function circle(c,x,y,r,color){c.beginPath();c.arc(x,y,Math.max(.01,r),0,TAU);c.fillStyle=color;c.fill();}
function text(c,s,x,y,h,col=ink,extra={}){return lettering(c,s,x,y,h,{color:col,...extra})}
function strokeRect(c,x,y,w,h,color,width=2){c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h)}
function spiral({x=1110,y=540,r=400,turns=2.4,rotation=-.65,progress=1,offset=0}={}){
 const arr=[];const n=Math.max(2,Math.ceil(350*progress));for(let i=0;i<=n;i++){const a=-turns*TAU+turns*TAU*(i/n)*progress;const q=goldenSpiralPoint(a,{radius:r,phase:rotation,center:[x,y]});const envelope=Math.sqrt(Math.exp(2*Math.log(PHI)*a/Math.PI));arr.push([q[0]+Math.cos(a+rotation)*offset*envelope,q[1]+Math.sin(a+rotation)*offset*envelope]);}return arr;
}
function nested(x,y,w,h,n=9){const out=[];let dir=0;for(let i=0;i<n;i++){out.push({x,y,w,h,dir,i});const z=Math.min(w,h);if(dir===0){x+=z;w-=z}else if(dir===1){y+=z;h-=z}else if(dir===2){w-=z}else{h-=z}dir=(dir+1)%4;}return out;}
function panel(c,x,y,w,h,mode,t,v=0){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);c.scale(w/W,h/H);world(c,mode,t,v,.5);c.restore();}
function pathsAsTexture(c,points,color,width,phase=0){for(let i=0;i<points.length;i+=2){const p=points[i],q=points[Math.min(points.length-1,i+1)],d=Math.sin(i*.17+phase)*3;line(c,[[p[0]-d,p[1]],[q[0]-d,q[1]]],color,width);}}
function grid(c,color,step=80){c.strokeStyle=color;c.lineWidth=1;for(let x=0;x<=W;x+=step){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke()}for(let y=0;y<=H;y+=step){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}}
function ratioMark(c,color=ink){line(c,[[132,930],[672,930]],color,3);line(c,[[132+540/PHI,910],[132+540/PHI,950]],color,3)}

function title(c,t,p){bg(c,cream);const e=ease(t/1.3);c.save();c.translate(132,165);text(c,'1.618',0,0,330,ink,{width:.61,tracking:.14,weight:.035,progress:Math.max(.55,e)});c.restore();text(c,'GOLDEN RATIO',142,92,26,ink,{tracking:.36,weight:.055});const x=132+1656/PHI;line(c,[[132,714],[1788,714]],'#bbb8af',2);line(c,[[132,714],[mix(132,x,e),714]],rust,12);line(c,[[x,655],[x,773]],rust,3);circle(c,x,714,9,rust);text(c,'1',145,792,32,ink);text(c,'1 / 1.618',x+45,792,32,ink);const travel=ease((t-1.2)/1.6);line(c,[[x,714],[x,714-190*travel]],rust,3);}
function division(c,t,p){bg(c,ink);const x0=180,x1=1740,s=x0+ratioSplit(x1-x0).larger;const unfold=ease(t/1.25);c.fillStyle='#e9e4da';c.fillRect(x0,380,(s-x0),320*unfold);c.fillStyle=rust;c.fillRect(s+10,380,x1-s-10,320*unfold);line(c,[[x0,720],[x1,720]],cream,2);line(c,[[s,330],[s,770]],cream,3);text(c,'A',x0+160,460,115,ink,{weight:.045});text(c,'B',s+140,460,115,cream,{weight:.045});text(c,'A / B = 1.618',180,190,46,cream,{weight:.05});line(c,[[x0,780],[s,780]],rust,5);text(c,'WHOLE / A',x0,870,30,cream,{tracking:.22});text(c,'A / B',s+20,870,30,cream,{tracking:.22});}
function rectangles(c,t,p){bg(c,cream);const cells=nested(270,120,1380,1380/PHI,10),count=Math.min(10,1+Math.floor(p*12));const colors=[blue,cream,rust,'#d8bf7c',ink,sage,cream,blue];for(let i=0;i<count;i++){const a=cells[i];c.fillStyle=colors[i%colors.length];c.fillRect(a.x,a.y,a.w,a.h);if(i>0)strokeRect(c,a.x,a.y,a.w,a.h,cream,2);}text(c,'1 : 1.618',110,975,30,ink,{weight:.045});}
function spiralIntro(c,t,p){bg(c,blue);const progress=.4+.6*ease(t/1.65);const pts=spiral({x:1060,y:535,r:640,rotation:-.6,progress});line(c,pts,'#eae6dc',17);const q=pts.at(-1);circle(c,q[0],q[1],21,'#f6b294');text(c,'GROW',132,210,88,cream,{weight:.035});text(c,'BY RATIO',132,335,46,cream,{weight:.045});const a=spiral({x:1060,y:535,r:640/PHI,rotation:-.6+Math.PI/2,progress});line(c,a,'#7c99df',3);}

function world(c,mode,t,v=0,p=.5){
 if(drawExtra(c,mode,t,v))return;
 const slow=Math.sin(t*.65),rot=-.62+.035*Math.sin(t*.7),r=410+v*5;
 if(mode==='paper'){
  bg(c,'#dfdbd2');c.save();c.translate(960,540);c.rotate(-.12+.025*slow);
  for(let i=0;i<10;i++){const w=1380/Math.pow(PHI,i*.3),h=w/PHI;const dx=150*(1-Math.pow(.72,i)),dy=58*(1-Math.pow(.72,i));c.shadowColor='#00000045';c.shadowBlur=28;c.shadowOffsetY=12;c.fillStyle=i%2?'#f5f1e8':'#e9e4da';c.fillRect(-w/2+dx,-h/2+dy,w,h);c.shadowBlur=0;c.shadowOffsetY=0;line(c,[[-w/2+dx,-h/2+dy],[w/2+dx,-h/2+dy]],'#ffffff',2);}
  c.restore();line(c,spiral({x:1070,y:550,r:310,rotation:rot}),'#8c8a81',2);ratioMark(c,'#77796f');
 } else if(mode==='ink'){
  bg(c,'#e7dfce');const x=1115,y=540;c.save();c.translate(x,y);c.rotate(.08+slow*.025);
  const edge=[];for(let k=0;k<240;k++){const a=k/240*TAU,rr=1+.025*Math.sin(a*7)+.014*Math.sin(a*13+.4);edge.push([Math.cos(a)*490*rr,Math.sin(a)*370*rr])}shape(c,edge,ink);
  drawPhi(c,0,0,665,{color:'#e7dfce',weight:.085});c.restore();if(!v)text(c,'1.618',155,160,80,ink,{width:.48,weight:.06});
 } else if(mode==='orbit'){
  bg(c,'#181e1c');const n=950;const x=1118,y=535;for(let i=0;i<n;i++){const [qx,qy]=phyllotaxisPoint(i,{spacing:13.6,phase:t*.09});const px=x+qx*1.35,py=y+qy*.91;const ridge=(Math.sin(i*.045-t)+1)/2;circle(c,px,py,2.4+3*ridge,i%13===0?'#cf783e':ridge>.55?'#d9ddbd':'#7c9c87');}drawPhi(c,310,530,260,{color:'#c2ceb9',weight:.025});
 } else if(mode==='ribbon'){
  bg(c,'#202020');for(let j=60;j>=0;j--){const shade=j/60;const color=`hsl(${16+shade*47} 65% ${36+shade*42}%)`;line(c,spiral({x:1110,y:545,r:530,rotation:rot,offset:(j-30)*1.9}),color,3.8);}line(c,spiral({x:1110,y:545,r:530,rotation:rot,offset:-59}),'#f5dfa4',2);if(!v)text(c,'FLOW',170,780,53,'#f1e9d9',{weight:.035});
 } else if(mode==='relief'){
  bg(c,'#a94d38');for(let j=40;j>=0;j--){const level=j/40,off=(j-20)*6;const color=`hsl(${15+10*level} ${40-8*level}% ${38+25*(1-level)}%)`;line(c,spiral({x:1120+off*.15,y:520+off*.33,r:430,rotation:rot,offset:off}),color,9);}line(c,spiral({x:1120,y:520,r:430,rotation:rot}),'#edc399',5);drawPhi(c,260,300,170,{color:'#efc8a5',weight:.02});
 } else if(mode==='wire'){
  bg(c,'#18272d');const points=[];for(let j=0;j<37;j++){const depth=(j-18)*12;const pts=spiral({x:1050,y:540+depth*.42,r:450+depth*.25,rotation:rot+depth*.0013});line(c,pts,j%6===0?'#d3e7e2':'#527c82',j%6===0?2.5:1);if(j===0||j===36)points.push(pts);}for(let i=0;i<points[0].length;i+=12)line(c,[points[0][i],points[1][i]],'#81aaa7',1);if(!v)text(c,'SPACE',135,835,48,'#c6ded8',{weight:.03});
 } else if(mode==='type'){
  bg(c,'#d8dacd');const xx=1130,yy=545;for(let i=10;i>=0;i--)drawPhi(c,xx+i*10,yy+i*5,760,{color:i===0?ink:i%2?'#8f9989':'#c1c7b9',weight:.075});c.save();c.beginPath();c.rect(0,0,W/PHI,H);c.clip();drawPhi(c,xx,yy,760,{color:rust,weight:.075});c.restore();if(!v)text(c,'PHI',132,700,135,ink,{width:.55,weight:.035});
 } else if(mode==='halftone'){
  bg(c,'#dfd5bd');const pts=spiral({x:1120,y:550,r:455,rotation:rot});for(let y=105;y<985;y+=16)for(let x=170;x<1770;x+=16){let md=1e9;for(let i=0;i<pts.length;i+=5){const dx=x-pts[i][0],dy=y-pts[i][1];md=Math.min(md,dx*dx+dy*dy)}const rr=1.05+6.1*Math.exp(-md/6800);circle(c,x,y,rr,ink);}if(!v)text(c,'TRACE',135,70,27,ink,{tracking:.4});
 } else if(mode==='tiles'){
  bg(c,'#e6e2d6');const cells=nested(240,100,1440,1440/PHI,10);const cols=['#bd5639','#263e35','#d5b465','#dbd9c7','#263e35','#a4b3a0'];for(let i=0;i<cells.length;i++){const q=cells[i];c.fillStyle=cols[(i+v)%cols.length];c.fillRect(q.x+4,q.y+4,q.w-8,q.h-8);const side=Math.min(q.w,q.h);if(i<5){c.save();c.beginPath();c.rect(q.x+4,q.y+4,side-8,side-8);c.clip();for(let k=-10;k<16;k++)line(c,[[q.x+k*50+30*slow,q.y],[q.x+k*50+side+30*slow,q.y+side]],'#ffffff30',13);c.restore();}}
 } else if(mode==='weave'){
  bg(c,'#dcd7c8');const pts=spiral({x:1115,y:535,r:420,rotation:rot});for(let j=0;j<62;j++){const shift=(j-31)*3;line(c,pts.map(([x,y])=>[x+shift,y+Math.sin((x+y)*.005+j*.12)*5]),j%5===0?'#aa4b32':j%2?'#6c7361':'#eae5d7',1.3);}for(let x=340;x<1650;x+=13){c.save();c.globalAlpha=.2;line(c,[[x,190],[x,890]],'#777969',1);c.restore();}drawPhi(c,282,570,220,{color:'#5e6658',weight:.023});
 } else if(mode==='glass'){
  bg(c,'#c4d0c7');const pattern=()=>{for(let k=0;k<26;k++){const xx=400+k*48;line(c,[[xx,130],[xx,945]],'#31584b',3)}drawPhi(c,1090,535,710,{color:'#294c40',weight:.055});};pattern();
  const shift=36+14*slow,cut=[[1040,100],[1490,100],[1210,980],[760,980]];c.save();c.beginPath();cut.forEach((q,i)=>c[i?'lineTo':'moveTo'](...q));c.closePath();c.clip();bg(c,'#e1ddc6');c.translate(shift,-16);c.transform(1,.025,.035,1,0,0);pattern();c.restore();line(c,[cut[0],cut[3]],'#f6f3da',8);line(c,[cut[1],cut[2]],'#839d8d',4);if(!v)text(c,'REFRACT',135,860,38,'#294c40',{weight:.06});
 } else if(mode==='sculpture'){
  bg(c,'#242725');const ax=1000,ay=435;const iso=(x,y,z)=>[ax+x*.88-y*.65,ay+x*.24+y*.42-z];const rects=nested(-500,-300,1000,1000/PHI,7);for(let i=0;i<rects.length;i++){const a=rects[i],side=Math.min(a.w,a.h),hh=80+i*26+18*slow;const x=a.x,y=a.y,ww=a.w>side+1?side:a.w,dd=a.h>side+1?side:a.h;const q=[iso(x,y,hh),iso(x+ww,y,hh),iso(x+ww,y+dd,hh),iso(x,y+dd,hh)];shape(c,[q[1],iso(x+ww,y,0),iso(x+ww,y+dd,0),q[2]],'#746952');shape(c,[q[2],iso(x+ww,y+dd,0),iso(x,y+dd,0),q[3]],'#a28d6c');shape(c,q,i%3===0?'#e0c18b':i%3===1?'#bcab8c':'#d9d3c1');}if(!v)text(c,'BUILD',137,830,54,'#ddd6c6',{weight:.035});
 } else if(mode==='contours'){
  bg(c,'#cdd4c2');const colors=['#3e6653','#567d60','#6d9271','#86a282','#a0b197','#bdc8b0','#dce0cd'];
  for(let j=0;j<11;j++){const rad=650/Math.pow(PHI,j*.28);const pts=spiral({x:1115,y:535,r:rad,turns:1.5,rotation:rot,offset:0});line(c,pts,colors[j%colors.length],Math.max(8,rad*.075));}if(!v)text(c,'GROW',135,155,52,'#204536',{weight:.06});
 } else if(mode==='aperture'){
  bg(c,'#1e2422');c.save();c.translate(1100,540);for(let i=0;i<19;i++){const ww=1320*Math.pow(1/PHI,i*.36),hh=ww/PHI;c.save();c.rotate(i*.11+.04*slow);c.fillStyle=i%2?'#232b25':'#d9ddc7';c.fillRect(-ww/2,-hh/2,ww,hh);c.restore()}c.restore();drawPhi(c,250,540,180,{color:'#ced4b8',weight:.02});
 } else if(mode==='swiss'){
  bg(c,'#d8c7aa');text(c,'1',90,65,810,ink,{width:.67,weight:.035});text(c,'.618',720,235,355,ink,{width:.5,weight:.035});line(c,[[722,750],[1740,750]],rust,7);line(c,[[722+1018/PHI,690],[722+1018/PHI,810]],rust,3);text(c,'A CONSTANT',725,865,31,ink,{tracking:.37,weight:.04});
 } else if(mode==='folds'){
  bg(c,'#d1cbbd');c.save();c.translate(1110,540);c.rotate(-.18+slow*.02);for(let i=0;i<14;i++){const w=1200*Math.pow(1/PHI,i*.28),h=w/PHI;const ox=-w/2,oy=-h/2;shape(c,[[ox,oy],[ox+w,oy],[ox+w-50,oy+h],[ox+50,oy+h]],i%2?'#ece6d8':'#b1ad9e');shape(c,[[ox,oy],[ox+50,oy+h],[ox+w*.382,oy+h*.5]],i%2?'#d0cabc':'#f0eadc');line(c,[[ox,oy],[ox+w,oy]],'#f8f0e1',2);}c.restore();
 }
}

function tableau(c,t,p){bg(c,ink);const left=W/PHI;panel(c,0,0,left,H,'paper',t);panel(c,left,0,W-left,H/PHI,'orbit',t,1);panel(c,left,H/PHI,(W-left)/PHI,H-H/PHI,'ribbon',t,1);panel(c,left+(W-left)/PHI,H/PHI,(W-left)-(W-left)/PHI,H-H/PHI,'type',t);line(c,[[left,0],[left,H]],ink,9);line(c,[[left,H/PHI],[W,H/PHI]],ink,9);line(c,[[left+(W-left)/PHI,H/PHI],[left+(W-left)/PHI,H]],ink,9);}
function returnScene(c,t,p){bg(c,cream);const e=ease(t/2.8),pts=spiral({x:1110,y:540,r:500,rotation:-.62});const transformed=pts.map(([x,y],i)=>[mix(x,180+i/(pts.length-1)*1560,e),mix(y,540,e)]);line(c,transformed,ink,18-12*e);const split=180+1560/PHI;line(c,[[split,540-76*e],[split,540+76*e]],rust,5*e+.1);if(t>1.8)text(c,'ONE RELATION',180,750,47,ink,{weight:.04,progress:ease((t-1.8)/.5)});}
function end(c,t,p){bg(c,ink);const e=ease(t/.8);text(c,'MOTION',155,235,176,cream,{width:.62,weight:.035,tracking:.2,progress:e});text(c,'SKILLS',155,475,176,cream,{width:.62,weight:.035,tracking:.2,progress:e});const sx=1378,sy=442;const pts=spiral({x:sx,y:sy,r:285,rotation:-.62,progress:.8+.2*ease(t/1.5)});line(c,pts,'#d5ae71',9);drawPhi(c,1550,790,110,{color:'#d5ae71',weight:.04});line(c,[[155,795],[155+970/PHI,795]],'#d5ae71',5);line(c,[[155+970/PHI,795],[1125,795]],'#6e706a',2);c.fillStyle='#aaa99f';c.font='48px DejaVu Sans Mono';c.fillText('LIghtJUNction/motion-skills',155,931);}

export function render(c,seconds,width,height){c.save();c.scale(width/W,height/H);const s=shotAt(seconds);if(s.mode==='title')title(c,s.local,s.progress);else if(s.mode==='division')division(c,s.local,s.progress);else if(s.mode==='rectangles')rectangles(c,s.local,s.progress);else if(s.mode==='spiral')spiralIntro(c,s.local,s.progress);else if(s.mode==='tableau')tableau(c,seconds,s.progress);else if(s.mode==='return')returnScene(c,s.local,s.progress);else if(s.mode==='end')end(c,s.local,s.progress);else {c.save();if(s.variant){const zoom=[1,1.28,1.57,2.04,1.72][s.variant],focusX=[0,1100,950,1200,1060][s.variant],focusY=[0,540,495,570,490][s.variant];c.translate(W/2,H/2);c.scale(zoom,zoom);c.translate(-focusX,-focusY);}world(c,s.mode,seconds,s.variant,s.progress);c.restore();}c.restore();}

// A newly composed 12-second editorial preview; the final link leads to the full film.
export function renderHero(c,t,width,height){const map=[0.9,4.1,7.3,9.8,11.5,12.3,13.1,14.7,16.3,18.7,21.5,24.3,25.7,27.1,28.4,29.4,30.4,31.4,32.7,34.1,35.4,37.7,40.8,45.5];const i=Math.min(map.length-1,Math.floor(t*2));render(c,map[i]+(t*2-i)*.28,width,height);}
