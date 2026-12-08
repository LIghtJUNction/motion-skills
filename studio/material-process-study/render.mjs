import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,dirname,join,relative,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {duration} from './timing.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),argv=process.argv.slice(2);
const opt=(key,fallback)=>{const i=argv.indexOf(key);return i<0?fallback:argv[i+1]};
const output=resolve(opt('--output',join(root,'dist/material-process-study'))),width=Number(opt('--width',1280)),height=Number(opt('--height',720)),fps=Number(opt('--fps',24));
const stills=opt('--stills',''),audio=opt('--audio',join(output,'score.wav'));
if(!Number.isInteger(width)||!Number.isInteger(height)||width<64||height<64||width%2||height%2||!Number.isFinite(fps)||fps<1||fps>60)throw Error('Use even dimensions >=64 and fps in [1,60].');
if(!stills&&!(await stat(audio)).isFile())throw Error('The audio input must be a local file.');
await mkdir(output,{recursive:true});
const require=createRequire(import.meta.url);let chromium;
try{({chromium}=require('playwright'))}catch{if(!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES)throw Error('Install the repository dependencies first.');({chromium}=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright')))}
const threeRoot=process.env.MOTION_THREE_ROOT?resolve(process.env.MOTION_THREE_ROOT):join(root,'node_modules/three');
const server=createServer(async(req,res)=>{try{
 const path=decodeURIComponent(new URL(req.url,'http://local').pathname);
 const isThree=path.startsWith('/node_modules/three/'),base=isThree?threeRoot:root;
 const p=resolve(base,isThree?path.slice('/node_modules/three/'.length):'.'+path),rel=relative(base,p);
 if(!rel||rel.startsWith('..'))throw Error('Invalid path');
 res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript'}[extname(p)]||'application/octet-stream'));res.end(await readFile(p));
}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,encoder;const errors=[];
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(`http://127.0.0.1:${server.address().port}/studio/material-process-study/index.html?width=${width}&height=${height}`);
 await page.waitForFunction(()=>window.__motionReady===true);
 async function capture(t,type='image/png'){return Buffer.from((await page.evaluate(({t,type})=>{window.renderFrame(t);return document.querySelector('canvas').toDataURL(type,.94)},{t,type})).split(',')[1],'base64')}
 if(stills){for(const t of stills.split(',').map(Number)){if(!Number.isFinite(t)||t<0||t>duration)throw Error('Invalid still timestamp');await writeFile(join(output,`frame-${t}.png`),await capture(t));}}
 else{
  const destination=join(output,'material-process-study.mp4');
  encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-i',audio,'-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','19','-threads','4','-c:a','aac','-b:a','192k','-t',String(duration),'-movflags','+faststart',destination],{stdio:['pipe','ignore','pipe']});
  let log='';encoder.stderr.on('data',b=>log+=b);encoder.stdin.on('error',()=>{});const complete=once(encoder,'close');complete.catch(()=>{});
  for(let frame=0;frame<Math.round(duration*fps);frame++){
   const data=await capture(frame/fps,'image/jpeg');
   if(encoder.exitCode!==null||encoder.stdin.destroyed)throw Error(log||'FFmpeg closed before the final frame.');
   if(!encoder.stdin.write(data))await Promise.race([once(encoder.stdin,'drain'),complete.then(([code])=>{throw Error(log||`FFmpeg exited early: ${code}`)})]);
   if(errors.length)throw Error(errors.join('\n'));if(frame%48===0)console.log(JSON.stringify({frame,total:Math.round(duration*fps)}));
  }
  encoder.stdin.end();const [code]=await complete;if(code!==0)throw Error(log);
  const report={duration,width,height,fps,frames:Math.round(duration*fps),bytes:(await stat(destination)).size,errors};await writeFile(join(output,'render.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{encoder?.stdin.end();await browser?.close();await new Promise(r=>server.close(r))}
