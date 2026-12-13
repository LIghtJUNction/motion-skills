// Explicit metadata lookup. The offline gallery and router never call the network.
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
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  url.search = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', generator: 'search',
    gsrnamespace: '6', gsrlimit: '5', gsrsearch: query + ' filetype:' + type,
    prop: 'imageinfo', iiprop: 'url|mime|mediatype|size|extmetadata',
    iiextmetadatafilter: 'Artist|Credit|LicenseShortName|LicenseUrl|AttributionRequired',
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
    const field = name => plain(info.extmetadata?.[name]?.value);
    const attribution = field('AttributionRequired');
    candidates.push({
      title: page.title, page: info.descriptionurl, original: info.url,
      mime: info.mime, bytes: info.size, width: info.width, height: info.height,
      creator: field('Artist'), credit: field('Credit'),
      license: field('LicenseShortName'), terms: field('LicenseUrl'),
      attributionRequired: attribution === 'true' ? true : attribution === 'false' ? false : null,
      status: 'planned',
    });
  }
  return { kind, query, candidates };
}
