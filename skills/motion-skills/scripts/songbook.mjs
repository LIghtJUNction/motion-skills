import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { createHash } from 'node:crypto';

function check(condition, message) {
  if (!condition) throw new Error(message);
}

const text = value => typeof value === 'string' && value.trim().length > 0 && !/[\r\n]/.test(value);
const words = value => value.normalize('NFC').replace(/[\p{P}\s]/gu, '');
const pad = n => String(n).padStart(2, '0');

function stamp(time) {
  const cs = Math.round(time * 100);
  return '[' + pad(Math.floor(cs / 6000)) + ':' + pad(Math.floor(cs / 100) % 60) + '.' + pad(cs % 100) + ']';
}

// Seconds on the actual recording clock. Preserve pickups, rubato and tied vowels.
export function compileSong(song) {
  const { title, duration, lines, syllables, hook } = song;
  check(text(title), 'Supply a title.');
  check(Number.isFinite(duration) && duration > 0 && duration <= 600, title + ': duration must be in (0, 600].');
  const onset = t => Number.isFinite(t) && t >= 0 && t < duration;
  check(onset(hook), title + ': hook falls outside the take.');
  check(Array.isArray(lines) && lines.length, title + ': supply timed lyrics.');
  let last = -1;
  const lrc = lines.map((row, i) => {
    check(Array.isArray(row) && row.length === 2, title + ': expected [time, line].');
    const [at, line] = row;
    check(onset(at) && Math.round(at * 100) > last && text(line), title + ': invalid lyric line ' + (i + 1));
    last = Math.round(at * 100);
    return stamp(at) + line;
  }).join('\n') + '\n';

  check(Array.isArray(syllables) && syllables.length, title + ': supply sung notes.');
  let end = 0;
  const cues = syllables.map((row, i) => {
    const label = title + ': note ' + (i + 1);
    check(Array.isArray(row) && row.length === 4, label + ' needs [start, end, MIDI, syllable].');
    const [at, stop, pitch, word] = row;
    check(onset(at) && at >= end - 1e-6 && Number.isFinite(stop) && stop - at >= 0.001 && stop <= duration,
      label + ' overlaps, is too short or falls outside the take.');
    check(Number.isInteger(pitch) && pitch >= 0 && pitch <= 127, label + ' has invalid MIDI pitch.');
    check(text(word) || (word === '' && i > 0 && at - end <= .14), label + ' has invalid text.');
    end = stop;
    return { id: 'lead-' + (i + 1), stem: 'music', voice: 'bowed', at, duration: stop - at,
      attack: Math.min(.075, (stop - at) * .34), release: Math.min(.11, (stop - at) * .40),
      notes: [pitch], gainDb: -12, syllable: word };
  });
  const written = words(lines.map(row => row[1]).join(''));
  const sung = words(syllables.map(row => row[3]).join(''));
  check(written && written === sung, title + ': sung syllables differ from the lyric sheet.');
  const pitch = syllables.map(row => row[2]);
  const range = [Math.min(...pitch), Math.max(...pitch)];
  const phrases = lines.map(([at, line], i) => {
    const stop = lines[i + 1]?.[0] ?? duration;
    const phrase = syllables.filter(note => note[0] >= at && note[0] < stop);
    check(phrase.length && words(phrase.map(row => row[3]).join('')) === words(line),
      title + ': line ' + (i + 1) + ' misses its note onsets.');
    return { at, end: phrase.at(-1)[1], ending: [...words(line)].at(-1), notes: phrase.length,
      breath: +(stop - phrase.at(-1)[1]).toFixed(3) };
  });
  return { lrc, score: { duration, cues }, range, phrases };
}

// Eight attacks, compared by intervals and relative inter-onset times.
// A match is a listening prompt. Common figures can occur independently.
export function hookMatches(tracks) {
  const seen = new Map(), pairs = [];
  for (const [i, song] of tracks.entries()) {
    const notes = song.syllables.filter(n => n[0] >= song.hook && n[0] < song.hook + 12);
    const reported = new Set();
    for (let j = 0; j + 8 <= notes.length; j++) {
      const group = notes.slice(j, j + 8);
      const span = group.at(-1)[0] - group[0][0];
      const key = group.slice(1).map(([at,, pitch], k) =>
        (pitch - group[k][2]) + '/' + Math.round(48 * (at - group[k][0]) / span)).join(',');
      const earlier = seen.get(key) ?? new Map();
      for (const [other, time] of earlier) {
        if (other === i || reported.has(other)) continue;
        pairs.push([[other + 1, time], [i + 1, group[0][0]]]);
        reported.add(other);
      }
      if (!earlier.has(i)) earlier.set(i, group[0][0]);
      seen.set(key, earlier);
    }
  }
  return pairs;
}

export function buildSongbook(manifest, out) {
  const { title, tracks } = JSON.parse(readFileSync(manifest, 'utf8'));
  check(text(title) && Array.isArray(tracks) && tracks.length, 'Supply a book title and tracks.');
  const compiled = tracks.map(compileSong);
  const list = tracks.map(({ title, style, credit, duration, lines, hook, audio }, i) => {
    check(text(audio) && /\.mp3$/i.test(audio), title + ': expected a local MP3.');
    const bytes = readFileSync(resolve(dirname(manifest), audio));
    check(bytes.length && (bytes.toString('ascii', 0, 3) === 'ID3' ||
      (bytes[0] === 255 && (bytes[1] & 224) === 224)), title + ': unrecognized MP3 header.');
    return { id: pad(i + 1), title, style, credit, duration, lines, hook,
      ends: compiled[i].phrases.map(phrase => phrase.end),
      notes: tracks[i].syllables.filter(n => n[0] >= hook && n[0] < hook + 12).map(n => n[2]),
      src: 'data:audio/mpeg;base64,' + bytes.toString('base64') };
  });
  const key = createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 16);
  const data = JSON.stringify({ title, list, key }).replaceAll('<', '\\u003c');
  const page = readFileSync(new URL('../assets/songbook.html', import.meta.url), 'utf8')
    .replace('<!--SONGS-->', () => data);
  const report = { tracks: compiled.map(({ range, phrases }, i) =>
    ({ title: tracks[i].title, range, phrases })), compare: hookMatches(tracks) };
  mkdirSync(out);
  const save = (name, value) => writeFileSync(join(out, name), value, { flag: 'wx' });
  compiled.forEach(({ lrc, score }, i) => {
    save(pad(i + 1) + '.lrc', lrc);
    save(pad(i + 1) + '.score.json', JSON.stringify(score, null, 2));
  });
  save('review.json', JSON.stringify(report, null, 2));
  save('index.html', page);
  return report;
}
