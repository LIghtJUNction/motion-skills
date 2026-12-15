import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { compileSong } from './songbook.mjs';

const cs = t => Math.round(t * 100);
const two = n => String(n).padStart(2, '0');
const clock = t => Math.floor(t / 360000) + ':' + two(Math.floor(t / 6000) % 60) +
  ':' + two(Math.floor(t / 100) % 60) + '.' + two(t % 100);

// Keep rests empty. Written punctuation follows the preceding syllable.
// A tied note has no new syllable and extends the previous highlight.
export function lyricCues(song) {
  const { lrc, phrases } = compileSong(song);
  const events = phrases.map(({ at, end }, i) => {
    const line = song.lines[i][1].normalize('NFC');
    if (/[{}\\]/u.test(line)) throw new Error('Remove ASS control characters from line ' + (i + 1));
    const next = phrases[i + 1]?.at ?? song.duration;
    const notes = song.syllables.filter(([t,,, word]) => t >= at && t < next && word !== '');
    const start = cs(at), stop = cs(end);
    let cursor = 0;
    const chars = [...line];
    const blocks = notes.map(([time,,, word], j) => {
      const first = cursor;
      let left = [...word.normalize('NFC').replace(/[\p{P}\s]/gu, '')].length;
      if (!left) throw new Error('Put punctuation in the written line only.');
      while (left && cursor < chars.length) {
        if (!/[\p{P}\s]/u.test(chars[cursor++])) left--;
      }
      while (cursor < chars.length && /[\p{P}\s]/u.test(chars[cursor])) cursor++;
      const length = cs(notes[j + 1]?.[0] ?? end) - cs(time);
      if (length <= 0) throw new Error('Notes are too close for ASS centiseconds.');
      return '{\\kf' + length + '}' + chars.slice(first, cursor).join('');
    });
    const delay = cs(notes[0][0]) - start;
    const lead = delay ? '{\\k' + delay + '}' : '';
    return 'Dialogue: 0,' + clock(start) + ',' + clock(stop) + ',Lyric,,0,0,0,,' + lead + blocks.join('');
  });
  const ass = `[Script Info]
ScriptType: v4.00+
PlayResX: 900
PlayResY: 1200
ScaledBorderAndShadow: yes
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Lyric,Noto Serif CJK SC,64,&H00DDFAFF,&H0087899D,&H00110D0C,&H00000000,0,0,0,0,100,100,3,0,1,0,0,8,40,40,275,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
` + events.join('\n') + '\n';
  return { lrc, ass };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output || !/\.(lrc|ass)$/.test(output)) {
    throw new Error('Usage: node scripts/lyric-cues.mjs track.json new.lrc|new.ass');
  }
  const result = lyricCues(JSON.parse(readFileSync(input, 'utf8')));
  writeFileSync(output, result[output.endsWith('.ass') ? 'ass' : 'lrc'], { flag: 'wx' });
}
