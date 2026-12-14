// Explicit metadata lookup. The offline gallery and router never call the network.
import { captureDate, pageKey, usedFootage } from './footage.mjs';

const media = new Map([['video', 'video'], ['audio', 'audio'], ['image', 'bitmap']]);

// Display hints only. Always visit the file page for the full credits and terms.
function plain(value) {
  return value?.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim() || null;
}

export async function searchCommons(kind, words, request = fetch) {
  const type = media.get(kind);
  const query = words.join(' ').trim();
  if (!type || !query) throw new Error('Usage: motion.mjs source video|audio|image SEARCH TERMS');
  if (/https?:\/\/|(?:^|\s)(?:file:|\.{1,2}[\\/]|[~/\\]|[a-z]:[\\/])/i.test(query)) {
    throw new Error('Use public search terms only. Keep reference links and local paths private.');
  }
  const visual = kind !== 'audio';
  const used = visual ? usedFootage() : null;
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  url.search = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', generator: 'search',
    gsrnamespace: '6', gsrlimit: visual ? '20' : '5', gsrsearch: query + ' filetype:' + type,
    prop: 'imageinfo', iiprop: 'url|mime|mediatype|size|extmetadata',
    iiextmetadatafilter: 'Artist|Credit|LicenseShortName|LicenseUrl|AttributionRequired' + (visual ? '|DateTimeOriginal' : ''),
  });
  const response = await request(url, {
    headers: { 'User-Agent': 'MotionSkills (https://github.com/LIghtJUNction/motion-skills)' },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Wikimedia Commons returned HTTP ' + response.status);
  const data = await response.json();
  if (data.error) throw new Error('Wikimedia Commons: ' + (data.error.info || data.error.code));
  if (!data.query && !data.batchcomplete) throw new Error('Incomplete Wikimedia Commons result.');
  const candidates = [];
  const pages = data.query?.pages ?? [];
  pages.sort((a, b) => (a.index ?? Infinity) - (b.index ?? Infinity));
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (info?.mediatype !== type.toUpperCase() || !info.descriptionurl || !info.url) continue;
    if (used?.has(pageKey(info.descriptionurl))) continue;
    const field = name => plain(info.extmetadata?.[name]?.value);
    const attribution = field('AttributionRequired');
    candidates.push({
      title: page.title, page: info.descriptionurl, original: info.url,
      mime: info.mime, bytes: info.size, width: info.width, height: info.height,
      creator: field('Artist'), credit: field('Credit'),
      license: field('LicenseShortName'), terms: field('LicenseUrl'),
      attributionRequired: attribution === 'true' ? true : attribution === 'false' ? false : null,
      ...(visual && { captureHint: field('DateTimeOriginal') }),
      status: 'planned',
    });
  }
  // A hint affects inspection order only. Confirm the date and setting on the original.
  if (visual) candidates.sort((a, b) => captureDay(b).localeCompare(captureDay(a)));
  return { kind, query, candidates: candidates.slice(0, 5) };
}

function captureDay({ captureHint }) {
  return captureDate(captureHint?.split(/[ T]/)[0]) ?? '';
}
