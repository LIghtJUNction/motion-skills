"""Register moving footage to a dark oval surrounded by a lighter rim."""
from typing import NamedTuple

import numpy as np

from exposure import _blend, _LINEAR, _rgb, _unit, _WEIGHTS, aperture, dark_key


class Oval(NamedTuple):
    x: float
    y: float
    rx: float
    ry: float
    angle: float = 0.0  # clockwise radians in the final image


def guide_at(keys, frame):
    """Interpolate one shot's sparse {frame: Oval or None} keys. Never span a gap."""
    if not np.isfinite(frame) or not all(np.isfinite(k) for k in keys):
        raise ValueError("Expected finite frame numbers")
    if frame in keys:
        return keys[frame]
    before = max((k for k in keys if k < frame), default=None)
    after = min((k for k in keys if k > frame), default=None)
    if before is None or after is None or keys[before] is None or keys[after] is None:
        return None
    t = (frame - before) / (after - before)
    return Oval(*(a + t * (b - a) for a, b in zip(keys[before], keys[after])))


def _check(oval):
    if not np.isfinite(oval).all() or min(oval.rx, oval.ry) <= 0:
        raise ValueError("An oval needs finite coordinates and positive semiaxes")


def _sample(frame, x, y):
    """Bilinear interpolation in linear light, extending border pixels."""
    h, w = frame.shape[:2]
    x, y = np.clip(x, 0, w - 1), np.clip(y, 0, h - 1)
    i, j = x.astype(np.intp), y.astype(np.intp)
    u, v = np.minimum(i + 1, w - 1), np.minimum(j + 1, h - 1)
    dx, dy = (x - i)[..., None].astype(np.float32), (y - j)[..., None].astype(np.float32)
    top = (1 - dx) * _LINEAR[frame[j, i]] + dx * _LINEAR[frame[j, u]]
    bottom = (1 - dx) * _LINEAR[frame[v, i]] + dx * _LINEAR[frame[v, u]]
    return (1 - dy) * top + dy * bottom


def _profiles(frame, oval, radius, visible):
    # Search short normal lines. A normal displacement constrains center and
    # semiaxes in local coordinates. Roll stays on the artist's guide.
    theta = (np.arange(64) + (0.5 if radius == 0 else 0)) * (np.pi / 32)
    a, b = np.cos(theta), np.sin(theta)
    nx, ny = a / oval.rx, b / oval.ry
    length = np.hypot(nx, ny)
    nx, ny = nx / length, ny / length
    basis = np.column_stack((nx, ny, nx * a, ny * b))
    half_steps = int(2 * radius) + 2
    d = np.arange(-half_steps, half_steps + 1) * 0.5
    u = (oval.rx * a)[:, None] + nx[:, None] * d
    v = (oval.ry * b)[:, None] + ny[:, None] * d
    c, s = np.cos(oval.angle), np.sin(oval.angle)
    x, y = oval.x + c * u - s * v, oval.y + s * u + c * v
    h, w = frame.shape[:2]
    ok = (x >= 0) & (x <= w - 1) & (y >= 0) & (y <= h - 1)
    if visible is not None:
        ok[ok] = visible[np.rint(y[ok]).astype(int), np.rint(x[ok]).astype(int)] > 0.5
    light = _sample(frame, x, y) @ _WEIGHTS
    rise = light[:, 4:] - light[:, :-4]
    rise = np.where(ok[:, 4:] & ok[:, :-4] & ok[:, 2:-2], rise, 0)
    return basis, d[2:-2], rise


def _measure(frame, oval, radius, contrast, visible):
    basis, delta, rise = _profiles(frame, oval, radius, visible)
    best = rise.argmax(axis=1)
    peaks = rise.max(axis=1)
    # Weighted subpixel position around each strongest dark-to-light edge.
    weights = np.maximum(rise, 0) * (np.abs(delta - delta[best, None]) <= 1)
    shift = (weights @ delta) / np.maximum(weights.sum(axis=1), 1e-8)
    return basis, shift, peaks >= contrast


def track_rim(plate, guide, *, search, contrast, visible=None):
    """Return (oval, confidence) from one frame or (None, 0) on weak evidence.

    search bounds the local correction in pixels. contrast is the minimum
    outward linear luminance rise across two pixels. No previous frame is used.
    """
    frame = _rgb(plate)
    if guide is None:
        return None, 0.0
    _check(guide)
    if not np.isfinite(search) or not 1 <= search <= min(guide.rx, guide.ry, *frame.shape[:2]) / 2:
        raise ValueError("Search must be between one pixel and half the shorter radius")
    if not 0 < contrast <= 1:
        raise ValueError("Contrast must be in (0, 1]")
    if visible is not None:
        visible = _unit(visible, frame.shape[:2])
    oval = guide
    c, s = np.cos(guide.angle), np.sin(guide.angle)
    for radius in (search, min(search, 3), min(search, 2)):
        basis, shift, valid = _measure(frame, oval, radius, contrast, visible)
        if valid.sum() < 32:
            return None, 0.0
        # Reweight outliers from highlights and foreground edges.
        weights = valid.astype(float)
        for _ in range(3):
            step, _, rank, _ = np.linalg.lstsq(basis * weights[:, None], shift * weights, rcond=None)
            if rank < 4:
                return None, 0.0
            error = np.abs(shift - basis @ step)
            weights = valid / np.maximum(error, 1)
        dx, dy, drx, dry = step
        oval = Oval(oval.x + c * dx - s * dy, oval.y + s * dx + c * dy,
                    oval.rx + drx, oval.ry + dry, guide.angle)
        if (np.hypot(oval.x - guide.x, oval.y - guide.y) > search or
                max(abs(oval.rx - guide.rx), abs(oval.ry - guide.ry)) > search):
            return None, 0.0

    # Verify contrast directly at intermediate angles, without maximizing
    # across offsets. Otherwise a noisy patch can fit an apparent edge.
    _, _, response = _profiles(frame, oval, 0, visible)
    supported = response[:, 0] >= contrast
    reversed_edge = response[:, 0] <= -contrast
    coverage = float(supported.mean() - reversed_edge.mean())
    # Allow an occluded arc to straddle any quadrant, but reject one-sided fits.
    indices = np.flatnonzero(supported)
    if coverage <= 0.5:
        return None, 0.0
    gap = np.diff(np.r_[indices, indices[0] + len(supported)]).max()
    if gap / len(supported) > 5 / 12:  # No unsupported span over 150 degrees.
        return None, 0.0
    return oval, min(1.0, (coverage - 0.5) * 4)


def reflect(plate, insert, oval, *, amount, highlights, visible=None,
            feather=0.1, color=1.0, curvature=0.0):
    """Center-crop a moving insert into the oval. Keep the original foreground."""
    plate, insert = _rgb(plate), _rgb(insert)
    output = plate.copy()
    if oval is None:
        return output
    _check(oval)
    h, w = plate.shape[:2]
    ih, iw = insert.shape[:2]
    if min(ih, iw) < 2:
        raise ValueError("Insert must be at least 2 by 2 pixels")
    if visible is not None:
        visible = _unit(visible, (h, w))
    # Restrict the warp and composite to the rotated ellipse's bounding box.
    c, s = np.cos(oval.angle), np.sin(oval.angle)
    ex, ey = np.hypot(c * oval.rx, s * oval.ry), np.hypot(s * oval.rx, c * oval.ry)
    left, right = max(0, int(np.floor(oval.x - ex))), min(w, int(np.ceil(oval.x + ex)) + 1)
    top, bottom = max(0, int(np.floor(oval.y - ey))), min(h, int(np.ceil(oval.y + ey)) + 1)
    if left >= right or top >= bottom:
        return output
    region = np.s_[top:bottom, left:right]
    crop = plate[region]
    mask = aperture(crop, (oval.x - left, oval.y - top), (oval.rx, oval.ry),
                    angle=oval.angle, feather=feather)
    mask *= dark_key(crop, *highlights) * _unit(amount)
    if visible is not None:
        mask *= visible[region]
    scale = min((iw - 1) / (2 * oval.rx), (ih - 1) / (2 * oval.ry))
    x, y = np.arange(left, right) - oval.x, np.arange(top, bottom)[:, None] - oval.y
    lx, ly = c * x + s * y, c * y - s * x
    curvature = _unit(curvature)
    if curvature > 0:
        # Approximate a bowed surface. Hold the center and boundary fixed.
        radius2 = (lx / oval.rx) ** 2 + (ly / oval.ry) ** 2
        scale = scale * (1 - 0.5 * curvature * np.clip(1 - radius2, 0, 1))
    u = (iw - 1) / 2 + scale * lx
    v = (ih - 1) / 2 + scale * ly
    output[region] = _blend(crop, _sample(insert, u, v), mask, color)
    return output
