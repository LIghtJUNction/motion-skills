import {createRequire} from 'node:module';
const {createCanvas,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas');
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const {glyphs}=JSON.parse(readFileSync(root+'glyphs.json','utf8'));
mkdirSync(root+'dist',{recursive:true});
for(const [ch,svg] of Object.entries(glyphs)) {
  const c=createCanvas(1024,1024),x=c.getContext('2d');
  x.fillStyle='white'; x.translate(512-512,512+380*1.024); x.scale(1.024,-1.024);
  x.fill(new Path2D(svg));
  writeFileSync(root+`dist/mask-${ch}.png`,c.toBuffer('image/png'));
}
