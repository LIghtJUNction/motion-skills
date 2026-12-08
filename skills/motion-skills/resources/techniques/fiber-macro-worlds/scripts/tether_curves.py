"""Sample deterministic material tethers between caller-owned 3D anchors."""

from math import isfinite, pi, sin


def _vector(value, name):
    try:
        result = tuple(float(component) for component in value)
    except (TypeError, ValueError) as error:
        raise ValueError(f"{name} must be a finite 3D vector") from error
    if len(result) != 3 or not all(isfinite(component) for component in result):
        raise ValueError(f"{name} must be a finite 3D vector")
    return result


def tether_points(anchor_a, anchor_b, *, bow=(0, 0, 0),
                  ripple=(0, 0, 0), phase=0.0, seconds=0.0,
                  frequency_hz=0.25, segments=24):
    """Return segments + 1 points, with exact endpoints and no hidden clock.

    Anchors and offsets share one coordinate system and length unit. The caller
    owns surface transforms, stable anchor correspondence, strand IDs and radii.
    Scale offsets with the opening and omit collapsed curves before rendering.
    This authored curve model does not solve elasticity or intersections.
    """
    if isinstance(segments, bool) or not isinstance(segments, int) or segments < 2:
        raise ValueError("segments must be an integer of at least 2")
    a, b = _vector(anchor_a, "anchor_a"), _vector(anchor_b, "anchor_b")
    bend, wave = _vector(bow, "bow"), _vector(ripple, "ripple")
    try:
        phase, seconds, frequency_hz = map(float, (phase, seconds, frequency_hz))
    except (TypeError, ValueError) as error:
        raise ValueError("phase, seconds and frequency_hz must be finite") from error
    if not all(isfinite(value) for value in (phase, seconds, frequency_hz)):
        raise ValueError("phase, seconds and frequency_hz must be finite")
    if frequency_hz < 0:
        raise ValueError("frequency_hz must be nonnegative")
    result = [a]
    for index in range(1, segments):
        u = index / segments
        arch = 4 * u * (1 - u)
        envelope = 16 * u * u * (1 - u) * (1 - u)
        ripple_weight = envelope * sin(phase + 2 * pi * (frequency_hz * seconds + u))
        result.append(tuple(
            (1 - u) * a[axis] + u * b[axis]
            + arch * bend[axis] + ripple_weight * wave[axis]
            for axis in range(3)
        ))
    result.append(b)
    return result
