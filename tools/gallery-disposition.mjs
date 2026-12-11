import { readFile, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const record=JSON.parse(await readFile(resolve(root,'studio/gallery/rejections.json'),'utf8'));
const rejected=record.rejections.filter(r=>r.status==='rejected'||r.publication_eligible===false);
const digest=a=>(a.sha256||a.digest||'').replace(/^sha256:/,'').toLowerCase();

// Individual films may be rejected before they ever receive a gallery tag.
const feedbackDir = resolve(root, 'skills/motion-skills/references/feedback');
const feedbackFiles = (await readdir(feedbackDir)).filter(name => name.endsWith('.json'));
const reviews = await Promise.all(feedbackFiles.map(async name =>
  JSON.parse(await readFile(resolve(feedbackDir, name), 'utf8'))));
const rejectedFilms = new Set(reviews
  .filter(review => ['rejected', 'user_rejected'].includes(review.status))
  .flatMap(review => review.artifacts ?? [])
  .filter(asset => asset.role === 'rejected-film')
  .map(digest).filter(Boolean));

/** Enforce recorded owner rejection. This does not judge a new artwork's beauty. */
export function assertGalleryEligible({release,assets=[]}) {
  const film = assets.find(asset => rejectedFilms.has(digest(asset)));
  if (film) throw new Error('Rejected film cannot enter the gallery under a new name: ' + film.name);
  for(const review of rejected) {
    if(release===review.archive.release) throw new Error('Rejected gallery is a negative example, not a promotional candidate: '+release);
    const hashes=new Set(review.archive.artifacts.map(digest).filter(Boolean));
    const reused=assets.find(a=>hashes.has(digest(a)));
    if(reused) throw new Error('Rejected gallery asset cannot return under another tag: '+reused.name);
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const report=JSON.parse(await readFile(resolve(process.argv[2]),'utf8'));
  assertGalleryEligible({release:report.release||report.tag_name,assets:report.assets});
  console.log('No recorded rejected gallery or asset is present. Visual review is separate.');
}
