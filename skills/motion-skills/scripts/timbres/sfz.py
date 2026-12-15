#!/usr/bin/env python3
"""Export the instrument bank as portable SFZ maps with finite, mono WAVs."""
from pathlib import Path

import numpy as np

from . import BANK, SR, note, pcm


# Held seconds baked into each sample, then sampler release for early note-offs.
_TIMES = {
    'cedar': (2.1, .32), 'moth': (1.9, .34), 'reed': (3., .15),
    'orbit': (1.8, .76), 'tine': (3., .27), 'bamboo': (3., .22),
    'fold': (2.4, .28), 'velvet': (2.4, .16), 'cloud': (3., 1.2),
    'rosewood': (1.6, .93), 'cello': (3., .36), 'vesper': (3., .39),
    'mute': (1., .08), 'felt': (3., .52), 'undertow': (1.4, 1.05),
    'bronze': (2., 1.22),
}
_LAYERS = [('soft', .43, 1, 79), ('hard', .97, 80, 127)]


def _pair(voice, key, gate, seed):
    # Match the strongest 100 ms across the switch. The sampler supplies the
    # velocity curve once, without stacking two potentially out-of-phase takes.
    takes = []
    for _, touch, _, _ in _LAYERS:
        y = note(voice, key, gate, touch, SR, seed)
        width = SR // 10
        blocks = y[:len(y) // width * width].reshape(-1, width)
        level = np.sqrt(np.max(np.mean(blocks * blocks, axis=1)))
        if not np.isfinite(level) or level <= 0:
            raise ValueError(f"Invalid take for {voice} at MIDI {key}")
        takes.append(y / level)
    peak = max(np.max(np.abs(y)) for y in takes)
    gain = min(.24, .84 / peak)
    return [y * gain for y in takes]


def export_sfz(folder, seed=17):
    """Create a new folder. Keep samples/ next to the maps when moving them."""
    if type(seed) is not int or seed < 0:
        raise ValueError("Seed must be a nonnegative integer")
    root = Path(folder)
    root.mkdir(parents=True, exist_ok=False)
    for voice, item in BANK.items():
        lo, hi = item.register
        gate, release = _TIMES[voice]
        lines = [f'<group> loop_mode=no_loop ampeg_release={release} amp_veltrack=55 volume=-10']
        samples = root / 'samples' / voice
        samples.mkdir(parents=True)
        # Centre the outer zones on the nearest playable key. Stretch at most
        # one semitone in either direction, including both ends of the range.
        first = lo + int((hi - lo) % 3 != 0)
        for key in range(first, hi + 1, 3):
            pair = _pair(voice, key, gate, seed + key)
            for (layer, _, v0, v1), y in zip(_LAYERS, pair):
                path = samples / f'{key}-{layer}.wav'
                path.write_bytes(pcm(y))
                lines.append(
                    f'<region> lokey={max(key-1, lo)} hikey={min(key+1, hi)} '
                    f'pitch_keycenter={key} lovel={v0} hivel={v1} '
                    f'sample={path.relative_to(root).as_posix()}'
                )
        (root / f'{voice}.sfz').write_text('\n'.join(lines) + '\n', encoding='ascii')
