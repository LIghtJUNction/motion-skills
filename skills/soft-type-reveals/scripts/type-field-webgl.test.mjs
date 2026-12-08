import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { TYPE_FIELD_GLSL } from './type-field.mjs';

function inspectShader(library) {
  const report = { ok: false, variants: [] };
  try {
    const W = 480, H = 240;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 context is unavailable');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    report.renderer = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const vertex = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.0-1.0,0,1);}';
    const fragment = '#version 300 es\nprecision highp float;\nuniform sampler2D source;\nuniform int mode;\nuniform float amount;\nuniform float seconds;\nout vec4 outputColor;\n' + library + `
void main() {
  vec2 p = gl_FragCoord.xy, q = p;
  if (mode == 1) q = mtLens(p, vec2(240,120), 100.0, 0.78*amount);
  if (mode == 2) q = mtTwist(p, vec2(240,120), 112.0, 3.2*amount);
  if (mode == 3) q = mtRibs(p, vec2(70,28), vec2(340,184), 14.0, 24.0, 12.0*amount, seconds*0.8);
  if (mode == 4) q = mtBands(p, 0.0, 7.0, 42.0*amount, seconds, 4.0, 0.4);
  outputColor = (any(lessThan(q,vec2(0))) || any(greaterThanEqual(q,vec2(480,240))))
    ? vec4(0) : texture(source,q/vec2(480,240));
}`;
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program); gl.viewport(0,0,W,H);
    const mode = gl.getUniformLocation(program,'mode'), amount = gl.getUniformLocation(program,'amount');
    const seconds = gl.getUniformLocation(program,'seconds');
    const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    const original = document.createElement('canvas'); original.width=W; original.height=H;
    const ctx = original.getContext('2d');
    const names = ['Original','Local lens','Local twist','Ribbed window','Coherent strips','Restored'];
    function snapshot(label) {
      const figure=document.createElement('figure'), c=document.createElement('canvas'), caption=document.createElement('figcaption');
      c.width=W;c.height=H;c.getContext('2d').drawImage(canvas,0,0);caption.textContent=label;
      figure.append(c,caption);document.querySelector('#gallery').append(figure);
    }
    function draw(m,a,t) {
      gl.uniform1i(mode,m);gl.uniform1f(amount,a);gl.uniform1f(seconds,t);
      gl.drawArrays(gl.TRIANGLES,0,3);
      const bytes = new Uint8Array(W*H*4);
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      if(gl.getError()!==gl.NO_ERROR) throw new Error('WebGL draw/read error');
      return bytes;
    }
    function equal(a,b,label) {
      for(let i=0;i<a.length;i++) if(a[i]!==b[i]) throw new Error(label+' differs at byte '+i);
    }
    for(const subject of ['text','motif']) {
      ctx.clearRect(0,0,W,H);ctx.fillStyle='#f2f6ed';
      if(subject==='text') {
        ctx.font='700 86px sans-serif';ctx.textAlign='center';ctx.fillText('AXIS',W/2,134);
        ctx.font='16px monospace';ctx.fillText('shape / sample / recover',W/2,178);
      } else {
        ctx.strokeStyle='#f2f6ed';ctx.lineWidth=4;
        for(let k=0;k<6;k++){ctx.beginPath();ctx.ellipse(W/2,H/2,38+k*23,24+k*12,0.25,0,Math.PI*2);ctx.stroke();}
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,original);
      const base=draw(0,0,1.15);
      if(subject==='text') snapshot(names[0]);
      for(let m=1;m<=4;m++) {
        equal(base,draw(m,0,1.15),subject+' zero amplitude '+m);
        const changed=draw(m,1,1.15);
        let difference=0;
        for(let i=0;i<base.length;i++) if(base[i]!==changed[i]) difference++;
        if(difference<200) throw new Error(subject+' mode '+m+' has no meaningful pixel displacement');
        if(subject==='text') snapshot(names[m]);
        if(m<4) {
          for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
            const outside=m===3 ? (x+0.5<=70||x+0.5>=410||y+0.5<=28||y+0.5>=212)
              : Math.hypot(x+0.5-240,y+0.5-120)>=(m===1?100:112);
            if(outside) for(let c=0;c<4;c++) {
              const i=(y*W+x)*4+c;if(base[i]!==changed[i]) throw new Error('Local field changed its exterior');
            }
          }
        }
        draw(m,0.4,12);
        equal(changed,draw(m,1,1.15),subject+' seek reproducibility '+m);
        equal(base,draw(m,0,99),subject+' restoration '+m);
        report.variants.push({subject,mode:m,changedBytes:difference});
      }
      if(subject==='text') snapshot(names[5]);
    }
    report.ok=true;
  } catch(error) { report.error=String(error.stack||error); }
  document.querySelector('#result').textContent=btoa(JSON.stringify(report));
}

test('WebGL fields compile, displace both sources, preserve boundaries and restore after seeking', {
  skip: !process.env.MOTION_CHROMIUM,
  timeout: 45000
}, () => {
  const temporary = mkdtempSync(join(tmpdir(), 'motion-type-field-'));
  try {
    const html = '<!doctype html><meta charset="utf-8"><style>body{margin:20px;background:#181b1d;color:#eee;font:14px sans-serif}#gallery{display:grid;grid-template-columns:480px 480px;gap:16px}figure{margin:0}canvas{display:block;background:#070909}figcaption{padding:6px}#result{display:none}</style><div id="gallery"></div><pre id="result"></pre><script>(' + inspectShader.toString() + ')(' + JSON.stringify(TYPE_FIELD_GLSL) + ');</script>';
    const page=join(temporary,'check.html');writeFileSync(page,html);
    const args=['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run',
      '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1020,900',
      '--user-data-dir='+join(temporary,'profile'),'--dump-dom'];
    if(process.env.MOTION_TYPE_PROOF) {
      const shot=resolve(process.env.MOTION_TYPE_PROOF);mkdirSync(dirname(shot),{recursive:true});
      args.push('--screenshot='+shot);
    }
    args.push(pathToFileURL(page).href);
    const dom=execFileSync(process.env.MOTION_CHROMIUM,args,{encoding:'utf8',timeout:35000,maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe']});
    const encoded=dom.match(/<pre id="result">([A-Za-z0-9+/=]+)<\/pre>/)?.[1];
    assert.ok(encoded,'Browser must return the completed WebGL report');
    const report=JSON.parse(Buffer.from(encoded,'base64').toString('utf8'));
    assert.equal(report.ok,true,report.error);
    assert.equal(report.variants.length,8);
    console.log('WebGL: '+report.renderer+'; 8 source/field combinations restored exactly.');
    if(process.env.MOTION_TYPE_PROOF) assert.ok(readFileSync(process.env.MOTION_TYPE_PROOF).length>1000);
  } finally { rmSync(temporary,{recursive:true,force:true}); }
});
