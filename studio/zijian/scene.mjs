import {TYPE_FIELD_GLSL, disturbanceEnvelope, outlineEchoes} from '/skills/soft-type-reveals/scripts/type-field.mjs';

const [plan,vector]=await Promise.all(['plan.json','glyphs.json'].map(x=>fetch(x).then(r=>r.json())));
const canvas=document.querySelector('#film');
const W=Number(new URLSearchParams(location.search).get('width'))||1920;
const H=Math.round(W*9/16); canvas.width=W; canvas.height=H;
const ctx=canvas.getContext('2d',{alpha:false});
const surface=document.createElement('canvas'); surface.width=W;surface.height=H;
const gl=surface.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
if(!gl)throw Error('WebGL2 is required');
const paths=Object.fromEntries(Object.entries(vector.glyphs).map(([k,v])=>[k,new Path2D(v)]));
const PAPER='#ede9e0',INK='#151515',BLUE='#1647ef';
const rgb=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const ease=x=>1-Math.pow(1-clamp(x),3);
const mix=(a,b,p)=>a+(b-a)*p;
const shaderSource=`#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform sampler2D uGlyph;
uniform sampler2D uMini;
uniform float uTime,uProgress,uAmount,uScale;
uniform int uMode;
uniform vec3 uBg,uFg;
out vec4 color;
${TYPE_FIELD_GLSL}
float random(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float dist(vec2 p){
 vec2 uv=p/uScale+.5;
 if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))return -.078125;
 return (texture(uGlyph,uv).r-.5)*.15625*uScale;
}
float glyph(vec2 p){float d=dist(p);float aa=max(fwidth(d),.00042);return smoothstep(-aa,aa,d);}
void main(){
 vec2 p=(vec2(gl_FragCoord.x,uResolution.y-gl_FragCoord.y)-uResolution*.5)/uResolution.y;
 vec2 q=p;
 float e=uAmount;
 vec3 bg=uBg,fg=uFg;
 float mask=0.;
 if(uMode==0){
   q=mtLens(p,vec2(0,.045),.205,-.35*e);
   mask=glyph(q);
 }else if(uMode==2){
   vec2 c=vec2(mix(-.24,.24,uProgress),.085*sin(uProgress*6.283));
   q=mtLens(p,c,.30,.92*e);
   q=mtTwist(q,c,.25,.38*e);
   mask=glyph(q);
   float d=dist(q),edge=1.-smoothstep(.001,.014,abs(d));
   vec2 dx=vec2(.0018,0),dy=vec2(0,.0018);
   vec2 normal=normalize(vec2(dist(q+dx)-dist(q-dx),dist(q+dy)-dist(q-dy))+.00001);
   float light=pow(max(0.,dot(normal,normalize(vec2(-.65,-.75)))),8.);
   fg=mix(fg,vec3(.73,.82,1.),edge*light*.9*e);
 }else if(uMode==3){
   float pitch=.013;
   vec2 grid=floor(p/pitch),center=(grid+.5)*pitch;
   float coverage=glyph(center);
   vec2 cell=fract(p/pitch);
   float id=floor(random(grid)*10.);
   vec2 miniUV=vec2((cell.x+id)/10.,cell.y);
   float m=texture(uMini,miniUV).a;
   float pulse=.86+.14*sin(grid.x*.33+grid.y*.23-uTime*5.);
   float arrival=smoothstep(0.,.24,uProgress-random(grid)*.30);
   mask=max(.17*glyph(p),m*coverage*pulse*arrival);
 }else if(uMode==4){
   q=mtRibs(p,vec2(-.40,-.43),vec2(.80,.86),.07,.035,.075*e,uTime*3.);
   q.y+=sin(p.x*180.+uTime*3.)*.013*e;
   mask=glyph(q);
   fg*=.82+.18*cos(p.x*179.+uTime*3.);
 }else if(uMode==5){
   q=mtTwist(p,vec2(.015,.045),.335,2.45*e);
   mask=glyph(q);
 }else if(uMode==6){
   q=mtBands(p,-.4,.031,.23*e,uTime,9.,17.);
   mask=glyph(q);
 }else if(uMode==7){
   float boundary=mix(-.68,.68,smoothstep(0.,1.,uProgress));
   float side=step(boundary,p.x+p.y*.7);
   bg=mix(uBg,uFg,side);fg=mix(uFg,uBg,side);
   vec2 warped=mtRibs(p,vec2(-.42,-.44),vec2(.84,.88),.06,.042,.046*e,uTime*3.);
   q=mix(p,warped,side);
   mask=glyph(q);
 }else if(uMode==8){
   float d=dist(p);
   float aa=max(fwidth(d),.0006);
   float line=1.-smoothstep(.0008,.0008+aa,abs(d));
   float interior=step(.001,d)*(1.-smoothstep(.0012,.0025,abs(mod(d+.008,.016)-.008)));
   mask=max(line,interior*.7);
 }else{
   mask=glyph(p);
 }
 vec3 outColor=mix(bg,fg,clamp(mask,0.,1.));
 color=vec4(outColor,1.);
}`;

function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();
gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
in vec2 aPosition;void main(){gl_Position=vec4(aPosition,0,1);}`));
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,shaderSource));gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);
const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
const attr=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
const uniforms=Object.fromEntries(['uResolution','uGlyph','uMini','uTime','uProgress','uAmount','uScale','uMode','uBg','uFg'].map(k=>[k,gl.getUniformLocation(program,k)]));
function texture(image){const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);return tx;}
const textures={};
await Promise.all(['问','间','闷','闻','字'].map(async ch=>{const im=new Image();im.src=`dist/sdf-${ch}.png`;await im.decode();textures[ch]=texture(im);}));
const tiny=document.createElement('canvas');tiny.width=640;tiny.height=64;
const tc=tiny.getContext('2d');tc.fillStyle='white';
Array.from('问间闷闻字门口日心耳').forEach((ch,i)=>{tc.save();tc.translate(i*64+5,32+380*.054);tc.scale(.054,-.054);tc.fill(paths[ch]);tc.restore();});
const mini=texture(tiny);

function drawShader({char,mode=9,progress=0,amount=0,time=0,scale=.82,bg=PAPER,fg=INK}){
 gl.viewport(0,0,W,H);gl.useProgram(program);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[char]);gl.uniform1i(uniforms.uGlyph,0);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mini);gl.uniform1i(uniforms.uMini,1);
 gl.uniform2f(uniforms.uResolution,W,H);gl.uniform1f(uniforms.uTime,time);gl.uniform1f(uniforms.uProgress,progress);gl.uniform1f(uniforms.uAmount,amount);gl.uniform1f(uniforms.uScale,scale);gl.uniform1i(uniforms.uMode,mode);
 gl.uniform3fv(uniforms.uBg,rgb(bg));gl.uniform3fv(uniforms.uFg,rgb(fg));gl.drawArrays(gl.TRIANGLES,0,6);
 ctx.drawImage(surface,0,0);
}

// The same font coordinate system is used by all source masks and vector layers.
function letter(ch,x=960,y=540,size=885.6,{fill=INK,stroke=null,line=1.5,alpha=1,angle=0,sx=1,sy=1}={}){
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size/1000*sx,-size/1000*sy);ctx.translate(-500,-380);
 if(fill){ctx.fillStyle=fill;ctx.fill(paths[ch]);}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.lineWidth=line/(size/1000);ctx.stroke(paths[ch]);}
 ctx.restore();
}
function background(color){ctx.fillStyle=color;ctx.fillRect(0,0,1920,1080);}
function echo(ch,t,start,duration,variant=0){
 background(variant?BLUE:INK);
 const local=t-start;
 const f=(tt)=>{
   const p=clamp((tt-start)/duration),a=Math.sin(Math.PI*p);
   return {x:960+190*a*Math.sin(p*3.3),y:540-72*a,angle:variant?-.05*a:0,size:885.6*(1-.10*a)};
 };
 const layers=outlineEchoes(t,f,{count:25,delay:.023,decay:.973,since:start-.55});
 for(const l of layers){
   const p=l.pose;
   letter(ch,p.x,p.y,p.size,{fill:l.outline?null:PAPER,stroke:l.outline?PAPER:null,line:1.15,alpha:l.outline?l.opacity*.72:1,angle:p.angle});
 }
}
function wall(ch,t,start,duration,variant=0){
 const p=clamp((t-start)/duration),a=Math.sin(p*Math.PI);
 background(variant?INK:PAPER);
 const offset=70*Math.sin(p*2.2);
 if(variant){
  for(let j=-1;j<6;j++)for(let i=-1;i<9;i++){
   letter(ch,110+i*245+(j%2?offset:-offset),56+j*228,238,{fill:PAPER,alpha:.66});
  }
  letter(ch,960,540,885.6,{fill:INK,stroke:INK,line:26});
  letter(ch,960,540,885.6,{fill:BLUE,stroke:PAPER,line:1.2});
  return;
 }
 for(let j=-1;j<4;j++)for(let i=-1;i<6;i++){
  const x=205+i*375+(j%2?offset:-offset),y=100+j*338;
  letter(ch,x,y,360,{fill:null,stroke:variant?'#77776f':'#aaa79f',line:1.0,alpha:.8});
 }
 // Main glyph retains the central landmark while the surrounding field moves.
 letter(ch,960,540,885.6,{fill:variant?PAPER:BLUE});
 letter(ch,960+18*a,540-16*a,885.6,{fill:null,stroke:variant?BLUE:INK,line:1.1,alpha:.65});
}
function peak(ch,t,start,end){
 const p=clamp((t-start)/(end-start));background(PAPER);
 letter(ch,960,540,1500-60*ease(p),{fill:null,stroke:BLUE,line:4});
 letter(ch,960,540,885.6,{fill:INK});
}
function ending(t){
 background(PAPER);
 const p=clamp((t-16.4)/1.2),e=ease(p),s=mix(885.6,545,e);
 const x=mix(960,1243,e);
 letter('间',x,540,s,{fill:INK});
 // 字 is revealed by its own stroke silhouette, never by a visible panel.
 ctx.save();ctx.beginPath();ctx.rect(0,0,712*e+270*e,1080);ctx.clip();
 letter('字',mix(520,677,e),540,mix(590,545,e),{fill:INK,alpha:smooth((p-.10)/.65)});ctx.restore();
}

function render(t){
 t=clamp(t,0,20-1/60);ctx.setTransform(W/1920,0,0,H/1080,0,0);
 const shot=plan.shots.find(s=>t>=s.start&&t<s.end)||plan.shots.at(-1);
 const p=(t-shot.start)/(shot.end-shot.start);
 const e=Math.pow(Math.sin(Math.PI*clamp(p)),.85);
 if(shot.material==='outline'||shot.material==='echo'){
  if(shot.id==='peak')peak(shot.char,t,shot.start,shot.end);
  else echo(shot.char,t,shot.start,shot.end-shot.start,shot.id==='echo2');
 }else if(shot.material==='wall')wall(shot.char,t,shot.start,shot.end-shot.start,shot.id==='wall2');
 else if(t>=16.4)ending(t);
 else {
  ctx.setTransform(1,0,0,1,0,0);
  let mode=9,bg=PAPER,fg=INK,amount=e;
  if(shot.id==='question'){mode=0;amount=disturbanceEnvelope(t,{start:.6,attackEnd:1.05,releaseStart:1.25,end:2.3});}
  if(shot.material==='lens'){mode=2;fg=BLUE;}
  if(shot.material==='microtype'){mode=3;bg=INK;fg=PAPER;}
  if(shot.material==='ribs'){mode=4;bg=BLUE;fg=PAPER;}
  if(shot.material==='twist'){mode=5;bg=INK;fg=PAPER;}
  if(shot.material==='bands'){mode=6;bg=PAPER;fg=INK;}
  if(shot.material==='split'){mode=7;bg=shot.id==='recombine'?PAPER:BLUE;fg=shot.id==='recombine'?INK:PAPER;}
  drawShader({char:shot.char,mode,progress:p,amount,time:t,bg,fg});
 }
 return {time:t,shot:shot.id};
}
const debug=gl.getExtension('WEBGL_debug_renderer_info');
window.film={render,plan,canvas,backend:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
render(0);window.ready=true;
if(!new URLSearchParams(location.search).has('render')){
 let start;function tick(now){start??=now;render(((now-start)/1000)%20);requestAnimationFrame(tick)}requestAnimationFrame(tick);
}
