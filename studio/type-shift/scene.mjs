import { TYPE_FIELD_GLSL, outlineEchoes } from '../../skills/soft-type-reveals/scripts/type-field.mjs';
import { createTextFieldRenderer } from '../../skills/soft-type-reveals/scripts/local-text-field.mjs';

// An original film, evaluated only from its shared plan and explicit seconds.
// Glyph paths are shaped once from licensed fonts; no runtime font download.
const assets=window.TYPE_SHIFT_ASSETS;
const [plan,glyphs]=assets?[assets.plan,assets.glyphs]:await Promise.all([
  fetch('./plan.json').then(r=>r.json()),fetch('./glyphs.json').then(r=>r.json())]);
const params=new URLSearchParams(location.search);
const W=Number(params.get('width')||1920),H=Math.round(W*9/16),S=W/1920;
const film=document.getElementById('film');film.width=W;film.height=H;
const ctx=film.getContext('2d',{alpha:false});
const P=plan.palette,ev=Object.fromEntries(plan.events.map(e=>[e.id,e.at]));
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const quint=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10);};
const mix=(a,b,t)=>a+(b-a)*t;
const pulse=(t,a,b)=>Math.sin(Math.PI*clamp((t-a)/(b-a)))**2;
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
const paths=new Map(Object.entries(glyphs.words).map(([k,v])=>[k,new Path2D(v.path)]));
function surface(width=W,height=H){const c=document.createElement('canvas');c.width=width;c.height=height;return c;}
const source=surface(),sx=source.getContext('2d'),target=surface(),tx=target.getContext('2d');
function reset(c,bg=null){c.setTransform(S,0,0,S,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,1920,1080);if(bg){c.fillStyle=bg;c.fillRect(0,0,1920,1080);}}
function wordPath(key,x,y,w,h){const b=glyphs.words[key].bounds,kx=w/(b[2]-b[0]),ky=h/(b[3]-b[1]);const p=new Path2D();p.addPath(paths.get(key),new DOMMatrix([kx,0,0,-ky,x-b[0]*kx,y+b[3]*ky]));return p;}
function word(c,key,x,y,w,h,{fill=P.ink,stroke=null,line=2,alpha=1}={}){c.save();c.globalAlpha*=alpha;const p=wordPath(key,x,y,w,h);if(fill){c.fillStyle=fill;c.fill(p);}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke(p);}c.restore();}
function centered(c,key,cx,cy,w,h,options={}){word(c,key,cx-w/2,cy-h/2,w,h,options);}
function copy(c){ctx.drawImage(c,0,0,1920,1080);}

// Exact squared Euclidean distance, separable lower-envelope algorithm.
// This initialization creates signed glyph fields; it is not a fluid solver.
function edt(mask,w,h,targetValue){
  const tmp=new Float32Array(w*h),out=new Float32Array(w*h),nmax=Math.max(w,h);
  const f=new Float64Array(nmax),d=new Float64Array(nmax),v=new Int32Array(nmax),z=new Float64Array(nmax+1);
  function pass(n){let k=0;v[0]=0;z[0]=-Infinity;z[1]=Infinity;for(let q=1;q<n;q++){let s;do{s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);if(s<=z[k])k--;else break;}while(k>=0);if(k<0){k=0;v[0]=q;z[0]=-Infinity;z[1]=Infinity;}else{k++;v[k]=q;z[k]=s;z[k+1]=Infinity;}}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])**2+f[v[k]];}}
  for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=mask[y*w+x]===targetValue?0:1e12;pass(h);for(let y=0;y<h;y++)tmp[y*w+x]=d[y];}
  for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=tmp[y*w+x];pass(w);for(let x=0;x<w;x++)out[y*w+x]=d[x];}return out;
}
function softenField(a,w,h){const weights=[.00443,.05401,.24204,.39905,.24204,.05401,.00443],b=new Float32Array(a.length),c=new Float32Array(a.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let k=-3;k<=3;k++)v+=a[y*w+Math.min(w-1,Math.max(0,x+k))]*weights[k+3];b[y*w+x]=v;}for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let k=-3;k<=3;k++)v+=b[Math.min(h-1,Math.max(0,y+k))*w+x]*weights[k+3];c[y*w+x]=v;}return c;}
function distanceField(key,x,y,w,h){const sw=960,sh=540,c=surface(sw,sh),c2=c.getContext('2d',{willReadFrequently:true});c2.scale(.5,.5);word(c2,key,x,y,w,h,{fill:'#fff'});const rgba=c2.getImageData(0,0,sw,sh).data,m=new Uint8Array(sw*sh);for(let i=0;i<m.length;i++)m[i]=rgba[i*4+3]>127?1:0;const inside=edt(m,sw,sh,0),outside=edt(m,sw,sh,1),sd=new Float32Array(m.length);for(let i=0;i<sd.length;i++)sd[i]=(Math.sqrt(inside[i])-Math.sqrt(outside[i]))*2;return {data:softenField(sd,sw,sh),width:sw,height:sh};}
const fields={shape:distanceField('archivo:SHAPE',160,330,1600,420),type:distanceField('archivo:TYPE',160,300,1600,470)};

const glass=surface(),gl=glass.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,depth:false});
if(!gl)throw new Error('WebGL2 is required to render TYPE / SHIFT.');
if(!gl.getExtension('OES_texture_float_linear'))throw new Error('Float texture interpolation is required.');
const vertex=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const fragment=`#version 300 es
precision highp float;
uniform sampler2D uSource,uDistance,uAtlas;
uniform vec2 uResolution;
uniform vec3 uBg,uFg,uAccent;
uniform vec4 uView;
uniform float uTime,uAmount,uProgress,uPhase;
uniform int uMode;
out vec4 color;
${TYPE_FIELD_GLSL}
const vec2 stageSize=vec2(1920.,1080.);
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
vec4 imageAt(vec2 p){if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,stageSize)))return vec4(uBg,1.);return texture(uSource,p/stageSize);}
float sdf(vec2 p){if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,stageSize)))return -1000.;return texture(uDistance,p/stageSize).r;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uResolution.y-gl_FragCoord.y)*stageSize/uResolution;
 if(uMode==1){
   float cx=mix(-300.,2220.,uProgress);
   vec2 q=mtLens(p,vec2(cx,540.),510.,.43*uAmount);
   q=mtRibs(q,vec2(cx-390.,-60.),vec2(780.,1200.),95.,74.,42.*uAmount,uTime*1.35);
   vec3 c=imageAt(q).rgb;
   float rim=(1.-smoothstep(0.,2.2,abs(p.x-cx+390.)))*(1.-smoothstep(520.,590.,abs(p.y-540.)));
   c=mix(c,uAccent,.15*rim*uAmount);color=vec4(c,1.);return;
 }
 if(uMode==2){vec2 q=mtBands(p,0.,34.,uAmount,uTime,5.1,7.);color=imageAt(q);return;}
 if(uMode==3){
   float noise=sin(p.x*.017+uTime*.8)*sin(p.y*.021-uTime*.6)+.5*sin(p.x*.041-p.y*.013+uTime);
   float d=sdf(p)+uAmount+noise*min(11.,abs(uAmount)*.19);
   float aa=1.25*1920./uResolution.x;
   float edge=smoothstep(-aa,aa,d);
   vec3 c=mix(uBg,uFg,edge);
   float halo=(1.-smoothstep(1.5,4.5,abs(d+11.)))*min(1.,abs(uAmount)/35.);
   c=mix(c,uAccent,.72*halo);
   color=vec4(c,1.);return;
 }
 if(uMode==4){
   vec2 q=(p-vec2(960.,540.))/uView.x+uView.yz;
   float d=sdf(q);float aa=1.4*1920./uResolution.x/uView.x;
   if(d < -aa){float shadow=.16*exp(-abs(d)/18.);color=vec4(uBg*(1.-shadow),1.);return;}
   float e=5.0;
   vec2 g=vec2(sdf(q+vec2(e,0.))-sdf(q-vec2(e,0.)),sdf(q+vec2(0.,e))-sdf(q-vec2(0.,e)))/(2.*e);
   float bevel=36.;float cd=clamp(d,0.,bevel);
   float slope=(bevel-cd)/sqrt(max(.8,bevel*bevel-(bevel-cd)*(bevel-cd)));
   vec2 wave=vec2(sin(q.y*.009+uTime),cos(q.x*.008-uTime*.7))*.12*smoothstep(2.,18.,d);
   vec3 n=normalize(vec3(-g*slope+wave,1.));
   vec3 r=reflect(vec3(.06,-.15,-1.),n);
   float v=r.y*.76+r.x*.29+sin(uTime*.8)*.16;
   float broad=smoothstep(-.58,-.1,v)*(1.-smoothstep(.14,.27,v));
   float strip=exp(-pow((v-.48)/.07,2.));
   float side=exp(-pow((r.x+.58)/.12,2.));
   vec3 metal=vec3(.085,.09,.105)+broad*vec3(.89,.91,.95)+strip*vec3(.85,.9,1.)+side*vec3(.35,.31,.76);
   metal+=pow(1.-max(n.z,0.),3.)*uAccent*.42;
   metal*=.84+.16*smoothstep(-.7,.5,r.x);
   color=vec4(mix(uBg,clamp(metal,0.,1.),smoothstep(-aa,aa,d)),1.);return;
 }
 if(uMode==5){
   float k=uProgress;
   float pitch=mix(45.,14.,smoothstep(0.,.72,k));vec2 cell=vec2(pitch,pitch*.78);
   vec2 ip=floor(p/cell),lp=fract(p/cell);
   float drift=sin(ip.y*.21+uTime*2.1)*14.*sin(3.14159265*k);
   vec2 center=(ip+.5)*cell+vec2(drift,0.);
   float cover=smoothstep(-2.,2.,sdf(center));
   float dotMask=1.-smoothstep(.29,.35,length((lp-.5)*vec2(1.,.78)));
   float id=floor(hash(ip)*4.);
   float letter=texture(uAtlas,vec2((id+lp.x)/4.,lp.y)).a;
   float mark=mix(letter,dotMask,smoothstep(.2,.5,k));
   float grain=cover*mark;
   float solid=smoothstep(-1.4,1.4,sdf(p));
   float mask=mix(grain,solid,smoothstep(.72,.96,k));
   vec3 c=mix(uBg,uFg,mask);
   float select=step(.91,hash(ip+17.))*cover*(1.-smoothstep(.65,.92,k));
   c=mix(c,uAccent,select*mark*.85);color=vec4(c,1.);return;
 }
 color=imageAt(p);
}`;
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.useProgram(program);
const loc=Object.fromEntries(['Source','Distance','Atlas','Resolution','Bg','Fg','Accent','View','Time','Amount','Progress','Phase','Mode'].map(k=>[k,gl.getUniformLocation(program,'u'+k)]));
function texture(unit,float=false){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
const sourceTexture=texture(0),fieldTextures={};
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
for(const [name,f]of Object.entries(fields)){const tex=texture(1,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,f.width,f.height,0,gl.RED,gl.FLOAT,f.data);fieldTextures[name]=tex;}
const atlas=surface(512,128),ax=atlas.getContext('2d');
for(let i=0;i<4;i++)word(ax,'archivo:'+('TYPE'[i]),i*128+20,18,88,92,{fill:'#fff'});
const atlasTexture=texture(2);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
gl.uniform1i(loc.Source,0);gl.uniform1i(loc.Distance,1);gl.uniform1i(loc.Atlas,2);
function effect(mode,t,{amount=0,progress=0,field='shape',bg=P.paper,fg=P.ink,accent=P.acid,view=[1,960,540,0],upload=false}={}){
 gl.useProgram(program);gl.bindVertexArray(vao);gl.viewport(0,0,W,H);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sourceTexture);if(upload)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fieldTextures[field]);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,atlasTexture);
 gl.uniform2f(loc.Resolution,W,H);gl.uniform1i(loc.Mode,mode);gl.uniform1f(loc.Time,t);gl.uniform1f(loc.Amount,amount);gl.uniform1f(loc.Progress,progress);gl.uniform4fv(loc.View,view);gl.uniform3fv(loc.Bg,rgb(bg));gl.uniform3fv(loc.Fg,rgb(fg));gl.uniform3fv(loc.Accent,rgb(accent));gl.drawArrays(gl.TRIANGLES,0,3);copy(glass);
}
const resolveCanvas=surface(),resolve=createTextFieldRenderer(resolveCanvas,{layoutSize:[1920,1080]});
reset(sx);word(sx,'archivo:SHIFT',160,330,1600,420,{fill:P.paper});
reset(tx);word(tx,'archivo:SHAPE',160,330,1600,420,{fill:P.acid});resolve.setSources(source,target);

function grid(c,t,dark=false,zoom=1){
 const zp=clamp((zoom-1)/(1600/680-1));const drift=Math.sin(t*.7)*42;
 c.save();c.translate(960,540);c.scale(zoom,zoom);c.translate(-mix(960,520+drift,zp),-mix(540,530,zp));
 for(let row=-2;row<6;row++)for(let col=-2;col<5;col++){
   const x=180+col*760+Math.sin(t*.7+row*.9)*42;
   const y=430+row*244;
   const selected=row===0&&col===0;
   word(c,'archivo:TYPE',x,y,680,200,{fill:selected?(dark?P.acid:(zoom>1.65?P.ink:P.violet)):(row%2===0?(dark?P.paper:P.ink):null),stroke:row%2!==0?(dark?'#c5c2d2':'#77747e'):null,line:2.1});
 }c.restore();
}
function open(t){
 reset(ctx,P.paper);
 word(ctx,'archivo:TYPE',160,300,1600,470,{fill:null,stroke:'#c3c0b7',line:2});
 const g=glyphs.words['archivo:TYPE'];let x=160;
 const spans=g.glyphs.map(v=>v.advance),sum=spans.reduce((a,b)=>a+b,0);
 for(let i=0;i<4;i++){
   const width=spans[i]/sum*1600;
   const p=quint((t-i*.055+.29)/.8);
   ctx.save();ctx.beginPath();ctx.rect(x-8,300+(1-p)*470,width+18,470*p+3);ctx.clip();
   word(ctx,'archivo:'+('TYPE'[i]),x,300,width-13,470,{fill:i===3&&t<.62?P.violet:P.ink});ctx.restore();x+=width;
 }
}
function elastic(t){
 if(t>=3.2){reset(ctx,P.paper);grid(ctx,t,false,mix(1600/680,1,quint((t-3.2)/1.25)));return;}
 reset(ctx,P.paper);const p=(t-ev.stretch)/(3.2-ev.stretch),e=Math.sin(Math.PI*clamp(p))**2;
 const g=glyphs.words['archivo:TYPE'];const weights=g.glyphs.map((v,i)=>v.advance*(1+.57*Math.sin(p*Math.PI*2-i*1.2)*e));const total=weights.reduce((a,b)=>a+b,0);
 let x=160;for(let i=0;i<4;i++){const w=weights[i]/total*1600;const h=470+e*95*Math.sin(p*Math.PI*2+i*.8);word(ctx,'archivo:'+('TYPE'[i]),x,770-h,w-13,h,{fill:i===1?P.violet:P.ink});x+=w;}
}
function lattice(t){reset(ctx,P.paper);grid(ctx,t,false,mix(1600/680,1,quint((t-3.2)/1.25)));}
function lens(t){reset(ctx,P.ink);reset(sx,P.ink);grid(sx,t,true,1);const p=(t-ev.refract)/(ev.serif-ev.refract);effect(1,t,{amount:pulse(p,0,1)**.4,progress:quint(p),upload:true,bg:P.ink,accent:P.violet});}
function italic(t){reset(ctx,P.violet);reset(sx,P.violet);word(sx,'serif:shift',230,190,1460,700,{fill:P.paper});const enter=1-smooth((t-ev.serif)/.7),exit=smooth((t-9.6)/.4);effect(2,t,{amount:150*enter+270*exit,upload:true,bg:P.violet});}
function replace(t){reset(ctx,P.ink);resolve.draw({mode:'resolve',progress:smooth((t-ev.pixel-.2)/1.3),region:[120,270,1680,540],cellSize:[18,18],direction:'right',seed:29,accent:rgb(P.violet),edgeWidth:.13});copy(resolveCanvas);}
function ink(t){reset(ctx,P.paper);const p=clamp((t-ev.pool)/2.2),grow=Math.sin(Math.PI*smooth(p))**2;if(p>=1){word(ctx,'archivo:SHAPE',160,330,1600,420,{fill:P.ink});return;}effect(3,t,{amount:grow*58,field:'shape',bg:P.paper,fg:P.ink,accent:P.violet});}
function metal(t){const p=(t-ev.light)/(ev.echo-ev.light),k=pulse(p,0,1);const z=1+1.65*k;effect(4,t,{field:'shape',bg:P.ink,accent:P.acid,view:[z,mix(960,465,k),540,0]});}
function echoPose(t){const p=clamp((t-ev.echo)/(ev.sample-ev.echo));return {x:mix(430,1280,smooth(p)),y:590-245*Math.sin(Math.PI*p),angle:-.24+.48*p,w:480+160*Math.sin(Math.PI*p),h:440+100*Math.sin(Math.PI*p)};}
function echoes(t){reset(ctx,P.paper);for(const layer of outlineEchoes(t,echoPose,{count:17,delay:.045,decay:.94,since:ev.echo})){const p=layer.pose;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);centered(ctx,'serif:Aa',0,0,p.w,p.h,{fill:layer.outline?null:P.ink,stroke:layer.outline?P.violet:null,line:2.2,alpha:layer.opacity});ctx.restore();}}
function sampled(t){reset(ctx,P.violet);effect(5,t,{field:'type',progress:clamp((t-ev.sample)/2.85),bg:P.violet,fg:P.paper,accent:P.acid});}
function coda(t){
 const q=t-ev.drive;
 if(q<.75){reset(ctx,P.ink);const e=Math.sin(Math.PI*q/.75);word(ctx,'archivo:TYPE',130,300-e*70,1660,470+e*140,{fill:P.acid});}
 else if(q<1.5){reset(ctx,P.paper);word(ctx,'archivo:TYPE',160,300,1600,470,{fill:P.ink});ctx.save();ctx.beginPath();ctx.rect(1920*smooth((q-.75)/.75)-560,0,560,1080);ctx.clip();ctx.fillStyle=P.ink;ctx.fillRect(0,0,1920,1080);word(ctx,'archivo:TYPE',160,300,1600,470,{fill:P.paper});ctx.restore();}
 else if(q<2.25){reset(ctx,P.ink);const e=Math.sin(Math.PI*(q-1.5)/.75);for(let i=7;i>=1;i--)word(ctx,'archivo:TYPE',160-i*e*18,300+i*e*16,1600,470,{fill:null,stroke:i%2?P.violet:P.paper,line:1.8,alpha:.55});word(ctx,'archivo:TYPE',160,300,1600,470,{fill:P.paper});}
 else{reset(ctx,P.violet);reset(sx,P.violet);word(sx,'archivo:TYPE',160,220,1600,640,{fill:P.paper});effect(1,t,{amount:Math.sin(Math.PI*clamp((q-2.25)/1)),progress:clamp((q-2.25)/1),upload:true,bg:P.violet,accent:P.acid});}
}
function title(t){
 reset(ctx,P.paper);const enter=quint((t-ev.title)/1.1),settle=1+.08*(1-enter);
 ctx.save();ctx.translate(960,540);ctx.scale(settle,settle);ctx.translate(-960,-540);
 ctx.save();ctx.beginPath();ctx.rect(0,0,1920,210+370*enter);ctx.clip();word(ctx,'archivo:TYPE',145,180,1510,360,{fill:P.ink});ctx.restore();
 const p=quint((t-ev.title-.25)/1.25);ctx.save();ctx.beginPath();ctx.rect(240,510+(1-p)*380,1550,400*p);ctx.clip();word(ctx,'serif:shift',440,510,1270,380,{fill:P.violet});ctx.restore();ctx.restore();
 if(t>=ev.signature){word(ctx,'archivo:motion-skills',145,950,380,40,{fill:P.ink,alpha:smooth((t-ev.signature)/.5)});}
}

window.renderAt=async seconds=>{
 const t=Math.min(plan.video.duration-1/plan.video.fps,Math.max(0,seconds));
 ctx.setTransform(S,0,0,S,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 if(t<1.5)open(t);else if(t<3.75)elastic(t);else if(t<5.5)lattice(t);else if(t<8)lens(t);else if(t<10)italic(t);else if(t<12.5)replace(t);else if(t<15.25)ink(t);else if(t<18.5)metal(t);else if(t<20.25)echoes(t);else if(t<23.25)sampled(t);else if(t<26.5)coda(t);else title(t);
 const err=gl.getError();if(err!==gl.NO_ERROR)throw new Error('WebGL error '+err);
 window.__time=t;
};
window.getRenderInfo=()=>({title:plan.title,width:W,height:H,duration:plan.video.duration,fonts:Object.values(glyphs.fonts).map(x=>x.name),renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER),webgl:gl.getParameter(gl.VERSION),seed:29,externalDependencies:0});
await window.renderAt(0);window.__ready=true;
if(params.has('export'))document.body.classList.add('export');
else{
 let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,start=performance.now(),held=0;
 const button=document.getElementById('play');
 function toggle(){if(playing){held=(performance.now()-start)/1000%32;playing=false;}else{start=performance.now()-held*1000;playing=true;}button.textContent=playing?'Pause · Space':'Play · Space';}
 button.onclick=toggle;window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();toggle();}if(e.code==='KeyR'){start=performance.now();held=0;}});
 if(!playing){held=30;await window.renderAt(held);button.textContent='Play · Space';}
 async function tick(){if(playing)await window.renderAt((performance.now()-start)/1000%32);requestAnimationFrame(tick);}requestAnimationFrame(tick);
}
