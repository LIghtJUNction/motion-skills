import {createServer} from 'node:http';
import {readFile, mkdir, writeFile, stat} from 'node:fs/promises';
import {dirname, resolve, join, relative, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {DURATION, KEYFRAMES} from './plan.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const options = {}, args = process.argv.slice(2);
const accepted = new Set(['--output','--width','--height','--fps','--stills','--start','--duration']);
for (let i=0; i<args.length; i+=2) {
  if (!accepted.has(args[i]) || args[i+1] === undefined || args[i+1].startsWith('--')) throw new Error('Use --output FILE.mp4 [--width N --height N --fps N --stills key|SECONDS --start SECONDS --duration SECONDS]');
  options[args[i]]=args[i+1];
}
const output=resolve(options['--output'] || join(root,'dist/aperture/aperture-picture.mp4'));
const width=Number(options['--width'] || 1920), height=Number(options['--height'] || 1080), fps=Number(options['--fps'] || 24);
const start=Number(options['--start'] || 0), duration=Number(options['--duration'] || DURATION-start);
if (extname(output)!=='.mp4') throw new Error('Output must end in .mp4.');
if (![width,height].every(n=>Number.isInteger(n)&&n>=64&&n%2===0)||!Number.isInteger(fps)||fps<1||fps>60) throw new Error('Use even dimensions and fps from 1 to 60.');
if (![start,duration].every(Number.isFinite)||start<0||duration<=0||start+duration>DURATION+1e-6) throw new Error('Invalid render interval.');
const stillTimes=options['--stills']==='key'?KEYFRAMES:options['--stills']?options['--stills'].split(',').map(Number):null;
if (stillTimes?.some(t=>!Number.isFinite(t)||t<0||t>DURATION)) throw new Error('Still timestamps must lie within the film.');
const directory=dirname(output), stem=output.slice(0,-4), frameDirectory=stem+'-frames';
await mkdir(directory,{recursive:true}); await mkdir(frameDirectory,{recursive:true});
const require=createRequire(import.meta.url);
let chromium;
try {({chromium}=require('playwright'));}
catch {if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw new Error('Make Playwright available through node_modules, NODE_PATH or CODEX_PRIMARY_RUNTIME_NODE_MODULES.'); ({chromium}=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright')));}
const threeRoot=process.env.MOTION_THREE_ROOT?resolve(process.env.MOTION_THREE_ROOT):join(root,'node_modules/three');
const server=createServer(async(request,response)=>{
  try {
    const url=new URL(request.url,'http://local'), three=url.pathname.startsWith('/node_modules/three/');
    const base=three?threeRoot:root;
    const path=resolve(base,three?decodeURIComponent(url.pathname.slice('/node_modules/three/'.length)):'.'+decodeURIComponent(url.pathname));
    const local=relative(base,path); if (!local||local.startsWith('..')) throw new Error('Path outside root.');
    response.setHeader('Content-Type',({'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.json':'application/json'})[extname(path)]||'application/octet-stream');
    response.end(await readFile(path));
  } catch {response.writeHead(404); response.end('Not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser, encoder;
const errors=[];
const hash=b=>createHash('sha256').update(b).digest('hex');
try {
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text());});
  await page.goto(`http://127.0.0.1:${server.address().port}/studio/aperture/index.html?width=${width}&height=${height}`);
  await page.waitForFunction(()=>window.__motionReady===true,null,{timeout:60000});
  const capture=async(time,type='image/png')=>{
    const result=await page.evaluate(({time,type})=>({state:window.renderFrame(time),image:document.querySelector('#film').toDataURL(type,.97)}),{time,type});
    if(errors.some(x=>!x.includes('favicon.ico'))) throw new Error(errors.join('\n'));
    return {state:result.state,buffer:Buffer.from(result.image.split(',')[1],'base64')};
  };
  const seekTime=21.3, first=await capture(seekTime);
  await capture(DURATION); await capture(0);
  const repeated=await capture(seekTime);
  if(hash(first.buffer)!==hash(repeated.buffer)) throw new Error('The same timestamp changed after independent seeks.');
  const samples=[];
  for(const time of stillTimes||KEYFRAMES){
    const {state,buffer}=await capture(time), path=join(frameDirectory,time.toFixed(3)+'.png');
    await writeFile(path,buffer); samples.push({time,file:relative(directory,path),state});
  }
  const report={title:'APERTURE / 从线到光',evidence:'authored presentation construction',duration,start,width,height,fps,audio:'picture-only export',seekCheck:{time:seekTime,identical:true},samples,errors,renderer:await page.evaluate(()=>window.__renderInfo||null),visualReview:'pending',playbackReview:'pending',listeningReview:'pending'};
  if(!stillTimes){
    const frames=Math.round(duration*fps);
    encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-an','-c:v','libx264','-preset','medium','-crf','17','-movflags','+faststart',output],{stdio:['pipe','inherit','inherit']});
    const closed=once(encoder,'close');
    encoder.stdin.on('error',()=>{});
    for(let i=0;i<frames;i++){
      const {buffer}=await capture(start+i/fps,'image/jpeg');
      if(!encoder.stdin.write(buffer)) await once(encoder.stdin,'drain');
      if(i%48===0) process.stdout.write(JSON.stringify({frame:i,total:frames,time:start+i/fps})+'\n');
    }
    encoder.stdin.end(); const [code]=await closed;
    if(code!==0) throw new Error(`FFmpeg exited ${code}.`);
    Object.assign(report,{file:output,frames,bytes:(await stat(output)).size,sha256:hash(await readFile(output))});
  }
  await writeFile(stem+'-render.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({report:stem+'-render.json',file:report.file,frames:report.frames,bytes:report.bytes,seekCheck:true}));
} finally {
  if(encoder&&!encoder.killed&&encoder.exitCode===null) encoder.kill('SIGTERM');
  if(browser) await browser.close(); server.close();
}
