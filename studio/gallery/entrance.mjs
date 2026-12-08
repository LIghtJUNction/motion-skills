/**
 * Five silent, text-free material studies for the gallery.
 * Design space: 1200 × 720. Each scene closes exactly after six seconds.
 * The linked document carries the explanation; the image carries one action.
 */
const W = 1200, H = 720, TAU = Math.PI * 2;
const loop = t => ((t % 6) + 6) % 6;
const clamp = n => Math.min(1, Math.max(0, n));
const ease = n => { const p = clamp(n); return p * p * (3 - 2 * p); };
const mix = (a, b, p) => a + (b - a) * p;
const pulse = (t, inAt, inFor, outAt, outFor) => ease((t - inAt) / inFor) * (1 - ease((t - outAt) / outFor));

function begin(c, color) {
  c.save();
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = color; c.fillRect(0, 0, W, H);
}
function polygon(c, points, color) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath(); c.fillStyle = color; c.fill();
}
function circle(c, x, y, r, color) {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = color; c.fill();
}
function frame(c, x, y, w, h, thickness, color) {
  c.beginPath(); c.rect(x, y, w, h);
  c.rect(x + thickness, y + thickness, w - thickness * 2, h - thickness * 2);
  c.fillStyle = color; c.fill('evenodd');
}
function translated(points, dx, dy) { return points.map(([x, y]) => [x + dx, y + dy]); }

// Two carved planes uncover an aperture. The opening, not a logo or headline,
// is the subject. A restrained rear plane makes the separation readable.
export function entrance(c, seconds) {
  const t = loop(seconds), p = TAU * t / 6;
  const open = pulse(t, 0.35, 1.7, 3.75, 1.9);
  begin(c, '#17201d');
  c.translate(636, 350); c.rotate(-0.075);

  // The back of the aperture is held still while the foreground opens.
  frame(c, -253, -170, 506, 340, 34, '#385146');
  frame(c, -205, -126, 410, 252, 18, '#aa6347');
  frame(c, -160, -91, 320, 182, 10, '#c89570');
  const bladeX = -115 + 230 * ease((Math.sin(p - Math.PI / 2) + 1) / 2);
  polygon(c, [[bladeX - 15, -82], [bladeX + 15, -82], [bladeX + 50, 82], [bladeX + 20, 82]], '#d6b48a');

  const left = [[-372,-229],[-8,-229],[-8,-153],[-235,-153],[-235,153],[-8,153],[-8,229],[-372,229]];
  const right = [[8,-229],[372,-229],[372,229],[8,229],[8,153],[235,153],[235,-153],[8,-153]];
  const lx = -64 * open, rx = 100 * open;
  // Broad directional depth, with no noisy texture or glow.
  polygon(c, translated(left, lx + 17, 23), '#080f0c');
  polygon(c, translated(right, rx + 17, 23), '#080f0c');
  polygon(c, translated(left, lx + 7, 10), '#918f81');
  polygon(c, translated(right, rx + 7, 10), '#9e9b8e');
  polygon(c, translated(left, lx, 0), '#eeeadd');
  polygon(c, translated(right, rx, 0), '#d5d3c6');
  // A single inner side face exposes the thickness of the opening.
  polygon(c, [[-235+lx,-153],[-226+lx,-143],[-226+lx,164],[-235+lx,153]], '#b1b0a1');
  c.restore();
}

function project(x, z, height = 0, ox = 660, oy = 386) {
  return [ox + .91 * x - .48 * z, oy + .25 * x + .53 * z - height];
}
function block(c, x0, x1, z0, z1, top, depth, colors, ox = 660, oy = 386) {
  const a = project(x0,z0,top,ox,oy), b = project(x1,z0,top,ox,oy);
  const d = project(x0,z1,top,ox,oy), e = project(x1,z1,top,ox,oy);
  const bb = project(x1,z0,top-depth,ox,oy), dd = project(x0,z1,top-depth,ox,oy), ee = project(x1,z1,top-depth,ox,oy);
  polygon(c,[d,e,ee,dd],colors[1]);
  polygon(c,[b,e,ee,bb],colors[2]);
  polygon(c,[a,b,e,d],colors[0]);
}

// One block docks in a matching physical opening. The board keeps its identity
// and proportions; no interface chrome is needed to demonstrate a precise fit.
export function install(c, seconds) {
  const t = loop(seconds);
  const seat = pulse(t, .6, 1.45, 3.65, 1.65);
  begin(c, '#e9e6dc');
  const ox = 675, oy = 420;
  const socket = [project(-315,-170,-31,ox,oy),project(335,-170,-31,ox,oy),project(335,170,-31,ox,oy),project(-315,170,-31,ox,oy)];
  polygon(c,translated(socket,24,24),'#d2d0c3');
  polygon(c,[project(-77,-116,-28,ox,oy),project(105,-116,-28,ox,oy),project(105,116,-28,ox,oy),project(-77,116,-28,ox,oy)],'#798276');

  const pale = ['#f4f1e6','#b8bcac','#c9cdbd'];
  // Four surrounding solids leave a real hole, rather than a drawn slot.
  block(c,-315,335,-170,-116,0,32,pale,ox,oy);
  block(c,-315,-77,-116,170,0,32,pale,ox,oy);

  const dx = -283 * (1 - seat), lift = 157 * (1 - seat) + 1.5;
  // A quiet cast shadow changes only with the module's distance to the board.
  c.save(); c.globalAlpha = .16 * (1 - seat);
  polygon(c,[project(-72+dx,-111,-2,ox,oy),project(100+dx,-111,-2,ox,oy),project(100+dx,111,-2,ox,oy),project(-72+dx,111,-2,ox,oy)],'#536052');
  c.restore();
  block(c,-72+dx,100+dx,-111,111,lift,29,['#bc6548','#7e4334','#9d513b'],ox,oy);
  // The front and right rims occlude the seated block's lower faces.
  block(c,105,335,-116,170,0,32,pale,ox,oy);
  block(c,-77,105,116,170,0,32,pale,ox,oy);
  c.restore();
}

function displacement(x, t) {
  const age = t - 1.2;
  if (age <= 0 || age >= 4.25) return 0;
  const front = 280 + 218 * age;
  const d = (x - front) / 134;
  const envelope = ease(age / .24) * (1 - ease((age - 2.9) / 1.15));
  return 102 * Math.exp(-d * d) * Math.cos(d * 1.35) * envelope;
}
function ribbonPoints(t, offset = 0) {
  const top = [], bottom = [];
  for (let x = 111; x <= 1151; x += 8) {
    const y = 413 + displacement(x, t) + offset;
    top.push([x, y]); bottom.unshift([x, y + 61]);
  }
  return [...top, ...bottom];
}

// A visible contact precedes the travelling deformation. The sphere and the
// ribbon share the same displacement during contact, so they cannot separate.
export function causality(c, seconds) {
  const t = loop(seconds);
  begin(c, '#243f70');
  polygon(c,translated(ribbonPoints(t),12,27),'#1c3158');
  polygon(c,ribbonPoints(t,10),'#aeb8b5');
  polygon(c,ribbonPoints(t),'#e6e8db');
  // A narrow top edge carries the shape through the broad, calm field.
  c.beginPath();
  for (let x=111;x<=1151;x+=8) {
    const y=413+displacement(x,t);
    if(x===111)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.strokeStyle='#f6f4e7'; c.lineWidth=3; c.stroke();

  const radius = 49, rest = 214, contact = 413-radius;
  let y;
  if (t < 1.2) y = mix(rest,contact,ease((t-.48)/.72));
  else if (t <= 1.49) y = contact + displacement(280,t);
  else y = mix(contact+displacement(280,1.49),rest,ease((t-1.49)/.88));
  c.save(); c.globalAlpha=.14;
  c.beginPath(); c.ellipse(290,413+displacement(280,t)+9,45,12,0,0,TAU); c.fillStyle='#1c3158'; c.fill();
  c.restore();
  const metal = c.createRadialGradient(262,y-20,2,280,y,radius);
  metal.addColorStop(0,'#dfaa79'); metal.addColorStop(.62,'#bf7855'); metal.addColorStop(1,'#935440');
  circle(c,280,y,radius,metal);
  c.restore();
}

function band(c, object, shadow = false) {
  c.save(); c.translate(object.x,object.y); c.rotate(object.angle);
  if(shadow){c.translate(8,12);c.fillStyle='#809084';}
  else c.fillStyle=object.side;
  c.beginPath(); c.roundRect(-253,-34,506,68,4); c.fill();
  if(!shadow){
    c.fillStyle=object.color;c.beginPath();c.roundRect(-253,-40,506,66,4);c.fill();
    polygon(c,[[-253,-40],[253,-40],[247,-32],[-247,-32]],object.highlight);
  }
  c.restore();
}
function intersection(a,b) {
  const ux=Math.cos(a.angle),uy=Math.sin(a.angle),vx=Math.cos(b.angle),vy=Math.sin(b.angle);
  const det=ux*vy-uy*vx;
  const k=((b.x-a.x)*vy-(b.y-a.y)*vx)/det;
  return [a.x+k*ux,a.y+k*uy];
}

// Three material strips arrive on different axes and form a cyclic weave.
// The left junction is redrawn locally to establish an over/under relation.
export function director(c, seconds) {
  const t=loop(seconds), join=pulse(t,.35,1.8,3.6,1.95);
  begin(c,'#d7dfd2');
  const configs=[
    {x:600,y:237,angle:0,color:'#f2eee1',side:'#b7b7a5',highlight:'#fbf8ec'},
    {x:700,y:410,angle:TAU/3,color:'#355c4a',side:'#254534',highlight:'#5c7c65'},
    {x:500,y:410,angle:2*TAU/3,color:'#b86549',side:'#864a36',highlight:'#cb8664'},
  ];
  const objects=configs.map((o,i)=>{
    const along=[-90,30,-30][i]*(1-join),out=25*(1-join);
    return {...o,x:o.x+along*Math.cos(o.angle)+out*Math.sin(o.angle),y:o.y+along*Math.sin(o.angle)-out*Math.cos(o.angle)};
  });
  for(const o of objects)band(c,o,true);
  for(const o of objects)band(c,o);
  const [ix,iy]=intersection(objects[0],objects[2]);
  // Pixel-aligned clipping avoids an antialiased circular seam on the band.
  c.save();c.beginPath();c.rect(Math.floor(ix-74),Math.floor(iy-77),148,154);c.clip();
  band(c,objects[0]);c.restore();
  c.restore();
}

function studioProject(x,z,height=0) {return [604+.9*x-.51*z,447+.25*x+.51*z-.89*height];}
function studioPath(c,points) {
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
}

// A continuous sheet gains height through three hinged cuts. The holes stay
// registered to their panels throughout the fold and the return.
export function studio(c, seconds) {
  const t=loop(seconds);
  begin(c,'#d6c9af');
  const outer=[[-340,-185],[340,-185],[340,185],[-340,185]];
  const top=outer.map(([x,z])=>studioProject(x,z));
  const bottom=outer.map(([x,z])=>studioProject(x,z,-20));
  polygon(c,translated(bottom,23,21),'#b9ae95');
  polygon(c,[top[1],top[2],bottom[2],bottom[1]],'#aaa895');
  polygon(c,[top[2],top[3],bottom[3],bottom[2]],'#bcbaa6');
  polygon(c,top,'#e8e4d5');

  const centers=[-205,0,205], width=126,length=250,hinge=-125;
  const leaves=centers.map((x,i)=>{
    const amount=pulse(t,.45+i*.28,1.0,3.35+(2-i)*.24,1.0);
    const angle=amount*(1.17+i*.055);
    const z=hinge+length*Math.cos(angle),height=length*Math.sin(angle);
    return {x,angle,amount,z,height,points:[[x-width/2,hinge,0],[x+width/2,hinge,0],[x+width/2,z,height],[x-width/2,z,height]]};
  });
  for(const leaf of leaves){
    polygon(c,[[leaf.x-width/2,hinge],[leaf.x+width/2,hinge],[leaf.x+width/2,hinge+length],[leaf.x-width/2,hinge+length]].map(([x,z])=>studioProject(x,z,-14)),'#888f7d');
  }
  // Each raised panel throws a registered shadow on the remaining sheet.
  c.save();studioPath(c,top);c.clip();
  for(const leaf of leaves){
    if(leaf.amount<=0)continue;
    c.globalAlpha=.18*leaf.amount;
    const sh=leaf.points.map(([x,z,h])=>studioProject(x+.32*h,z+.32*h,0));
    polygon(c,sh,'#676b58');
  }
  c.restore();
  for(const leaf of leaves){
    const points=leaf.points.map(([x,z,h])=>studioProject(x,z,h+1));
    const back=leaf.points.map(([x,z,h])=>studioProject(x,z,h-6));
    polygon(c,[points[1],points[2],back[2],back[1]],'#b8b7a3');
    polygon(c,[points[2],points[3],back[3],back[2]],'#b0ae9b');
    const v=Math.round(242-13*leaf.amount);
    polygon(c,points,`rgb(${v},${v-1},${v-12})`);
    // One thick edge replaces the tiny decorative engineering marks.
    c.beginPath();c.moveTo(...points[0]);c.lineTo(...points[1]);c.strokeStyle='#c4c1ae';c.lineWidth=2.5;c.stroke();
  }
  c.restore();
}
