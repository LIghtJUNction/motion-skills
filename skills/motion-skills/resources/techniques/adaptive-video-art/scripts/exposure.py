"""Composite registered sRGB plates with a soft key and a protected foreground.

Optional dependency: NumPy. For local rim tracking see reflection.py.
"""
import numpy as np


def _rgb(frame):
    frame = np.asarray(frame)
    if frame.ndim != 3 or frame.shape[2] != 3 or frame.dtype != np.uint8:
        raise ValueError("Expected H x W x 3 uint8 sRGB")
    return frame


def _unit(value, shape=()):
    v = np.asarray(value, dtype=np.float32)
    if v.shape != shape or not np.isfinite(v).all() or (v < 0).any() or (v > 1).any():
        raise ValueError(f"Expected values in [0, 1] with shape {shape}")
    return v


_WEIGHTS = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
_srgb = np.arange(256, dtype=np.float32) / 255
_LINEAR = np.where(_srgb <= 0.04045, _srgb / 12.92, ((_srgb + 0.055) / 1.055) ** 2.4)


def dark_key(frame, black, clear):
    """Smoothly select dark interiors using linear sRGB luminance thresholds."""
    low, high = _unit(black), _unit(clear)
    if low >= high:
        raise ValueError("black must be below clear")
    y = _LINEAR[_rgb(frame)] @ _WEIGHTS
    t = np.clip((high - y) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def aperture(frame, center, radii, *, angle=0.0, feather=0.1):
    """Soft ellipse from one tracking sample. Pixel centers start at (0, 0).

    Center and semiaxes are (x, y) in pixels, angle is clockwise radians,
    and feather is the fraction of each radius softened inside the edge.
    """
    height, width = _rgb(frame).shape[:2]
    cx, cy = center
    rx, ry = radii
    if not np.isfinite([cx, cy, rx, ry, angle, feather]).all():
        raise ValueError("Expected finite tracking coordinates")
    if rx <= 0 or ry <= 0 or not 0 < feather <= 1:
        raise ValueError("Expected positive radii and a feather in (0, 1]")
    x = np.arange(width, dtype=np.float32) - cx
    y = np.arange(height, dtype=np.float32)[:, None] - cy
    c, s = np.float32(np.cos(angle)), np.float32(np.sin(angle))
    distance = np.hypot((c * x + s * y) / rx, (c * y - s * x) / ry)
    t = np.clip((1 - distance) / feather, 0, 1)
    return t * t * (3 - 2 * t)


def outer_edge(matte, pixels=1):
    """Outside stroke of a normalized H x W matte, using a square brush."""
    mask = np.asarray(matte, dtype=np.float32)
    if mask.ndim != 2 or not mask.size:
        raise ValueError("Expected a nonempty H x W mask")
    _unit(mask, mask.shape)
    if type(pixels) is not int or not 1 <= pixels <= max(mask.shape):
        raise ValueError("Expected a positive brush radius in image pixels")
    # Two separable max passes. Pad with zero so opposite edges never meet.
    expanded = mask
    for axis in (0, 1):
        pad = [(0, 0), (0, 0)]
        pad[axis] = (pixels, pixels)
        windows = np.lib.stride_tricks.sliding_window_view(
            np.pad(expanded, pad), 2 * pixels + 1, axis=axis)
        expanded = windows.max(axis=-1)
    return expanded - mask


def expose(base, insert, matte, *, amount=1.0, protect=None, color=1.0):
    """Mix in linear light. Color controls only the insert's saturation.

    Matte and optional protect are normalized H x W arrays in final coordinates.
    Full protection retains the original pixel even inside the matte.
    """
    base, insert = _rgb(base), _rgb(insert)
    if base.shape != insert.shape:
        raise ValueError("Register the two plates on the same canvas first")
    shape = base.shape[:2]
    alpha = _unit(matte, shape) * _unit(amount)
    if protect is not None:
        alpha *= 1 - _unit(protect, shape)
    return _blend(base, _LINEAR[insert], alpha, color)


def _blend(base, b, alpha, color):
    """Mix a linear RGB sample with an sRGB plate, then quantize once."""
    color = _unit(color)
    a = _LINEAR[base]
    if color < 1:
        grey = (b @ _WEIGHTS)[..., None]
        b = grey + color * (b - grey)
    linear = np.clip(a + alpha[..., None] * (b - a), 0, 1)
    rgb = np.where(linear <= 0.0031308, 12.92 * linear,
                   1.055 * linear ** (1 / 2.4) - 0.055)
    return np.rint(rgb * 255).astype(np.uint8)
