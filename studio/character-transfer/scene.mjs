import { inverse, transformPoint } from '../../skills/elastic-character-performance/scripts/character-contact.mjs';
import { sample, angle2, clamp, phase, SIZE, DURATION } from './state.mjs';
export { sample as sampleScene, inspectContacts } from './state.mjs';
export const duration = DURATION;
const C = { ink: '#071c23', bg: '#091f25', teal: '#295a5a', steel: '#65867e', pale: '#f0eee0', shade: '#9fb9ac', orange: '#ee9158', leaf: '#9dca91', leafDark: '#477b62' };
const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r, fill, stroke = null, line = 1) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
}
function ellipse(ctx, x, y, rx, ry, fill, stroke = null, width = 1) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
function line(ctx, points, color, width) {
  ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
  for (const p of points.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.lineWidth = width; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
function gradient(ctx, x0, y0, x1, y1, a, b) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g;
}
function glow(ctx, x, y, radius, color, opacity = 1) {
  ctx.save(); ctx.globalAlpha *= opacity;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x-radius, y-radius, radius*2, radius*2); ctx.restore();
}
function applyPose(ctx, pose) { ctx.translate(pose.position[0], pose.position[1]); ctx.rotate(angle2(pose)); }
function leaf(ctx, x, y, tx, ty, width, fill, opacity = 1) {
  ctx.save(); ctx.globalAlpha *= opacity;
  const dx = tx-x, dy = ty-y, length = Math.hypot(dx,dy), nx = -dy/length*width, ny = dx/length*width;
  ctx.beginPath(); ctx.moveTo(x,y); ctx.bezierCurveTo(x+dx*.2+nx,y+dy*.2+ny,tx+nx*.5,ty+ny*.5,tx,ty); ctx.bezierCurveTo(tx-nx*.5,ty-ny*.5,x+dx*.2-nx,y+dy*.2-ny,x,y); ctx.fillStyle=fill;ctx.fill();
  line(ctx,[[x,y],[tx,ty]],'rgba(221,235,183,0.15)',1.1); ctx.restore();
}
function floor(ctx) {
  ctx.fillStyle=gradient(ctx,0,598,0,900,'#1d3d3c','#091f25');ctx.fillRect(0,598,1440,302);
  line(ctx,[[0,647],[1440,647]],'#31504a',2);
  for(const x of [-70,170,440,720,1000,1270,1510]) line(ctx,[[720+(x-720)*.55,600],[x,900]],'rgba(72,105,94,.23)',1.5);
  for(const y of [718,814]) line(ctx,[[0,y],[1440,y]],'rgba(72,105,94,.18)',1.5);
}
function backdrop(ctx, scene, t) {
  ctx.fillStyle=gradient(ctx,0,0,1440,900,scene==='greenhouse'?'#102c32':'#0b2630','#071a21');ctx.fillRect(0,0,1440,900);
  glow(ctx,scene==='greenhouse'?440:1040,260,450,scene==='greenhouse'?'rgba(66,113,85,.24)':'rgba(57,112,130,.19)');
  if(scene==='greenhouse') {
    for(const [x,w] of [[146,280],[444,270],[732,266],[1016,274]]) {
      rr(ctx,x,145,w,440,15,'rgba(48,92,88,.15)','#24484a',3);
      line(ctx,[[x+8,353],[x+w-8,353]],'#23494a',3);
      line(ctx,[[x+20,160],[x+70,160+w*.7]],'rgba(113,157,143,.08)',12);
    }
    ctx.beginPath();ctx.moveTo(109,150);ctx.quadraticCurveTo(720,-46,1331,150);ctx.strokeStyle='#3f6661';ctx.lineWidth=8;ctx.stroke();
    for(const x of [137,432,722,1008,1303]) line(ctx,[[720,49],[x,147],[x,608]],'#183c40',10);
    line(ctx,[[107,148],[1334,148]],'#446b65',6);
    for(const x of [243,1175]) {
      rr(ctx,x-54,495,108,110,12,'#193f3e','#315b52',2);ellipse(ctx,x,495,54,10,'#3f6654');
      line(ctx,[[x,495],[x-5,359]],'#416851',6);
      for(let i=0;i<5;i++) { const side=i%2?-1:1;leaf(ctx,x,475-i*24,x+side*(56+i*7),417-i*24,20,'#2b5647'); }
    }
    // Slender silhouettes beyond the glass preserve depth without crowding the action.
    for(let i=0;i<9;i++) {const x=155+i*137,y=550;leaf(ctx,x,y,x-17,442+(i%3)*21,24,'#173b39');leaf(ctx,x,y,x+37,480-(i%4)*15,18,'#21483f');}
    floor(ctx);
    glow(ctx,635,581,345,'rgba(121,146,95,.08)');
  } else {
    rr(ctx,199,146,1042,437,28,'#102d35','#234650',3);
    for(const x of [257,1183]) {rr(ctx,x-24,112,48,527,14,'#163943','#284a51',3);rr(ctx,x-16,127,8,488,4,'rgba(125,157,153,.11)');}
    for(const x of [347,1024]) {rr(ctx,x,195,146,287,23,'#0c252d','#244951',3);rr(ctx,x+13,211,120,252,16,'#13343c');for(let i=0;i<7;i++) line(ctx,[[x+28,241+i*28],[x+119,241+i*28]],'#21464b',5);}
    rr(ctx,558,144,326,100,50,'#173b43','#355961',4);
    rr(ctx,575,160,292,67,33,'#102c36');
    for(let i=0;i<5;i++) line(ctx,[[602+i*55,173],[602+i*55,216]],'#24464d',3);
    floor(ctx);
    glow(ctx,850,634,330,'rgba(37,118,125,.08)');
  }
  // Fixed, subtle dust; positions are not generated from a mutable RNG.
  for(let i=0;i<35;i++) {const x=120+(i*137.31)%1220,y=110+(i*81.71)%450;ctx.globalAlpha=.1+(i%3)*.025;ellipse(ctx,x,y,1,1,'#b1d4bc');}ctx.globalAlpha=1;
}
function pedestal(ctx,x) {
  ellipse(ctx,x+5,684,88,15,'rgba(0,10,14,.34)');
  rr(ctx,x-53,536,106,135,7,gradient(ctx,x-50,0,x+52,0,'#365c55','#183d3d'),'#102b30',3);
  rr(ctx,x-43,546,12,112,4,'rgba(180,209,183,.1)');
  ellipse(ctx,x,672,53,11,'#183738','#0c292e',2);
  ellipse(ctx,x,534,64,15,'#719184','#0d3033',3);
  ellipse(ctx,x,530,57,10,'#8aa18a');
  line(ctx,[[x-31,553],[x+27,553]],'#274d47',2);
}
function groundShadow(ctx,s) {
  for(let i=0;i<2;i++){const p=s.feet[i];ctx.save();ctx.translate(p[0]+3,p[1]+5);ctx.rotate(angle2(s.support));ellipse(ctx,0,0,48,10,'rgba(0,12,18,.32)');ctx.restore();}
}
function limb(ctx,root,joint,end,width) {
  line(ctx,[root,joint,end],C.ink,width+7);
  line(ctx,[root,joint],gradient(ctx,root[0],root[1],joint[0],joint[1],C.pale,'#acc5b7'),width);
  line(ctx,[joint,end],gradient(ctx,joint[0],joint[1],end[0],end[1],'#d9e0cc','#94b2a8'),width*.93);
  ellipse(ctx,joint[0],joint[1],width*.65,width*.65,'#204147',C.ink,2);
  ellipse(ctx,joint[0]-1.5,joint[1]-2,width*.36,width*.36,'#789b8d');
  ellipse(ctx,joint[0]-3,joint[1]-4,2.5,2.5,'#e4e4ca');
}
function robot(ctx,s) {
  groundShadow(ctx,s);
  s.legs.forEach((leg,i)=>limb(ctx,s.hips[i],leg.joint,leg.end,25));
  s.legs.forEach(leg=>{ctx.save();ctx.translate(...leg.end.slice(0,2));ctx.rotate(angle2(s.support));rr(ctx,-25,-6,64,20,9,'#edf0df',C.ink,4);rr(ctx,-26,7,66,7,3,'#254547');line(ctx,[[-12,-2],[20,-2]],'#aac2b2',3);ctx.restore();});
  s.arms.forEach((arm,i)=>limb(ctx,s.shoulders[i],arm.joint,arm.end,22));
  ctx.save();applyPose(ctx,s.body);
  ellipse(ctx,0,-5,45,17,'#1c4145',C.ink,4);
  ctx.beginPath();ctx.moveTo(-44,-147);ctx.quadraticCurveTo(-72,-142,-66,-108);ctx.lineTo(-44,-2);ctx.quadraticCurveTo(0,21,44,-2);ctx.lineTo(65,-108);ctx.quadraticCurveTo(70,-142,42,-147);ctx.closePath();ctx.fillStyle=gradient(ctx,-60,-130,70,6,'#f7f1de','#a9c1ad');ctx.fill();ctx.strokeStyle=C.ink;ctx.lineWidth=5;ctx.stroke();
  ctx.beginPath();ctx.moveTo(30,-140);ctx.quadraticCurveTo(63,-134,54,-101);ctx.lineTo(37,-8);ctx.quadraticCurveTo(15,3,0,4);ctx.lineTo(8,-137);ctx.closePath();ctx.fillStyle='rgba(66,114,104,.14)';ctx.fill();
  rr(ctx,-37,-116,21,35,6,C.orange,'#ba7147',2);rr(ctx,-32,-110,11,5,2,'#ffe3af');
  rr(ctx,-18,-50,37,29,11,'#d2d9c2','#92b1a0',2);
  for(let i=0;i<3;i++) line(ctx,[[-8,-43+i*7],[9,-43+i*7]],'#789d90',2);
  line(ctx,[[-31,-11],[31,-11]],'#749d8e',3);
  ellipse(ctx,0,-157,28,11,'#23484a',C.ink,3);
  line(ctx,[[-37,-268],[-38,-289],[-25,-298]],C.ink,9);ellipse(ctx,-24,-299,8,8,C.orange,C.ink,3);
  // One warm-white shell, a single orange ear and the same asymmetric badge in both scenes.
  rr(ctx,-74,-271,148,112,35,gradient(ctx,-64,-267,69,-166,'#fff7e5','#aec7b6'),C.ink,5);
  rr(ctx,-66,-265,129,17,9,'rgba(255,255,239,.54)');
  ellipse(ctx,76,-217,15,25,C.orange,C.ink,4);ellipse(ctx,78,-217,7,14,'#ba6741');line(ctx,[[77,-228],[77,-207]],'#ffd4a0',2);
  rr(ctx,-60,-249,120,69,26,gradient(ctx,0,-246,0,-181,'#0a252d','#1c4449'),C.ink,3);
  const target=transformPoint(inverse(s.body),s.target),gx=clamp((target[0])/40,-1,1)*5,gy=clamp((target[1]+214)/90,-1,1)*5;
  const blinkCenter=s.scene==='greenhouse'?5.32:5.22,blink=Math.exp(-Math.pow((s.localTime-blinkCenter)/.065,2));
  for(const x of [-26,26]) {ellipse(ctx,x+gx,-215+gy,10.3,Math.max(1.5,15.5*(1-blink)),C.pale);ellipse(ctx,x+gx+2,-217+gy,3.2,Math.max(.4,5.8*(1-blink)),'#31565a');}
  line(ctx,[[-45,-239],[-25,-241]],'rgba(165,209,190,.18)',3);
  line(ctx,[[-14,-189],[11,-189]],'#70968c',2);
  line(ctx,[[-39,-167],[33,-167]],'#87aa9b',2);
  ctx.restore();
}
function backGrip(ctx,s) {
  if (!s.grasp || s.scene !== 'maintenance') return;
  s.arms.forEach((arm,i) => {
    ctx.save(); ctx.translate(...arm.end.slice(0,2)); ctx.rotate(s.wheelAngle + (i ? 0 : Math.PI));
    for (const y of [-7, 2]) {
      ctx.beginPath(); ctx.moveTo(6,y); ctx.bezierCurveTo(-8,y-2,-17,y-2,-17,y+5);
      ctx.strokeStyle=C.ink; ctx.lineWidth=10; ctx.stroke();
      ctx.strokeStyle='#bdcdb8'; ctx.lineWidth=6; ctx.stroke();
    }
    ctx.restore();
  });
}
function hands(ctx,s) {
  if (s.grasp && s.scene === 'maintenance') {
    s.arms.forEach((arm,i) => {
      ctx.save(); ctx.translate(...arm.end.slice(0,2)); ctx.rotate(s.wheelAngle + (i ? 0 : Math.PI));
      ellipse(ctx,7,0,11,15,'#eee8d2',C.ink,3);
      ellipse(ctx,-5,8,10,6,'#d7ddc6',C.ink,2.5);
      line(ctx,[[8,-8],[8,2]],'#94b29e',1.5);
      ctx.restore();
    });
    return;
  }
  s.arms.forEach((arm,i)=>{const p=arm.end;ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(Math.atan2(p[1]-arm.joint[1],p[0]-arm.joint[0])*.15);ellipse(ctx,0,0,15,13,'#eee8d2',C.ink,3.5);ellipse(ctx,i?-7:7,8,7,5,'#b9c8ac',C.ink,2);if(s.grasp){for(let j=0;j<3;j++)line(ctx,[[-7+j*6,-5],[-7+j*6,3]],'#8aa998',1.5);}else{line(ctx,[[-5,-6],[5,-6]],'#c4d4bd',2);}ctx.restore();});
}
function plant(ctx,s) {
  ctx.save();applyPose(ctx,s.pot);
  const sway=.025*Math.sin(s.localTime*2.1)+.08*Math.sin(Math.PI*phase(s.localTime,2.25,3.45));
  ctx.save();ctx.translate(0,-74);ctx.rotate(sway);ctx.scale(.66,.60);
  line(ctx,[[0,0],[-5,-56],[5,-118]],'#79a975',6);
  leaf(ctx,-3,-31,-64,-74,21,'#88b987');leaf(ctx,-3,-49,54,-105,22,'#a6ce93');leaf(ctx,0,-75,-41,-132,18,'#78ad7e');leaf(ctx,2,-99,27,-150,15,'#b5d89c');
  line(ctx,[[0,-3],[-1,-56],[5,-118]],'rgba(218,236,172,.4)',1.6);ctx.restore();
  ctx.beginPath();ctx.moveTo(-47,-70);ctx.lineTo(-34,-4);ctx.quadraticCurveTo(0,10,34,-4);ctx.lineTo(47,-70);ctx.closePath();ctx.fillStyle=gradient(ctx,-45,-40,46,-20,'#eee2bf','#a7b89c');ctx.fill();ctx.strokeStyle='#193b38';ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();ctx.moveTo(15,-68);ctx.lineTo(11,4);ctx.quadraticCurveTo(27,3,34,-4);ctx.lineTo(47,-70);ctx.closePath();ctx.fillStyle='rgba(61,110,94,.16)';ctx.fill();
  ellipse(ctx,0,-70,48,12,'#c6cfaa','#24473c',3);ellipse(ctx,0,-73,40,7,'#304c39');
  // A quiet maker mark gives the pot a stable visual identity during the transfer.
  rr(ctx,-9,-47,18,20,5,'#e88f56');line(ctx,[[-3,-42],[-3,-32]],'#f8d7ac',2);
  line(ctx,[[-31,-53],[-25,-13]],'rgba(255,253,221,.38)',3);
  ctx.restore();
}
function potShadows(ctx,s) {
  for(const x of [600,800]) {const p=s.pot.position,dist=Math.hypot(p[0]-x,(p[1]-525)*1.6),a=clamp(1-dist/150)*.34;ellipse(ctx,x+2,527,46+Math.abs(p[1]-525)*.1,8,'rgba(5,26,28,'+a+')');}
}
function greenhouse(ctx,s) {
  backdrop(ctx,'greenhouse',s.localTime);pedestal(ctx,600);pedestal(ctx,800);potShadows(ctx,s);robot(ctx,s);plant(ctx,s);hands(ctx,s);
  // The near bench edge occludes the bottom of the supports, never the grip.
  rr(ctx,387,729,664,22,9,'#163a3c','#2e5450',2);rr(ctx,408,750,22,66,6,'#16383b');rr(ctx,1010,750,22,66,6,'#16383b');
  for(const [x,flip] of [[180,1],[1240,-1]]){line(ctx,[[x,860],[x+flip*20,732]],'#2a5748',8);leaf(ctx,x+flip*10,806,x+flip*90,719,31,'#32654f');leaf(ctx,x+flip*17,777,x-flip*42,701,24,'#234f44');leaf(ctx,x+flip*6,836,x-flip*52,765,28,'#21493f');}
}
function pipePath(ctx) {ctx.beginPath();ctx.moveTo(730,472);ctx.lineTo(730,574);ctx.quadraticCurveTo(730,611,768,611);ctx.lineTo(1038,611);ctx.quadraticCurveTo(1090,611,1090,558);ctx.lineTo(1090,365);}
function pipe(ctx,s) {
  pipePath(ctx);ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=60;ctx.strokeStyle='#071c25';ctx.stroke();pipePath(ctx);ctx.lineWidth=48;ctx.strokeStyle='#365d64';ctx.stroke();pipePath(ctx);ctx.lineWidth=31;ctx.strokeStyle='#21444f';ctx.stroke();pipePath(ctx);ctx.lineWidth=7;ctx.strokeStyle='rgba(144,180,168,.19)';ctx.stroke();
  for(const [x,y,a] of [[730,552,0],[905,611,Math.PI/2],[1090,445,0]]) {ctx.save();ctx.translate(x,y);ctx.rotate(a);rr(ctx,-33,-12,66,24,6,'#51747a','#102b34',3);line(ctx,[[-23,-6],[23,-6]],'#77928c',2);ctx.restore();}
  if(s.flow>0){ctx.save();ctx.globalAlpha=s.flow;ctx.shadowColor='#80d8c7';ctx.shadowBlur=18;pipePath(ctx);ctx.lineWidth=7;ctx.strokeStyle='#81cdb7';ctx.stroke();ctx.shadowBlur=0;
    // Fluid parcels follow the same pipe route; no flow appears before valve rotation.
    for(let i=0;i<10;i++) {let d=((s.localTime-2.15)*115+i*64)%640;if(d<0)continue;let x,y;if(d<139){x=730;y=472+d;}else if(d<499){x=730+d-139;y=611;}else{x=1090;y=611-(d-499);}ellipse(ctx,x,y,4.5,4.5,'#d8f0cf');}ctx.restore();}
}
function platform(ctx,s,front=false) {
  ctx.save();applyPose(ctx,s.support);
  if(!front){ellipse(ctx,725,753,297,25,'rgba(0,9,17,.5)');ctx.beginPath();ctx.moveTo(442,677);ctx.lineTo(980,677);ctx.lineTo(1021,718);ctx.lineTo(401,718);ctx.closePath();ctx.fillStyle='#446a69';ctx.fill();ctx.strokeStyle='#102e37';ctx.lineWidth=4;ctx.stroke();
    for(let x=461;x<981;x+=35)line(ctx,[[x,683],[x-8,707]],'#244c54',5);line(ctx,[[448,677],[973,677]],'#72968b',3);
    for(const x of [470,930]){rr(ctx,x-20,719,40,58,8,'#15363f','#264c54',3);ellipse(ctx,x,779,33,8,'#0d2933');}
  } else {rr(ctx,402,712,618,25,6,gradient(ctx,0,712,0,736,'#315b61','#1a3d48'),'#0e2a34',3);line(ctx,[[414,716],[1006,716]],'#61857d',2);for(const x of [432,991])ellipse(ctx,x,725,4,4,'#92ab9b');}
  ctx.restore();
}
function wheel(ctx,s) {
  ctx.save();ctx.translate(730,450);ctx.rotate(s.wheelAngle);
  ellipse(ctx,0,0,72,72,null,'#081f29',25);ellipse(ctx,0,0,72,72,null,'#a4b8a2',16);ellipse(ctx,0,0,72,72,null,'#d4d9b9',3);
  for(let i=0;i<5;i++){const a=i*TAU/5;line(ctx,[[Math.cos(a)*18,Math.sin(a)*18],[Math.cos(a)*67,Math.sin(a)*67]],'#0d2d37',15);line(ctx,[[Math.cos(a)*18,Math.sin(a)*18],[Math.cos(a)*66,Math.sin(a)*66]],'#668d86',9);}
  ctx.beginPath();ctx.arc(0,0,72,-Math.PI/2-.16,-Math.PI/2+.16);ctx.strokeStyle=C.orange;ctx.lineWidth=17;ctx.stroke();
  ellipse(ctx,0,0,23,23,'#c7d0b1','#112d35',4);ellipse(ctx,0,0,11,11,'#3c6566','#9bb59e',2);ellipse(ctx,-3,-4,3,3,'#cddcbd');ctx.restore();
}
function maintenance(ctx,s) {
  backdrop(ctx,'maintenance',s.localTime);pipe(ctx,s);platform(ctx,s);robot(ctx,s);backGrip(ctx,s);wheel(ctx,s);hands(ctx,s);platform(ctx,s,true);
  // A near conduit and lip supply explicit foreground occlusion of the bay.
  line(ctx,[[234,883],[234,659],[374,659],[374,779]],'#061b24',55);line(ctx,[[234,883],[234,659],[374,659],[374,779]],'#1e444f',39);line(ctx,[[227,872],[227,662],[362,662]],'#45666a',4);
  for(const [x,y] of [[234,747],[374,724]])rr(ctx,x-26,y-10,52,20,5,'#355a61','#0c2933',3);
  if(s.flow>0)glow(ctx,1090,401,125,'rgba(81,188,172,.1)',s.flow);
}

export function render(ctx, seconds, width, height, plan = {}) {
  const s=sample(seconds), scale=Math.min(width/SIZE[0],height/SIZE[1]);
  ctx.save();ctx.fillStyle=C.bg;ctx.fillRect(0,0,width,height);ctx.translate((width-SIZE[0]*scale)/2,(height-SIZE[1]*scale)/2);ctx.scale(scale,scale);
  if(s.scene==='greenhouse')greenhouse(ctx,s);else maintenance(ctx,s);
  // The cut occurs after a completed placement; a short exposure settle is gentle.
  const edge = seconds<.28 ? 1-phase(seconds,0,.28) : seconds>11.72 ? phase(seconds,11.72,12) : 0;
  if(edge>0){ctx.fillStyle='rgba(7,25,31,'+(edge*.75)+')';ctx.fillRect(0,0,...SIZE);}
  ctx.restore();
}
export default render;
