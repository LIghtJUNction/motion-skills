#!/usr/bin/env node
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,dirname,extname,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2),option=(key,fallback)=>{const i=args.indexOf(key);return i<0?fallback:args[i+1]};
const width=Number(option('--width',1920)),height=Number(option('--height',1080)),fps=Number(option('--fps',30));
const out=resolve(root,option('--output','dist/three-film'));
const stills=option('--stills',''),start=Number(option('--start',0)),end=Number(option('--end',48));
for(const [name,n] of Object.entries({width,height,fps,start,end}))if(!Number.isFinite(n))throw Error(`Invalid ${name}`);
if(width<64||height<64||fps<1||fps>60||start<0||end>48||start>=end)throw Error('Invalid render dimensions or interval');
await mkdir(out,{recursive:true});
const require=createRequire(import.meta.url);
let chromium;
try{({chromium}=require('playwright'))}catch{const modules=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;if(!modules)throw Error('Install playwright or set CODEX_PRIMARY_RUNTIME_NODE_MODULES');({chromium}=require(join(modules,'playwright')))}
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!relative(root,p)||relative(root,p).startsWith('..'))throw Error('Forbidden');const b=await readFile(p);res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;
let browser,ffmpeg;
const errors=[];
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--disable-background-timer-throttling']});
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 await page.goto(`http://127.0.0.1:${port}/studio/three-film/index.html?width=${width}&height=${height}`,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>window.__motionReady===true,undefined,{timeout:120000});
 const meta=await page.evaluate(()=>window.__motionMeta);console.log(JSON.stringify({stage:'ready',...meta,width,height}));
 if(stills){
  for(const t of stills.split(',').map(Number)){
   if(!Number.isFinite(t)||t<0||t>=48)throw Error('Still time must be within [0,48)');
   const value=await page.evaluate(t=>{window.renderFrame(t);return document.querySelector('canvas').toDataURL('image/png')},t);
   const name=`frame-${t.toFixed(3).replace('.','-')}.png`;await writeFile(join(out,name),Buffer.from(value.split(',')[1],'base64'));console.log(JSON.stringify({stage:'still',time:t,file:join(out,name)}));
  }
 }else{
  const filename=option('--name','picture.mp4');
  const audio=option('--audio','');
  const ffargs=['-v','warning','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0'];
  if(audio)ffargs.push('-ss',String(start),'-i',resolve(root,audio));
  ffargs.push('-vf','colorspace=ispace=bt470bg:irange=pc:iprimaries=bt709:itrc=iec61966-2-1:space=bt709:range=tv:primaries=bt709:trc=bt709:format=yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-preset','slow','-crf','20','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart');
  if(audio)ffargs.push('-c:a','aac','-b:a','256k','-t',String(end-start));else ffargs.push('-an');
  ffargs.push(join(out,filename));
  ffmpeg=spawn(process.env.FFMPEG_PATH||'ffmpeg',ffargs,{stdio:['pipe','ignore','pipe']});let fferror='';ffmpeg.stderr.on('data',b=>fferror+=b);
  const completion=once(ffmpeg,'close');const count=Math.round((end-start)*fps);const begun=Date.now();
  for(let f=0;f<count;f++){
   const t=start+f/fps;
   const data=await page.evaluate(t=>{window.renderFrame(t);return document.querySelector('canvas').toDataURL('image/jpeg',.96)},t);
   if(!ffmpeg.stdin.write(Buffer.from(data.split(',')[1],'base64')))await once(ffmpeg.stdin,'drain');
   if(f%60===0)console.log(JSON.stringify({stage:'frames',frame:f,total:count,seconds:Math.round((Date.now()-begun)/1000)}));
   if(errors.length)throw Error(errors.join('\n'));
  }
  ffmpeg.stdin.end();const [code]=await completion;if(code!==0)throw Error(`FFmpeg ${code}: ${fferror}`);
  const report={...meta,width,height,fps,start,end,frames:count,seconds:(Date.now()-begun)/1000,errors,bytes:(await stat(join(out,filename))).size};await writeFile(join(out,filename+'.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({stage:'done',file:join(out,filename),...report}));
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{if(ffmpeg&&!ffmpeg.killed)ffmpeg.stdin?.end();await browser?.close();await new Promise(r=>server.close(r))}
