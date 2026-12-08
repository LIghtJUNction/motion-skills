import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

const dir=path.dirname(fileURLToPath(import.meta.url));
const require=createRequire(import.meta.url);
const argv=process.argv.slice(2),arg=(k,d)=>{const i=argv.indexOf(k);return i<0?d:argv[i+1];};
const output=path.resolve(arg('--output',path.join(dir,'../../dist/try-otherwise')));
const width=Number(arg('--width',1920)),quality=Number(arg('--quality',1));
const times=arg('--stills',''),fps=Number(arg('--fps',30)),start=Number(arg('--start',0)),end=Number(arg('--end',26));
const runtimeRequire=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?createRequire(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'package.json')):require;
let playwright;try{playwright=require('playwright');}catch{playwright=runtimeRequire('playwright');}
let p5Path=arg('--p5',process.env.P5_PATH);
if(!p5Path){try{p5Path=require.resolve('p5/lib/p5.min.js');}catch{throw new Error('Install pinned p5 dependency, or pass --p5 /absolute/p5.min.js');}}
await fs.mkdir(output,{recursive:true});
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost'),name=url.pathname;
    if(name==='/favicon.ico'){res.writeHead(204);res.end();return;}
    const f=name==='/p5.min.js'?p5Path:path.join(dir,name==='/'?'index.html':name);
    if(name!=='/p5.min.js'&&!path.resolve(f).startsWith(dir+path.sep)){res.writeHead(403);res.end();return;}
    const ext=path.extname(f);res.setHeader('content-type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.frag':'text/plain'})[ext]||'application/octet-stream');
    res.end(await fs.readFile(f));
  }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await playwright.chromium.launch({executablePath:arg('--browser',process.env.CHROMIUM_PATH||'/usr/bin/chromium'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage({viewport:{width,height:Math.round(width*9/16)},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});
let encoder;
try{
  await page.goto(`http://127.0.0.1:${server.address().port}/?export=1&width=${width}&quality=${quality}`);
  await page.waitForFunction(()=>window.__ready,null,{timeout:60000});
  const info=await page.evaluate(()=>window.getRenderInfo());console.log(JSON.stringify({render:info}));
  if(argv.includes('--html')){
    const assets={plan:JSON.parse(await fs.readFile(path.join(dir,'plan.json'),'utf8')),glyphs:JSON.parse(await fs.readFile(path.join(dir,'glyphs.json'),'utf8')),fragment:await fs.readFile(path.join(dir,'sculpture.frag'),'utf8')};
    let html=await fs.readFile(path.join(dir,'index.html'),'utf8');
    const library=await fs.readFile(p5Path,'utf8'),scene=await fs.readFile(path.join(dir,'scene.mjs'),'utf8');
    html=html.replace('<script src="/p5.min.js"></script>',()=>`<script>${library.replaceAll('</script','<\\/script')}</script><script>window.TRY_OTHERWISE_ASSETS=${JSON.stringify(assets).replaceAll('<','\\u003c')};</script>`);
    html=html.replace('<script type="module" src="./scene.mjs"></script>',()=>`<script type="module">${scene.replaceAll('</script','<\\/script')}</script>`);
    await fs.writeFile(path.join(output,'try-otherwise-live.html'),html);
    const live=await browser.newPage();
    const liveErrors=[];live.on('pageerror',e=>liveErrors.push(e.message));
    await live.goto(pathToFileURL(path.join(output,'try-otherwise-live.html')).href+'?export=1&width=960');
    await live.waitForFunction(()=>window.__ready,null,{timeout:60000});
    await live.evaluate(async()=>window.renderAt(19.2));
    if(liveErrors.length)throw new Error('Standalone HTML: '+liveErrors.join('\n'));
    await live.close();console.log(JSON.stringify({standaloneHtml:true,externalDependencies:0}));
  }
  async function capture(t){
    const data=await page.evaluate(async({t,png})=>{await window.renderAt(t);return document.getElementById('film').toDataURL(png?'image/png':'image/jpeg',0.97).split(',')[1];},{t,png:Boolean(times)});
    if(errors.length)throw new Error(errors.join('\n'));
    return Buffer.from(data,'base64');
  }
  if(argv.includes('--check-repeat')){
    const first=await capture(7.8);await capture(16.8);const repeated=await capture(7.8);
    if(!first.equals(repeated))throw new Error('Explicit-time rendering changed after an unrelated seek');
    console.log(JSON.stringify({deterministicSeek:true,at:7.8,intermediate:16.8}));
  }
  if(times){
    for(const t of times.split(',').map(Number)){
      const before=performance.now(),data=await capture(t);await fs.writeFile(path.join(output,`frame-${t.toFixed(3)}.png`),data);
      console.log(JSON.stringify({time:t,ms:Math.round(performance.now()-before),bytes:data.length}));
    }
  }else{
    const name=arg('--name','picture.mp4'),dest=path.join(output,name);
    const count=Math.round((end-start)*fps);
    const ffargs=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p','-vf','scale=in_range=pc:out_color_matrix=bt709:out_range=tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv','-movflags','+faststart',dest];
    encoder=spawn('ffmpeg',ffargs,{stdio:['pipe','inherit','inherit']});const completed=once(encoder,'close');
    const began=performance.now();
    for(let i=0;i<count;i++){
      const data=await capture(start+i/fps);if(!encoder.stdin.write(data))await once(encoder.stdin,'drain');
      if(i%30===0)console.log(JSON.stringify({frame:i,total:count,seconds:Math.round((performance.now()-began)/1000)}));
    }
    encoder.stdin.end();const [code]=await completed;if(code)throw new Error(`FFmpeg exited ${code}`);
    console.log(JSON.stringify({output:dest,frames:count,seconds:Math.round((performance.now()-began)/1000)}));
  }
  await fs.writeFile(path.join(output,'render-info.json'),JSON.stringify({...info,errors},null,2));
}finally{if(encoder&&!encoder.stdin.destroyed)encoder.stdin.end();await browser.close();server.close();}
