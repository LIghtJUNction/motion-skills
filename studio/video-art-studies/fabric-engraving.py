"""Measured soft folds become engraved scanlines; not a universal video preset."""
import numpy as np
from PIL import Image, ImageDraw

API_VERSION = 1


def smooth_x(values):
    # Float convolution avoids re-quantizing the source before drawing fine lines.
    weights = np.exp(-np.arange(-6, 7, dtype=np.float32) ** 2 / 12)
    weights /= weights.sum()
    padded = np.pad(values, ((0, 0), (6, 6)), mode='edge')
    return sum(weight * padded[:, i:i + values.shape[1]] for i, weight in enumerate(weights))


def process_frame(frame, index, time, context):
    w, h = context['width'], context['height']
    state = context['state']
    source = np.frombuffer(frame, dtype=np.uint8).reshape(h, w, 3)
    # Deliberate framing: omit the cloth hem and keep the curved fold field.
    cropped = Image.fromarray(source).crop((round(w * .1), round(h * .04), round(w * .9), round(h * .84)))
    cropped = np.asarray(cropped.resize((w, h), Image.Resampling.BICUBIC), dtype=np.float32)
    gray = smooth_x(cropped.mean(axis=2) / 255)
    if 'range' not in state:
        state['range'] = np.percentile(gray, [3, 97])
    lo, hi = state['range']
    signal = np.clip((gray - lo) / max(.03, hi - lo), 0, 1)
    previous = state.get('signal', signal)
    signal = previous * .20 + signal * .80
    activity = np.minimum(np.abs(signal - previous) * 32, 1)
    state['signal'] = signal
    scale = 2
    canvas = Image.new('RGB', (w * scale, h * scale), (11, 17, 22))
    draw = ImageDraw.Draw(canvas)
    xs = np.arange(round(w * .055), round(w * .945), 3)
    reveal = np.clip(time / .85, 0, 1)
    reveal = reveal * reveal * (3 - 2 * reveal)
    rows = np.linspace(.12 * h, .88 * h, 57)
    for n, baseline in enumerate(rows):
        source_y = min(h - 1, round(n / (len(rows) - 1) * (h - 1)))
        field = signal[source_y, xs]
        # Every drawn point is displaced by the measured source luminance there.
        ys = baseline + (field - .5) * h * .11 * reveal
        tint = .5 + .5 * np.sin(n / (len(rows) - 1) * np.pi)
        motion = float(activity[source_y].mean())
        color = tuple(int(c) for c in np.array([111, 152, 153]) * (1 - tint) + np.array([231, 201, 151]) * tint)
        points = list(zip((xs * scale).tolist(), (ys * scale).tolist()))
        draw.line(points, fill=color, width=2 + int(motion > .15), joint='curve')
    art = np.asarray(canvas.resize((w, h), Image.Resampling.LANCZOS))
    if time >= 5.15:
        if 'hold' not in state:
            state['hold'] = art.copy()
        art = state['hold']
    return art.tobytes()
