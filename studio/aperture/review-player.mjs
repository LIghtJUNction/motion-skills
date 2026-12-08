// Exercise the actual encoded film at normal speed in a local browser.
// Player completion and sampled images do not assert perceptual viewing/listening.
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat, mkdir, writeFile, readFile} from 'node:fs/promises';
import {resolve, dirname, join} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';

const file=resolve(process.argv[2]||'dist/aperture/aperture.mp4');
const out=resolve(process.argv[3]||join(dirname(file),'player-review'));
await mkdir(out,{recursive:true});
const size=(await stat(file)).size;
const require=createRequire(import.meta.url);
let chromium;
try {({chromium}=require('playwright'));}
catch {({chromium}=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright')));}
const html='<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#071016}video{display:block;width:100vw;height:100vh;object-fit:contain}</style><video src="/film.mp4" preload="auto" controls playsinline></video>';
const server=createServer((req,res)=>{
  if(req.url!=='/film.mp4'){res.setHeader('Content-Type','text/html');res.end(html);return;}
  res.setHeader('Content-Type','video/mp4');res.setHeader('Accept-Ranges','bytes');
  const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  const start=match?Number(match[1]):0,end=match&&match[2]?Math.min(Number(match[2]),size-1):size-1;
  if(start> end||start>=size){res.writeHead(416,{'Content-Range':`bytes */${size}`});res.end();return;}
  if(match)res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
  else res.writeHead(200,{'Content-Length':size});
  createReadStream(file,{start,end}).pipe(res);
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
let browser;
try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>document.querySelector('video').readyState>=3);
  await page.evaluate(async()=>{
    const video=document.querySelector('video'), canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=432;const ctx=canvas.getContext('2d');
    const observations=window.observations={rate:1,muted:false,startedAt:performance.now(),frames:0,samples:[],waits:[],ended:false};
    video.playbackRate=1;video.muted=false;let next=0;
    video.addEventListener('waiting',()=>observations.waits.push(video.currentTime));
    video.addEventListener('ended',()=>{observations.ended=true;observations.wallSeconds=(performance.now()-observations.startedAt)/1000;observations.currentTime=video.currentTime;observations.duration=video.duration;const q=video.getVideoPlaybackQuality();observations.quality={totalVideoFrames:q.totalVideoFrames,droppedVideoFrames:q.droppedVideoFrames,corruptedVideoFrames:q.corruptedVideoFrames};});
    function frame(now,metadata){
      observations.frames++;
      if(metadata.mediaTime+0.0001>=next){
        ctx.drawImage(video,0,0,canvas.width,canvas.height);
        observations.samples.push({time:metadata.mediaTime,wallSeconds:(now-observations.startedAt)/1000,image:canvas.toDataURL('image/jpeg',.87)});next+=.5;
      }
      if(!video.ended)video.requestVideoFrameCallback(frame);
    }
    video.requestVideoFrameCallback(frame);await video.play();
  });
  await page.waitForFunction(()=>window.observations.ended,null,{timeout:65000});
  const report=await page.evaluate(()=>window.observations);
  for(let i=0;i<report.samples.length;i++){
    const sample=report.samples[i],name=`${String(i).padStart(3,'0')}-${sample.time.toFixed(3)}.jpg`;
    await writeFile(join(out,name),Buffer.from(sample.image.split(',')[1],'base64'));delete sample.image;sample.file=name;
  }
  report.artifact={file,bytes:size,sha256:createHash('sha256').update(await readFile(file)).digest('hex')};
  report.scope='Real-time browser player execution with timestamped visual samples. This is not a declaration of complete perceptual viewing or listening.';
  report.perceptualPlayback='not-performed';report.listening='not-performed';
  await writeFile(join(out,'player-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({ended:report.ended,rate:report.rate,wallSeconds:report.wallSeconds,duration:report.duration,quality:report.quality,samples:report.samples.length,out}));
}finally{if(browser)await browser.close();server.close();}
