const root = new URL('.', import.meta.url);
const bundled = window.TRY_OTHERWISE_ASSETS;
const [plan, glyphData, fragment] = bundled ? [bundled.plan, bundled.glyphs, bundled.fragment] : await Promise.all([
  fetch(new URL('plan.json', root)).then(r=>r.json()),
  fetch(new URL('glyphs.json', root)).then(r=>r.json()),
  fetch(new URL('sculpture.frag', root)).then(r=>r.text()),
]);
const query = new URLSearchParams(location.search);
const W = Number(query.get('width') || plan.video.width), H = Math.round(W * 9 / 16);
const renderScale = Number(query.get('quality') || 1);
const canvas = document.getElementById('film'); canvas.width=W; canvas.height=H;
const ctx=canvas.getContext('2d',{alpha:false});
const surface=document.createElement('canvas'); surface.width=W; surface.height=H;
const sc=surface.getContext('2d',{alpha:false});
const typeCanvas=document.createElement('canvas'); typeCanvas.width=W; typeCanvas.height=H;
const tc=typeCanvas.getContext('2d');
const paths=Object.fromEntries(Object.entries(glyphData.glyphs).map(([k,v])=>[k,new Path2D(v.path)]));
const E=Object.fromEntries(plan.events.map(e=>[e.id,e.at]));
const TAU=Math.PI*2, ink='#101513', paper='#eeece4', acid='#d3ef30';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,u)=>a+(b-a)*u;
const smooth=(x)=>{x=clamp(x);return x*x*(3-2*x);};
const ease=(x)=>1-Math.pow(1-clamp(x),3);
const range=(t,a,b)=>clamp((t-a)/(b-a));
const pulse=(t,a,b,c)=>smooth(range(t,a,b))*(1-smooth(range(t,b,c)));
const noise=(x)=>Math.sin(x*1.37+0.4)*0.57+Math.sin(x*3.11+1.7)*0.29+Math.sin(x*7.9)*0.14;
const grain=document.createElement('canvas');grain.width=256;grain.height=256;
const gc=grain.getContext('2d'),gi=gc.createImageData(256,256);
let seed=296913;
for(let i=0;i<gi.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=seed>>>24;gi.data.set([v,v,v,255],i);}gc.putImageData(gi,0,0);
let shader,glCanvas,p5instance;
let shaderState={time:0,mode:0,morph:0,scale:1.25,twist:0,explode:0,paper:0};
const vert=`attribute vec3 aPosition; uniform mat4 uModelViewMatrix; uniform mat4 uProjectionMatrix; void main(){gl_Position=uProjectionMatrix*uModelViewMatrix*vec4(aPosition,1.0);}`;
await new Promise(resolve=>{
  p5instance=new p5(p=>{
    p.setup=()=>{
      p.pixelDensity(1);
      p.setAttributes({alpha:false,antialias:false,preserveDrawingBuffer:true});
      const c=p.createCanvas(Math.round(W*renderScale),Math.round(H*renderScale),p.WEBGL);
      glCanvas=c.elt;shader=p.createShader(vert,fragment);p.noStroke();p.noLoop();resolve();
    };
    p.draw=()=>{
      p.shader(shader);
      shader.setUniform('uResolution',[p.width,p.height]);
      for(const [key,uniform] of Object.entries({time:'uTime',mode:'uMode',morph:'uMorph',scale:'uScale',twist:'uTwist',explode:'uExplode',paper:'uPaper'}))shader.setUniform(uniform,shaderState[key]);
      p.rect(-p.width/2,-p.height/2,p.width,p.height);
    };
  },'engine');
});
function frameSetup(c){c.setTransform(W/1920,0,0,H/1080,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';}
function fill(c,color){c.fillStyle=color;c.fillRect(0,0,1920,1080);}
function texture(c,strength=.038){c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=strength;c.globalCompositeOperation='soft-light';c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,W,H);c.restore();}
function square(c,x,y,size,r=0,angle=0,stroke=ink,width=2,fillColor=null){
  c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.roundRect(-size/2,-size/2,size,size,r);
  if(fillColor){c.fillStyle=fillColor;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}c.restore();
}
function drawGlyph(c,char,x,baseline,size,color,outline=0){
  const path=paths[char];if(!path)return;
  c.save();c.translate(x,baseline);c.scale(size/glyphData.unitsPerEm,-size/glyphData.unitsPerEm);
  if(outline){c.lineWidth=outline*glyphData.unitsPerEm/size;c.strokeStyle=color;c.stroke(path);}else{c.fillStyle=color;c.fill(path);}c.restore();
}
function glyphLine(c,text,x,baseline,size,color,spacing=0,outline=0){
  for(const ch of text){drawGlyph(c,ch,x,baseline,size,color,outline);x+=size*(glyphData.glyphs[ch]?.advance||1000)/1000+spacing;}
}
function copySource(c,source){c.drawImage(source,0,0,source.width,source.height,0,0,1920,1080);}
function shear(c,source,t,amount,{echo=true}={}){
  const rows=135, rowH=1080/rows;
  c.save();
  for(let i=0;i<rows;i++){
    const y=i*rowH, env=.45+.55*Math.sin((i/rows)*Math.PI);
    const dx=noise(i*.065+t*.9)*amount*390*env;
    const sy=y/1080*source.height,sh=(rowH+.3)/1080*source.height;
    c.drawImage(source,0,sy,source.width,sh,dx,y,1920,rowH+.4);
    if(echo&&amount>.1){
      c.globalAlpha=.13*amount;
      for(let k=1;k<4;k++)c.drawImage(source,0,sy,source.width,sh,dx-k*amount*(32+30*noise(i*.11)),y,1920,rowH+.4);
      c.globalAlpha=1;
    }
  }
  c.restore();
}
async function sculpture(t,overrides={}){
  const p={time:t,mode:0,morph:mix(0,1.2,smooth(range(t,E.volume,E.encoding))),scale:1.3,twist:mix(0,1.2,smooth(range(t,E.volume,E.unfold+1))),explode:0,paper:0,...overrides};
  shaderState=p; await p5instance.redraw();
  frameSetup(sc);copySource(sc,glCanvas);return surface;
}
function grid(t){
  fill(ctx,paper);
  const depart=ease(range(t,E.depart-.55,E.depart+.40));
  const spread=smooth(range(t,0,.9));
  const cx=960,cy=540,step=182,size=96;
  for(let row=-2;row<=2;row++)for(let col=-4;col<=4;col++){
    if(!row&&!col)continue;
    const delay=(Math.abs(col)+Math.abs(row))*.04;
    const appear=.65+.35*smooth(range(t,delay,delay+.5));
    const distance=Math.hypot(col,row);
    const bend=depart*Math.exp(-distance*.35);
    ctx.globalAlpha=appear*mix(.34,.17,depart);
    square(ctx,cx+col*step+Math.sin(row*.9)*bend*150,cy+row*step+Math.sin(col*.6)*bend*75,size,0,bend*.18,ink,1.6);
  }
  ctx.globalAlpha=1;
  const hesitation=7*Math.sin(t*8)*pulse(t,.65,1.05,1.7);
  const jump=-130*Math.sin(Math.PI*depart),x=cx+depart*160+hesitation,y=cy+jump;
  if(t>2.1){ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx,cy);ctx.bezierCurveTo(cx+60,cy-170,x-35,y-80,x,y);ctx.stroke();}
  square(ctx,x,y,mix(96,152,depart),mix(0,28,depart),-depart*.28,ink,3,acid);
}
function attempt(t){
  frameSetup(sc);fill(sc,paper);
  const a=range(t,E.depart,E.volume);
  const x=960+Math.sin(a*Math.PI*1.1)*280,y=540-Math.sin(a*Math.PI)*240;
  for(let i=0;i<28;i++){
    const u=i/28,xx=mix(820,x,u),yy=540-240*Math.sin(u*a*Math.PI);
    sc.globalAlpha=(1-u)*.2; square(sc,xx,yy,144+u*130,24+u*40,u*.45,ink,1.8);
  }
  sc.globalAlpha=1;square(sc,x,y,144+a*280,24+a*70,a*.6,null,0,acid);
  fill(ctx,paper);shear(ctx,surface,t,pulse(t,2.6,2.9,3.25)*.7);
  if(t>=2.95){
    frameSetup(tc);tc.clearRect(0,0,1920,1080);
    const v=ease(range(t,2.95,3.15));
    glyphLine(tc,'试试',420,750,500,ink,25);drawGlyph(tc,'。',1480,750,240,ink);
    ctx.save();ctx.globalAlpha=v;
    if(t<3.15)shear(ctx,typeCanvas,t,(1-v)*.5,{echo:false});else copySource(ctx,typeCanvas);
    ctx.restore();
  }
}
function trace(c,t,amount,color=acid){
  c.save();c.strokeStyle=color;c.lineWidth=3;c.lineCap='round';c.beginPath();
  for(let i=0;i<=180;i++){
    const a=i/180*TAU*amount;
    const r=332+Math.sin(a*4+t*.4)*40;
    const x=960+r*Math.cos(a),y=540+r*.83*Math.sin(a);
    if(!i)c.moveTo(x,y);else c.lineTo(x,y);
  }c.stroke();c.restore();
}
function finish(t){
  fill(ctx,acid);
  const arrival=ease(range(t,E.word,E.word+.5));
  frameSetup(tc);tc.clearRect(0,0,1920,1080);
  glyphLine(tc,'越界',175,792,580,ink,44);drawGlyph(tc,'。',1415,792,260,ink);
  if(t<E.word+.5)shear(ctx,typeCanvas,t,(1-arrival)*.8,{echo:false});else copySource(ctx,typeCanvas);
  const freedom=smooth(range(t,E.word+.2,E.resolve+.5));
  ctx.save();ctx.strokeStyle=paper;ctx.lineWidth=22;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
  const startX=1560,startY=115,endX=1930,endY=810;
  for(let i=0;i<=150;i++){
    const u=i/150*freedom;
    const a=-Math.PI*.65+u*TAU*1.18;
    const r=90+u*285;
    const x=1480+Math.cos(a)*r+(u*u)*190,y=385+Math.sin(a)*r*.7;
    if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }ctx.stroke();ctx.restore();
  if(t>=E.resolve){
    ctx.save();ctx.globalAlpha=smooth(range(t,E.resolve,E.resolve+.4));ctx.fillStyle=ink;
    ctx.font='500 46px "Arial",sans-serif';ctx.textBaseline='alphabetic';ctx.fillText('motion-skills',192,955);
    ctx.restore();
  }
}
async function renderAt(seconds){
  const t=clamp(seconds,0,plan.video.duration-1/plan.video.fps);frameSetup(ctx);
  if(t<E.depart)grid(t);
  else if(t<E.volume)attempt(t);
  else if(t<E.encoding){
    const opening=range(t,E.volume,E.unfold),growth=range(t,E.unfold,E.encoding);
    const img=await sculpture(t,{morph:mix(0,1.15,smooth(range(t,E.volume,E.encoding))),scale:mix(1.3,1.5,smooth(growth)),twist:mix(0,1.8,smooth(growth)),paper:0});
    copySource(ctx,img);
    if(t<4.45){ctx.save();ctx.globalAlpha=(1-smooth(range(t,4,4.45)))*.85;trace(ctx,t,1,acid);ctx.restore();}
    if(t>=7.2&&t<7.9){ctx.save();ctx.globalAlpha=pulse(t,7.2,7.32,7.9)*.35;trace(ctx,t,1,paper);ctx.restore();}
  } else if(t<E.shear){
    const cuts=[9.6,10.12,10.50,11.14,11.48,12.16,12.52,12.8];
    const modes=[1,0,3,2,0,1,2],i=cuts.findIndex((x,i)=>i<cuts.length-1&&t>=x&&t<cuts[i+1]);
    copySource(ctx,await sculpture(t,{mode:modes[Math.max(i,0)],morph:1.12,twist:1.8,scale:[1.5,1.8,1.45,1.55,1.9,1.55,1.6][Math.max(i,0)],paper:0}));
  } else if(t<E.bloom){
    const surge=pulse(t,E.shear,E.shear+.6,E.shear+1.6)+.85*pulse(t,14.45,14.9,15.8);
    const img=await sculpture(t,{mode:t<14.45?0:2,morph:mix(1.12,1.92,smooth(range(t,E.shear,E.bloom))),scale:1.55,twist:2.2,explode:surge*.22,paper:0});
    fill(ctx,ink);shear(ctx,img,t,surge*.95);
  } else if(t<E.panels){
    copySource(ctx,await sculpture(t,{mode:0,morph:2,scale:mix(1.86,1.56,smooth(range(t,E.bloom,E.panels))),twist:2.4,paper:1}));
  } else if(t<E.pullback){
    fill(ctx,paper);
    const enter=smooth(range(t,E.panels,E.panels+.28));
    for(let i=0;i<3;i++){
      const img=await sculpture(t,{mode:[0,1,3][i],morph:2,scale:1.42,twist:2.4,paper:i===1?1:0});
      const x=i*640;
      ctx.save();ctx.beginPath();ctx.rect(x,0,640,1080);ctx.clip();
      ctx.drawImage(img,0,0,W,H,x-640,0,1920,1080);ctx.restore();
    }
    ctx.fillStyle=acid;ctx.fillRect(637,0,6,1080);ctx.fillRect(1277,0,6,1080);
  } else if(t<E.word){
    const q=smooth(range(t,E.pullback,E.word));
    copySource(ctx,await sculpture(t,{mode:0,morph:mix(2,1.55,q),scale:mix(1.55,.78,q),twist:2.0,paper:0}));
    ctx.save();ctx.globalAlpha=q;trace(ctx,t,mix(.05,.97,q),acid);ctx.restore();
  } else finish(t);
  texture(ctx);ctx.setTransform(1,0,0,1,0,0);
  window.__renderTime=t;
  return t;
}
window.renderAt=renderAt;
window.getRenderInfo=()=>{const gl=p5instance._renderer.GL,ext=gl.getExtension('WEBGL_debug_renderer_info');return {p5:p5.VERSION,width:W,height:H,shaderWidth:glCanvas.width,shaderHeight:glCanvas.height,glRenderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};};
window.__ready=true;
await renderAt(0);
if(!query.has('export')){
  let paused=false,start=performance.now(),offset=0;
  document.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();paused=!paused;if(paused)offset=(performance.now()-start)/1000;else start=performance.now()-offset*1000;}if(e.key.toLowerCase()==='r'){start=performance.now();offset=0;}});
  async function loop(){if(!paused)await renderAt(((performance.now()-start)/1000)%26);requestAnimationFrame(loop);}requestAnimationFrame(loop);
}
