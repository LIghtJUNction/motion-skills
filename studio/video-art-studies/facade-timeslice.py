"""Three editorial panels derived from one measured repeating-window fixture."""
from collections import deque
import numpy as np
from PIL import Image

API_VERSION = 1


def smoothstep(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def palette_map(rgb, calibration, age):
    gray = rgb.astype(np.float32).mean(axis=2) / 255
    lo, hi, window_limit = calibration
    light = np.clip((gray - lo) / max(hi - lo, .1), 0, 1)
    glass = 1 - smoothstep((gray - window_limit + .018) / .04)
    paper = np.array([228, 218, 197], dtype=np.float32)
    charcoal = np.array([30, 38, 37], dtype=np.float32)
    pigment = (np.array([38, 100, 111]) * (1 - age) + np.array([190, 85, 55]) * age).astype(np.float32)
    concrete = paper[None, None, :] * (.76 + .24 * light[..., None])
    # Tonal differences remain within each window; no generated window geometry.
    tint = charcoal[None, None, :] * .3 + pigment[None, None, :] * (.40 + .65 * light[..., None])
    return np.clip(concrete * (1 - glass[..., None]) + tint * glass[..., None], 0, 255).astype(np.uint8)


def process_frame(frame, index, time, context):
    w, h = context['width'], context['height']
    state = context['state']
    source = np.frombuffer(frame, dtype=np.uint8).reshape(h, w, 3)
    if 'history' not in state:
        state['history'] = deque(maxlen=49)
        gray = source.astype(np.float32).mean(axis=2) / 255
        lo, hi = np.percentile(gray, [5, 95])
        state['calibration'] = (float(lo), float(hi), float(lo + (hi - lo) * .43))
        # Find the strongest vertical changes in column-mean source luminance,
        # then snap two proposed thirds to nearby observed architecture edges.
        edge = np.abs(np.gradient(gray.mean(axis=0)))
        boundaries = [0]
        for target in [w // 3, 2 * w // 3]:
            radius = max(2, w // 24)
            start, end = max(1, target - radius), min(w - 1, target + radius)
            boundaries.append(int(start + np.argmax(edge[start:end])))
        boundaries.append(w)
        state['boundaries'] = boundaries
    state['history'].append(source.copy())
    history = state['history']
    paper = (240, 232, 214)
    canvas = Image.new('RGB', (w, h), paper)
    # Asymmetric panel placements are an explicit composition for this fixture.
    layout = [(.075, .12, .265, .70), (.365, .21, .265, .70), (.655, .08, .265, .70)]
    for panel, (px, py, pw, ph) in enumerate(layout):
        lag = [0, 24, 48][panel]
        sample = history[-1 - min(lag, len(history) - 1)]
        a, b = state['boundaries'][panel:panel + 2]
        crop = sample[:, a:b]
        mapped = palette_map(crop, state['calibration'], panel / 2)
        image = Image.fromarray(mapped).resize((round(w * pw), round(h * ph)), Image.Resampling.LANCZOS)
        # One → two → three is a brief editorial build, then a long calm reading state.
        start = [0.0, .45, .9][panel]
        reveal = smoothstep((time - start) / .55)
        visible = round(image.height * reveal)
        if visible:
            canvas.paste(image.crop((0, 0, image.width, visible)), (round(w * px), round(h * py)))
    output = np.asarray(canvas)
    if time >= 5.15:
        if 'hold' not in state:
            state['hold'] = output.copy()
        output = state['hold']
    return output.tobytes()
