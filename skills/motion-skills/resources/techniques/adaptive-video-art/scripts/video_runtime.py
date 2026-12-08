"""Shared media plumbing; no artistic transform or external Python dependency."""
from fractions import Fraction
import json
import math
from pathlib import Path
import shutil
import subprocess


def finite(value, name, minimum=None):
    value = float(value)
    if not math.isfinite(value) or (minimum is not None and value < minimum):
        raise ValueError(f"{name} must be finite" + (f" and >= {minimum}" if minimum is not None else ""))
    return value


def executable(name):
    value = shutil.which(name)
    if not value:
        raise ValueError(f"Required executable is unavailable: {name}")
    return value


def fraction(value):
    try:
        result = float(Fraction(str(value)))
        return result if math.isfinite(result) and result > 0 else None
    except (ValueError, ZeroDivisionError, TypeError):
        return None


def probe_video(path):
    path = Path(path).expanduser().resolve(strict=True)
    if not path.is_file():
        raise ValueError("Input must be a local regular file")
    command = [executable("ffprobe"), "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)]
    result = subprocess.run(command, capture_output=True, text=True, timeout=30, check=False)
    if result.returncode:
        raise ValueError(f"ffprobe failed ({result.returncode}): {result.stderr[-4000:]}")
    data = json.loads(result.stdout)
    stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), None)
    if stream is None:
        raise ValueError("Input has no video stream")
    duration = fraction(stream.get("duration")) or fraction(data.get("format", {}).get("duration"))
    if duration is None:
        raise ValueError("A finite positive video duration is required")
    width, height = int(stream.get("width", 0)), int(stream.get("height", 0))
    if width <= 0 or height <= 0:
        raise ValueError("Video dimensions are unavailable")
    return path, data, stream, duration


def read_frame(stream, size):
    """Read one full frame even when pipe reads are short; reject partial EOF."""
    chunks, remaining = [], size
    while remaining:
        chunk = stream.read(remaining)
        if not chunk:
            if remaining == size:
                return None
            raise ValueError(f"Truncated decoder frame: expected {size} bytes, received {size - remaining}")
        chunks.append(chunk)
        remaining -= len(chunk)
    return b"".join(chunks)


def log_tail(stream, limit=4000):
    stream.flush()
    stream.seek(0, 2)
    stream.seek(max(0, stream.tell() - limit))
    return stream.read().decode("utf-8", errors="replace")


def geometry_filter(width, height, fit="contain"):
    # Normalize sample aspect before fitting. FFmpeg applies display rotation on decode.
    base = "scale=iw*sar:ih,setsar=1"
    if fit == "contain":
        return base + f",scale={width}:{height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad={width}:{height}:(ow-iw)/2:(oh-ih)/2,setsar=1"
    if fit == "cover":
        return base + f",scale={width}:{height}:force_original_aspect_ratio=increase:force_divisible_by=2,crop={width}:{height},setsar=1"
    if fit == "stretch":
        return base + f",scale={width}:{height},setsar=1"
    raise ValueError("fit must be contain, cover or stretch")


def dimensions(width, height):
    if isinstance(width, bool) or isinstance(height, bool) or width < 2 or height < 2:
        raise ValueError("Width and height must be at least 2")
    if width % 2 or height % 2:
        raise ValueError("Width and height must be even for yuv420p delivery")
    if width > 8192 or height > 8192 or width * height > 33554432:
        raise ValueError("Frame dimensions exceed the bounded 32-megapixel runtime limit")


def write_json_new(path, value):
    with Path(path).open("x", encoding="utf-8") as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2, allow_nan=False)
        stream.write("\n")
