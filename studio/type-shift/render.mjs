import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';

const dir=path.dirname(fileURLToPath(import.meta.url));
const plan=JSON.parse(await fs.readFile(path.join(dir,'plan.json'),'utf8'));
const argv=process.argv.slice(2),arg=(k,d)=>{const i=argv.indexOf(k);return i<0?d:argv[i+1];};
const output=path.resolve(arg('--out',path.join(dir,'../../dist/type-shift')));
const width=Number(arg('--width',plan.video.width)),height=Math.round(width*9/16);
const fps=Number(arg('--fps',plan.video.fps)),start=Number(arg('--start',0)),end=Number(arg('--end',plan.video.duration));
const stills=arg('--stills','');
if(!(width>0&&width%2===0&&fps>0&&start>=0&&end>start&&end<=plan.video.duration))throw new Error('Invalid render dimensions or interval.');
const require=createRequire(import.meta.url);
let pw;try{pw=require('playwright');}catch{const runtime=createRequire(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'', 'package.json'));pw=runtime('playwright');}
await fs.mkdir(output,{recursive:true});
const helpers={};
for(const name of ['type-field.mjs','local-text-field.mjs']){
 const canonical=path.resolve(dir,'../../skills/soft-type-reveals/scripts',name);
 try{await fs.access(canonical);helpers[name]=canonical;}catch{helpers[name]=path.join(dir,name);await fs.access(helpers[name]);}
}
const server=http.createServer(async(req,res)=>{
 try{const p=new URL(req.url,'http://localhost').pathname;let f;
   if(p==='/favicon.ico'){res.writeHead(204);res.end();return;}
   if(p.startsWith('/skills/soft-type-reveals/scripts/'))f=helpers[path.basename(p)];
   else if(p.startsWith('/studio/type-shift/')){const sub=decodeURIComponent(p.slice('/studio/type-shift/'.length))||'index.html';f=path.resolve(dir,sub);if(!f.startsWith(dir+path.sep))f=null;}
   if(!f){res.writeHead(404);res.end();return;}
   res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.json':'application/json'})[path.extname(f)]||'application/octet-stream');res.end(await fs.readFile(f));
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await pw.chromium.launch({executablePath:arg('--browser',process.env.CHROMIUM_PATH||'/usr/bin/chromium'),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
let encoder;
try{
 await page.goto(`http://127.0.0.1:${server.address().port}/studio/type-shift/?export=1&width=${width}`);
 await page.waitForFunction(()=>window.__ready,null,{timeout:60000});
 const info=await page.evaluate(()=>window.getRenderInfo());console.log(JSON.stringify({render:info}));
 async function frame(t){const data=await page.evaluate(async time=>{await window.renderAt(time);return document.getElementById('film').toDataURL('image/png').split(',')[1];},t);if(errors.length)throw new Error(errors.join('\n'));return Buffer.from(data,'base64');}
 const seek=[];
 if(argv.includes('--check-repeat'))for(const t of [6.35,10.75,13.8,16.6,19.3,21.2,27.3]){const a=await frame(t);await frame(30.2);await frame(1.1);const b=await frame(t);if(!a.equals(b))throw new Error('Non-deterministic frame at '+t);seek.push({at:t,sha256:createHash('sha256').update(a).digest('hex')});}
 if(argv.includes('--html')){
   const data={plan,glyphs:JSON.parse(await fs.readFile(path.join(dir,'glyphs.json'),'utf8'))};
   const basic=(await fs.readFile(helpers['type-field.mjs'],'utf8')).replace(/export /g,'');
   const local=(await fs.readFile(helpers['local-text-field.mjs'],'utf8')).replace(/export /g,'');
   const scene=(await fs.readFile(path.join(dir,'scene.mjs'),'utf8')).replace(/^import .*;\n/gm,'');
   const bundled=`const {TYPE_FIELD_GLSL,outlineEchoes}=(()=>{${basic}\nreturn {TYPE_FIELD_GLSL,outlineEchoes};})();\nconst {createTextFieldRenderer}=(()=>{${local}\nreturn {createTextFieldRenderer};})();\n${scene}`;
   let html=await fs.readFile(path.join(dir,'index.html'),'utf8');
   html=html.replace('<script type="module" src="./scene.mjs"></script>',()=>`<script>window.TYPE_SHIFT_ASSETS=${JSON.stringify(data).replaceAll('<','\\u003c')};</script><script type="module">${bundled.replaceAll('</script','<\\/script')}</script>`);
   const file=path.join(output,'type-shift-live.html');await fs.writeFile(file,html);
   const live=await browser.newPage();const le=[];live.on('pageerror',e=>le.push(e.message));await live.goto(pathToFileURL(file).href+'?export=1&width=640');await live.waitForFunction(()=>window.__ready,null,{timeout:60000});await live.evaluate(()=>window.renderAt(16.6));if(le.length)throw new Error(le.join('\n'));await live.close();console.log(JSON.stringify({standaloneHtml:file,externalDependencies:0}));
 }
 let frames=0;
 if(stills){for(const t of stills.split(',').map(Number)){const before=performance.now();const data=await frame(t);await fs.writeFile(path.join(output,`frame-${t.toFixed(3)}.png`),data);frames++;console.log(JSON.stringify({time:t,ms:Math.round(performance.now()-before),bytes:data.length}));}}
 else{
   const dest=path.join(output,arg('--name','type-shift-picture.mp4'));
   const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','png','-i','pipe:0','-an','-c:v','libx264','-preset',arg('--preset','medium'),'-crf',arg('--crf','17'),'-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv','-movflags','+faststart',dest];
   encoder=spawn('ffmpeg',args,{stdio:['pipe','inherit','inherit']});const done=once(encoder,'close');encoder.stdin.on('error',()=>{});
   const n=Math.round((end-start)*fps),began=performance.now();
   for(let i=0;i<n;i++){const data=await frame(start+i/fps);if(encoder.exitCode!==null)throw new Error('Encoder exited before rendering completed.');if(!encoder.stdin.write(data))await once(encoder.stdin,'drain');if(i%60===0)console.log(JSON.stringify({frame:i,total:n,seconds:Math.round((performance.now()-began)/1000)}));}
   encoder.stdin.end();const [code]=await done;if(code!==0)throw new Error('FFmpeg exit '+code);frames=n;console.log(JSON.stringify({output:dest,frames:n,seconds:Math.round((performance.now()-began)/1000)}));
 }
 await fs.writeFile(path.join(output,'render-info.json'),JSON.stringify({...info,fps,start,end,frames,seek,errors},null,2)+'\n');
}finally{if(encoder&&!encoder.stdin.destroyed)encoder.stdin.end();await browser.close();server.close();}
