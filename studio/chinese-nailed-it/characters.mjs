// Original deterministic cartoon rigs. Anchor: centre of the feet, in design pixels.
// Bunny: 230 x 430. Fox: body 230 x 345; tail can extend to x=185.
// blink: 0=open, 1=closed; tilt/headTilt: radians; bounce: upward design pixels.
// mouth: stylised opening 0..1, not phoneme-accurate lip synchronisation.

const C={ink:'#58404a',cream:'#fffaf0',shade:'#efe2d9',pink:'#efaaa9',blush:'#f4b3ad',purple:'#b8a5dd',purpleDark:'#9b84c5',orange:'#f3aa63',orangeShade:'#e58b50',mint:'#a6d2bd',mintDark:'#76ad98',mouth:'#763c51',tongue:'#ed929d'};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function style(c,fill,width=5){c.fillStyle=fill;c.strokeStyle=C.ink;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';}
function shape(c,fill,fn,width=5){style(c,fill,width);c.beginPath();fn();c.closePath();c.fill();if(width)c.stroke();}
function ellipse(c,x,y,rx,ry,fill,width=0){style(c,fill,width);c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();if(width)c.stroke();}
function line(c,fn,color=C.ink,width=5){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();fn();c.stroke();}
function shadow(c){c.save();c.fillStyle='#78565c12';c.shadowColor='#78565c20';c.shadowBlur=10;ellipse(c,0,-2,86,12,'#78565c15');c.restore();}
function transform(c,x,y,s,p){c.save();c.translate(x,y);c.scale(s,s);shadow(c);c.translate(0,-(p.bounce||0));c.rotate(p.tilt||0);}
function blinkValue(t,p){if(p.blink!==undefined)return clamp(p.blink);const ph=(t+(p.seed||0)*.73)%4.6;return ph>4.34?Math.sin((ph-4.34)/.26*Math.PI):0;}
function foot(c,x,fur){shape(c,fur,()=>{c.moveTo(x-27,-23);c.bezierCurveTo(x-44,-12,x-40,-1,x-17,0);c.lineTo(x+26,0);c.bezierCurveTo(x+43,-3,x+35,-22,x+22,-28);});line(c,()=>{c.moveTo(x-10,-7);c.lineTo(x-10,-2)},'#d8c8c0',2.4);}

function arm(c,side,p,fur,species){
  const t=p.t||0, mode=p.arm||'idle', sx=side*63, sy=-146;
  let ex=side*91,ey=-113,hx=side*91,hy=-76;
  const active=side===(p.pointDir??(species==='fox'?-1:1));
  if(mode==='point'&&active){ex=side*102;ey=-161;hx=side*143;hy=-173+Math.sin(t*3)*2;}
  if(mode==='wave'&&active){ex=side*105;ey=-181;hx=side*(112+Math.sin(t*7)*7);hy=-221+Math.cos(t*7)*3;}
  if(mode==='panic'){ex=side*(104+Math.sin(t*15+side)*4);ey=-160;hx=side*(121+Math.sin(t*15)*8);hy=-215+Math.cos(t*15+side)*10;}
  if(mode==='hug'){ex=side*91;ey=-100;hx=side*25;hy=-90;}
  if(mode==='idle'){hy+=Math.sin(t*2.4+side)*2;}
  line(c,()=>{c.moveTo(sx,sy);c.quadraticCurveTo(ex,ey,hx,hy)},C.ink,35);
  line(c,()=>{c.moveTo(sx,sy);c.quadraticCurveTo(ex,ey,hx,hy)},fur,26);
  ellipse(c,hx,hy,18,17,fur,4.5);
  line(c,()=>{c.moveTo(hx+side*5,hy-5);c.quadraticCurveTo(hx-side*2,hy-2,hx+side*2,hy+5)},species==='fox'?'#d98753':'#d7c8c0',2.4);
}

function face(c,p,species){
  const t=p.t||0,mood=p.mood||'talk',blink=blinkValue(t,p),gaze=clamp(p.gaze??0,-1,1);
  const cy=-241,eyes=[-41,41],m=clamp(p.mouth||0);
  // Warm blush is deliberately flat, so the facial design survives small screens.
  ellipse(c,-69,-223,22,11,C.blush);ellipse(c,69,-223,22,11,C.blush);
  line(c,()=>{c.moveTo(-76,-225);c.lineTo(-70,-220);c.moveTo(-64,-225);c.lineTo(-58,-220);c.moveTo(62,-225);c.lineTo(68,-220);c.moveTo(74,-225);c.lineTo(80,-220)},'#df9296',2);
  eyes.forEach((x,i)=>{
    const side=i?1:-1;
    if(mood==='happy'&&blink<.45){
      line(c,()=>{c.moveTo(x-13,cy+1);c.quadraticCurveTo(x,cy-15,x+13,cy+1)},C.ink,6);
    }else if(mood==='deadpan'||(mood==='smug'&&i===0)){
      line(c,()=>{c.moveTo(x-14,cy-4);c.quadraticCurveTo(x,cy+2,x+14,cy-4)},C.ink,6);
      if(mood==='deadpan')line(c,()=>{c.moveTo(x-12,cy+2);c.lineTo(x+12,cy+2)},'#937879',2);
    }else if(blink>.82){line(c,()=>{c.moveTo(x-14,cy);c.quadraticCurveTo(x,cy+5,x+14,cy)},C.ink,5.5);
    }else{
      const shock=mood==='shocked',confused=mood==='confused';
      const rx=shock?17:11.6, ry=(shock?24:18)*(1-blink*.95)*(confused&&i===0?.75:1);
      if(shock){ellipse(c,x,cy,21,27,'#fffef7',3.3);ellipse(c,x+gaze*3,cy+2,8,13,C.ink);}
      else{ellipse(c,x+gaze*4,cy,rx,Math.max(2,ry),C.ink);if(blink<.5){ellipse(c,x+gaze*4-3,cy-6,3.2,4.2,'#fffdf7');ellipse(c,x+gaze*4+3,cy+8,1.5,2,'#b58a88');}}
    }
    let brow=-274,rot=0;
    if(mood==='confident'||mood==='smug'){brow+=i?4:-3;rot=side*.16;}
    if(mood==='shocked')brow-=13;
    if(mood==='confused'){brow+=i?-9:5;rot=i?.22:-.18;}
    c.save();c.translate(x,brow);c.rotate(rot);line(c,()=>{c.moveTo(-12,1);c.quadraticCurveTo(0,-4,12,0)},C.ink,4);c.restore();
  });
  // A tiny triangular nose gives both characters a persistent, readable identity.
  shape(c,species==='fox'?'#63424a':'#d98d98',()=>{c.moveTo(-6,-221);c.quadraticCurveTo(0,-225,6,-221);c.quadraticCurveTo(5,-215,0,-214);c.quadraticCurveTo(-5,-215,-6,-221)},2);
  const mouthY=-201;
  if(m>.10){
    const oh=mood==='shocked'||mood==='confused';
    const w=oh?11+m*10:14+m*11,h=7+m*19;
    shape(c,C.mouth,()=>{c.moveTo(-w,mouthY-5);c.quadraticCurveTo(0,mouthY+(oh?-13:-1),w,mouthY-5);c.bezierCurveTo(w+1,mouthY+h,5,mouthY+h+6,0,mouthY+h+6);c.bezierCurveTo(-7,mouthY+h+5,-w-1,mouthY+h,-w,mouthY-5)},3.8);
    c.save();c.beginPath();c.ellipse(0,mouthY+h-2,w*.64,h*.35,0,0,Math.PI*2);c.fillStyle=C.tongue;c.fill();c.restore();
    if(species==='bunny'&&m>.32&&!oh){shape(c,'#fffdf4',()=>{c.moveTo(-7,mouthY-2);c.lineTo(7,mouthY-2);c.lineTo(6,mouthY+6);c.quadraticCurveTo(0,mouthY+9,-6,mouthY+6)},1.8);}
  }else if(mood==='shocked'){
    ellipse(c,0,mouthY+2,12,17,C.mouth,3.5);
  }else if(mood==='confused'){
    line(c,()=>{c.moveTo(-15,mouthY+5);c.quadraticCurveTo(-5,mouthY-5,2,mouthY+1);c.quadraticCurveTo(9,mouthY+7,16,mouthY)},C.ink,4);
  }else if(mood==='deadpan'){
    line(c,()=>{c.moveTo(-11,mouthY+3);c.lineTo(11,mouthY+3)},C.ink,4);
  }else{
    line(c,()=>{c.moveTo(0,-213);c.lineTo(0,-204);c.bezierCurveTo(-2,-195,-12,-195,-17,-202);c.moveTo(0,-204);c.bezierCurveTo(4,-194,14,-194,19,-203)},C.ink,3.8);
  }
  if(mood==='confused'||mood==='shocked'){
    const dy=Math.sin(t*4)*2;
    shape(c,'#b9dfeb',()=>{c.moveTo(90,-277+dy);c.bezierCurveTo(88,-266+dy,79,-257+dy,81,-251+dy);c.bezierCurveTo(83,-240+dy,97,-243+dy,98,-251+dy);c.bezierCurveTo(99,-256+dy,94,-269+dy,90,-277+dy)},2.4);
    ellipse(c,87,-252+dy,2,4,'#f7fbfb');
  }
}

function rabbitEar(c,side,p){
  const t=p.t||0;let tilt=side*.11+Math.sin(t*2.4+side)*.035;
  if(p.mood==='shocked')tilt=side*.02+Math.sin(t*16)*.025;
  if(p.mood==='confused')tilt+=side*.17;
  if(p.mood==='deadpan')tilt+=side*.26;
  c.save();c.translate(side*48,-296);c.rotate(tilt);
  shape(c,C.cream,()=>{c.moveTo(-22,12);c.bezierCurveTo(-35,-45,-30,-118,-9,-130);c.bezierCurveTo(12,-142,30,-118,28,-91);c.bezierCurveTo(27,-58,19,-12,18,12)},5);
  shape(c,'#f1b8bb',()=>{c.moveTo(-10,-9);c.bezierCurveTo(-17,-51,-15,-108,-4,-114);c.bezierCurveTo(7,-121,15,-108,14,-87);c.bezierCurveTo(13,-60,8,-26,5,-9)},0);
  line(c,()=>{c.moveTo(-5,-107);c.bezierCurveTo(-9,-91,-7,-62,-6,-51)},'#ffd6d2',4);
  c.restore();
}

export function drawBunny(c,x,y,s=1,p={}){
  transform(c,x,y,s,p);const t=p.t||0,breath=Math.sin(t*2)*1.4;
  foot(c,-42,C.cream);foot(c,42,C.cream);
  arm(c,-1,p,C.cream,'bunny');arm(c,1,p,C.cream,'bunny');
  shape(c,C.cream,()=>{c.moveTo(-60,-172);c.bezierCurveTo(-77,-149,-84,-69,-64,-26);c.quadraticCurveTo(-29,-10,0,-22);c.quadraticCurveTo(39,-8,65,-27);c.bezierCurveTo(86,-75,76,-145,57,-171)},5);
  shape(c,C.purple,()=>{c.moveTo(-70,-114);c.quadraticCurveTo(0,-91,71,-114);c.lineTo(71,-58);c.quadraticCurveTo(69,-31,52,-24);c.lineTo(15,-24);c.lineTo(9,-49);c.lineTo(-9,-49);c.lineTo(-15,-24);c.lineTo(-54,-24);c.quadraticCurveTo(-72,-33,-72,-62)},5);
  shape(c,C.purple,()=>{c.moveTo(-51,-162);c.lineTo(-35,-163);c.lineTo(-26,-106);c.lineTo(-44,-104)},4);
  shape(c,C.purple,()=>{c.moveTo(51,-162);c.lineTo(35,-163);c.lineTo(26,-106);c.lineTo(44,-104)},4);
  ellipse(c,-35,-112,5.6,5.6,'#fff0c7',2);ellipse(c,35,-112,5.6,5.6,'#fff0c7',2);
  shape(c,'#cdbce9',()=>{c.moveTo(-22,-88);c.lineTo(22,-88);c.lineTo(20,-64);c.quadraticCurveTo(0,-48,-20,-64)},3);
  line(c,()=>{c.moveTo(-11,-77);c.lineTo(10,-77)},'#f2e7ff',2.5);
  c.save();c.translate(0,-170+breath);c.rotate(p.headTilt||0);c.translate(0,170);
  rabbitEar(c,-1,p);rabbitEar(c,1,p);
  shape(c,C.cream,()=>{c.moveTo(-95,-278);c.bezierCurveTo(-87,-324,-43,-335,0,-328);c.bezierCurveTo(47,-336,94,-317,102,-275);c.bezierCurveTo(112,-241,113,-205,87,-181);c.bezierCurveTo(59,-155,-60,-156,-87,-181);c.bezierCurveTo(-112,-202,-112,-245,-95,-278)},5.5);
  // A narrow chin shadow, not a gradient, keeps the animation light and graphic.
  shape(c,'#f0e4db',()=>{c.moveTo(-81,-184);c.quadraticCurveTo(0,-159,81,-184);c.quadraticCurveTo(63,-166,0,-167);c.quadraticCurveTo(-61,-165,-81,-184)},0);
  face(c,p,'bunny');
  c.restore();c.restore();
}

function foxTail(c,p){
  const t=p.t||0;c.save();c.translate(62,-60);c.rotate(.06+Math.sin(t*2.3)*.10+(p.mood==='happy'?.1*Math.sin(t*7):0));
  shape(c,C.orange,()=>{c.moveTo(3,15);c.bezierCurveTo(57,28,104,-13,104,-58);c.bezierCurveTo(109,-91,87,-125,63,-144);c.bezierCurveTo(67,-102,54,-78,31,-60);c.bezierCurveTo(8,-43,-16,-14,3,15)},5);
  shape(c,C.cream,()=>{c.moveTo(63,-144);c.bezierCurveTo(83,-129,102,-102,104,-74);c.lineTo(87,-82);c.lineTo(82,-65);c.lineTo(67,-78);c.lineTo(57,-67);c.bezierCurveTo(69,-92,67,-116,63,-144)},4.5);
  c.restore();
}
function foxEar(c,side,p){
  const t=p.t||0;c.save();c.translate(side*72,-282);c.rotate(side*.06+Math.sin(t*2+side)*.025);
  shape(c,C.orange,()=>{c.moveTo(-side*25,8);c.quadraticCurveTo(-side*23,-34,side*4,-67);c.quadraticCurveTo(side*29,-51,side*36,-4);c.lineTo(side*22,21)},5);
  shape(c,'#d88268',()=>{c.moveTo(-side*7,-5);c.quadraticCurveTo(-side*10,-29,side*3,-44);c.quadraticCurveTo(side*16,-30,side*20,-4)},0);
  c.restore();
}

export function drawFox(c,x,y,s=1,p={}){
  transform(c,x,y,s,p);const t=p.t||0;
  foxTail(c,p);foot(c,-39,C.orange);foot(c,39,C.orange);
  arm(c,-1,p,C.orange,'fox');arm(c,1,p,C.orange,'fox');
  shape(c,C.orange,()=>{c.moveTo(-58,-167);c.bezierCurveTo(-75,-144,-78,-65,-60,-26);c.quadraticCurveTo(-30,-14,0,-23);c.quadraticCurveTo(37,-11,62,-27);c.bezierCurveTo(78,-74,73,-145,53,-169)},5);
  shape(c,C.cream,()=>{c.moveTo(-27,-150);c.bezierCurveTo(-53,-124,-49,-51,-20,-37);c.quadraticCurveTo(0,-27,22,-38);c.bezierCurveTo(51,-55,49,-129,27,-150)},0);
  shape(c,C.mint,()=>{c.moveTo(-55,-173);c.quadraticCurveTo(0,-151,58,-174);c.lineTo(59,-149);c.quadraticCurveTo(0,-124,-58,-149)},4.5);
  shape(c,C.mint,()=>{c.moveTo(33,-147);c.bezierCurveTo(54,-139,65,-118,61,-89);c.lineTo(43,-96);c.lineTo(30,-91);c.quadraticCurveTo(39,-122,23,-143)},4);
  line(c,()=>{c.moveTo(45,-128);c.quadraticCurveTo(51,-112,50,-100)},C.mintDark,3);
  c.save();c.translate(0,-170+Math.sin(t*2+.6)*1.4);c.rotate(p.headTilt||0);c.translate(0,170);
  foxEar(c,-1,p);foxEar(c,1,p);
  shape(c,C.orange,()=>{c.moveTo(-92,-278);c.bezierCurveTo(-75,-315,-32,-318,0,-309);c.bezierCurveTo(39,-321,82,-304,96,-276);c.quadraticCurveTo(104,-254,100,-231);c.lineTo(113,-220);c.lineTo(99,-218);c.lineTo(110,-207);c.bezierCurveTo(90,-174,45,-160,0,-160);c.bezierCurveTo(-43,-160,-91,-175,-110,-208);c.lineTo(-99,-220);c.lineTo(-114,-221);c.quadraticCurveTo(-99,-232,-101,-251);c.quadraticCurveTo(-101,-266,-92,-278)},5.5);
  shape(c,C.cream,()=>{c.moveTo(-100,-245);c.bezierCurveTo(-70,-249,-40,-228,-20,-223);c.quadraticCurveTo(0,-236,20,-223);c.bezierCurveTo(40,-229,73,-251,100,-245);c.quadraticCurveTo(102,-229,100,-231);c.lineTo(113,-220);c.lineTo(99,-218);c.lineTo(110,-207);c.bezierCurveTo(90,-174,45,-160,0,-160);c.bezierCurveTo(-43,-160,-91,-175,-110,-208);c.lineTo(-99,-220);c.lineTo(-114,-221);c.quadraticCurveTo(-101,-232,-100,-245)},0);
  // Restore the facial contour across the cream patch.
  line(c,()=>{c.moveTo(100,-233);c.lineTo(113,-220);c.lineTo(99,-218);c.lineTo(110,-207);c.bezierCurveTo(90,-174,45,-160,0,-160);c.bezierCurveTo(-43,-160,-91,-175,-110,-208);c.lineTo(-99,-220);c.lineTo(-114,-221);c.lineTo(-101,-233)},C.ink,5.5);
  face(c,p,'fox');
  c.restore();c.restore();
}

export const characterMetrics={bunny:{width:240,height:435,faceY:-235},fox:{width:340,height:355,faceY:-235}};
