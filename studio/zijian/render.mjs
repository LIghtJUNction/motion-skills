import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {dirname,resolve,basename,extname,relative,join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const project=dirname(fileURLToPath(import.meta.url));
const root=basename(dirname(project))==='studio'?resolve(project,'../..'):resolve(project,'..');
const flags=Object.fromEntries(process.argv.slice(2).map(s=>{const [k,v]=s.replace(/^--/,'').split('=');return[k,v??true]}));
const width=Number(flags.width||1920),fps=Number(flags.fps||60),duration=Number(flags.duration||20);
const start=Number(flags.start||0),end=Number(flags.end||duration),output=resolve(project,String(flags.output||'dist/picture.mp4'));
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=resolve(root,'.'+pathname);if(!file.startsWith(root+'/'))throw Error('path');const b=await readFile(file);res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(b);}catch{res.statusCode=404;res.end('not found')}});
server.listen(0,'127.0.0.1');await once(server,'listening');
// Chromium's native DevTools transport keeps the export free of an automation
// package dependency. This controls only this renderer's fresh local process.
const profile=await mkdtemp(join(tmpdir(),'zijian-chromium-'));
const browser=spawn(process.env.CHROMIUM_PATH||'/usr/bin/chromium',['--headless','--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let browserLog='';browser.stderr.on('data',b=>{browserLog=(browserLog+b).slice(-4000)});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
let port;
for(let i=0;i<150;i++){try{port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);break}catch{if(browser.exitCode!==null)throw Error(browserLog);await pause(100)}}
if(!port)throw Error('Chromium did not start: '+browserLog);
const targets=await fetch(`http://127.0.0.1:${port}/json/list`).then(r=>r.json());
const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
let seq=0;const pending=new Map(),errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const c=pending.get(m.id);if(c){pending.delete(m.id);m.error?c.reject(Error(m.error.message)):c.resolve(m.result)}}else if(m.method==='Runtime.exceptionThrown'){const msg=m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text;errors.push(msg);console.error(msg)}};
const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
const page={evaluate:async(fn,arg)=>{const r=await call('Runtime.evaluate',{expression:`(${fn.toString()})(${JSON.stringify(arg)??''})`,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}};
await call('Runtime.enable');await call('Page.enable');
await call('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/${relative(root,project)}/index.html?render&width=${width}`});
let ready=false;
for(let i=0;i<300;i++){if(errors.length)throw Error(errors.join('\n'));ready=await page.evaluate(()=>!!window.ready);if(ready)break;await pause(100)}
if(!ready)throw Error('Film did not initialize');
const backend=await page.evaluate(()=>film.backend);console.log('Renderer:',backend);
await mkdir(resolve(project,'dist'),{recursive:true});
await writeFile(resolve(project,'dist/backend.json'),JSON.stringify({renderer:backend,width,height:Math.round(width*9/16),fps},null,2));
try{
 if(flags.proof){
   const stamps=String(flags.times||'0,1.2,2.7,3.5,4.8,5.5,6.7,7.9,9.5,10.6,11.45,12.2,12.85,13.3,13.75,14.1,14.4,14.65,14.95,15.3,15.9,16.9,17.6,19.983333').split(',').map(Number);
   for(const t of stamps){const b=await page.evaluate(t=>{film.render(t);return film.canvas.toDataURL('image/png').split(',')[1]},t);await writeFile(resolve(project,`dist/proof-${t.toFixed(3)}.png`),Buffer.from(b,'base64'));}
   console.log('Proof frames:',stamps.length);
 }else{
   await mkdir(dirname(output),{recursive:true});
   const encoder=spawn('ffmpeg',['-hide_banner','-loglevel','warning','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',output],{stdio:['pipe','inherit','inherit']});
   const finished=once(encoder,'close');
   const first=Math.round(start*fps),last=Math.round(end*fps),began=Date.now();
   for(let f=first;f<last;f++){
    const b=await page.evaluate(t=>{film.render(t);return film.canvas.toDataURL('image/jpeg',.97).split(',')[1]},f/fps);
    if(!encoder.stdin.write(Buffer.from(b,'base64')))await once(encoder.stdin,'drain');
    if((f-first)%120===0)console.log(`frame ${f-first}/${last-first} elapsed ${((Date.now()-began)/1000).toFixed(1)}s`);
   }
   encoder.stdin.end();const [code]=await finished;if(code!==0)throw Error('ffmpeg exited '+code);
   console.log('Encoded:',output);
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{ws.close();browser.kill('SIGTERM');server.close();await pause(400);await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:300});}
