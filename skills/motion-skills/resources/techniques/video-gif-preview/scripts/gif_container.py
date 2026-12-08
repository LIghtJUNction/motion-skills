"""Inspect real GIF blocks, then decode pixels with FFmpeg; no publication code.

The block-walking approach extends this collection's github-video-embed inspector.
Keeping it package-local makes the independently installed preview skill portable.
"""
import hashlib
from pathlib import Path
import struct
import subprocess
import tempfile


def inspect_bytes(data):
    if len(data) < 14 or data[:6] not in (b"GIF87a", b"GIF89a"):
        raise ValueError("Expected GIF87a/GIF89a bytes, not a renamed video or image")
    width, height, packed, background = struct.unpack_from("<HHBB", data, 6)
    if not width or not height:
        raise ValueError("GIF canvas dimensions must be positive")
    position, loop = 13, None
    frames, pending = [], None
    global_palette = None

    def take(count):
        nonlocal position
        if position + count > len(data):
            raise ValueError("Truncated GIF block")
        value = data[position:position + count]
        position += count
        return value

    def subblocks():
        result = []
        while True:
            size = take(1)[0]
            if size == 0:
                return result
            result.append(take(size))

    def palette(count):
        raw = take(count * 3)
        return {"entries": count, "unique_rgb_colors": len({raw[i:i + 3] for i in range(0, len(raw), 3)})}

    if packed & 0x80:
        global_palette = palette(2 ** ((packed & 7) + 1))
        if background >= global_palette["entries"]:
            raise ValueError("GIF background index is outside its global palette")
    while position < len(data):
        marker = take(1)[0]
        if marker == 0x3B:
            if position != len(data):
                raise ValueError("Unexpected bytes after the GIF trailer")
            if pending is not None:
                raise ValueError("GIF ends with an unused graphic control extension")
            if len(frames) < 2:
                raise ValueError("A preview GIF must contain at least two image frames")
            if any(frame["delay_cs"] < 1 for frame in frames):
                raise ValueError("Every GIF frame must declare a positive delay")
            return {"signature": data[:6].decode("ascii"), "width": width, "height": height,
                    "frames": len(frames), "duration_seconds": sum(x["delay_cs"] for x in frames) / 100,
                    "loop_count": loop, "infinite_loop": loop == 0, "global_palette": global_palette,
                    "local_palette_frames": sum(x["local_palette"] is not None for x in frames),
                    "transparent_control_frames": sum(x["transparent"] for x in frames),
                    "disposal_counts": {str(mode): sum(x["disposal"] == mode for x in frames) for mode in range(4)},
                    "frame_metadata": frames, "container_valid": True, "pixels_decoded": False}
        if marker == 0x21:
            label = take(1)[0]
            blocks = subblocks()
            if label == 0xF9:
                if pending is not None or len(blocks) != 1 or len(blocks[0]) != 4:
                    raise ValueError("Malformed or repeated GIF graphic control extension")
                control, delay, index = struct.unpack("<BHB", blocks[0])
                disposal = (control >> 2) & 7
                if disposal > 3:
                    raise ValueError("Reserved GIF disposal mode is unsupported")
                pending = {"delay_cs": delay, "disposal": disposal, "transparent": bool(control & 1),
                           "transparent_index": index if control & 1 else None}
            elif label == 0xFF and blocks and blocks[0] in (b"NETSCAPE2.0", b"ANIMEXTS1.0"):
                if len(blocks) != 2 or len(blocks[1]) != 3 or blocks[1][0] != 1:
                    raise ValueError("Malformed GIF loop extension")
                value = struct.unpack_from("<H", blocks[1], 1)[0]
                if loop is not None and loop != value:
                    raise ValueError("Conflicting GIF loop extensions")
                loop = value
            elif label == 0x01:
                raise ValueError("GIF plain-text rendering is outside this preview inspector's supported contract")
            continue
        if marker != 0x2C:
            raise ValueError(f"Unexpected GIF block 0x{marker:02x}")
        x, y, fw, fh, image_packed = struct.unpack("<HHHHB", take(9))
        if not fw or not fh or x + fw > width or y + fh > height:
            raise ValueError("GIF image lies outside its canvas")
        local = palette(2 ** ((image_packed & 7) + 1)) if image_packed & 0x80 else None
        active = local or global_palette
        if active is None:
            raise ValueError("GIF image has no color table")
        control = pending or {"delay_cs": 0, "disposal": 0, "transparent": False, "transparent_index": None}
        if control["transparent"] and control["transparent_index"] >= active["entries"]:
            raise ValueError("GIF transparent index is outside its active palette")
        if not 2 <= take(1)[0] <= 8 or not subblocks():
            raise ValueError("Invalid GIF LZW image data")
        frames.append({"index": len(frames), "bounds": [x, y, fw, fh], "local_palette": local,
                       "active_palette_entries": active["entries"], **control})
        pending = None
    raise ValueError("GIF trailer is missing")


def read_exact(stream, size):
    chunks, remaining = [], size
    while remaining:
        chunk = stream.read(remaining)
        if not chunk:
            if remaining == size:
                return None
            raise ValueError("Truncated decoded GIF frame")
        chunks.append(chunk)
        remaining -= len(chunk)
    return b"".join(chunks)


def decode_pixels(path, info, ffmpeg="ffmpeg"):
    size = info["width"] * info["height"] * 4
    if size > 128 * 1024 * 1024:
        raise ValueError("GIF canvas exceeds the 32-megapixel inspection limit")
    command = [ffmpeg, "-hide_banner", "-loglevel", "error", "-xerror", "-nostdin", "-threads", "1",
               "-ignore_loop", "1", "-i", str(path), "-map", "0:v:0", "-an", "-sn", "-dn", "-vf", "format=rgba",
               "-fps_mode", "passthrough", "-threads", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"]
    digest = hashlib.sha256()
    unique, transparent_counts = set(), []
    first = last = None
    with tempfile.TemporaryFile() as errors:
        process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=errors)
        try:
            count = 0
            while True:
                frame = read_exact(process.stdout, size)
                if frame is None:
                    break
                count += 1
                if count > info["frames"]:
                    raise ValueError("Decoder produced more frames than the GIF container declares")
                value = hashlib.sha256(frame).hexdigest()
                unique.add(value)
                first = value if first is None else first
                last = value
                digest.update(frame)
                alpha = frame[3::4]
                zero, opaque = alpha.count(0), alpha.count(255)
                if zero + opaque != len(alpha):
                    raise ValueError("Decoded GIF unexpectedly contains fractional alpha")
                transparent_counts.append(zero)
            if process.wait(timeout=30):
                errors.seek(0, 2)
                errors.seek(max(0, errors.tell() - 4000))
                raise ValueError("GIF pixel decode failed: " + errors.read().decode("utf-8", errors="replace"))
            if count != info["frames"]:
                raise ValueError(f"Decoded {count} frames, but container declares {info['frames']}")
        finally:
            process.stdout.close()
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait(timeout=5)
    return {"pixels_decoded": True, "decoded_frames": count, "distinct_decoded_frames": len(unique),
            "animation_has_pixel_changes": len(unique) > 1, "decoded_rgba_sha256": digest.hexdigest(),
            "first_frame_sha256": first, "last_frame_sha256": last, "first_last_identical": first == last,
            "transparent_pixels_by_frame": transparent_counts,
            "seam_visually_reviewed": False, "normal_speed_playback_reviewed": False}


def inspect_file(path, max_bytes, ffmpeg="ffmpeg", decode=True):
    path = Path(path).expanduser().resolve(strict=True)
    if not path.is_file() or path.suffix.lower() != ".gif":
        raise ValueError("Expected a local .gif file")
    size = path.stat().st_size
    if max_bytes <= 0 or not 0 < size <= max_bytes:
        raise ValueError(f"GIF has {size} bytes and exceeds the explicit {max_bytes}-byte budget or is empty")
    data = path.read_bytes()
    info = inspect_bytes(data)
    info.update(file=str(path), bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
    if decode:
        info.update(decode_pixels(path, info, ffmpeg))
    return info
