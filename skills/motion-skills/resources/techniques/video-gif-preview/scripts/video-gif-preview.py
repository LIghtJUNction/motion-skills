#!/usr/bin/env python3
"""Convert one deliberately chosen video excerpt into a verified local GIF preview."""
import argparse
from fractions import Fraction
import hashlib
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

from gif_container import inspect_file


class BudgetExceeded(ValueError):
    def __init__(self, result):
        self.result = result
        super().__init__(f"Candidate has {result['bytes']} bytes; budget is {result['max_bytes']} bytes")


def number(value, label, positive=False):
    result = float(value)
    if not math.isfinite(result) or (positive and result <= 0):
        raise ValueError(f"{label} must be finite" + (" and positive" if positive else ""))
    return result


def executable(name):
    found = shutil.which(name)
    if not found:
        raise ValueError(f"Required executable not found: {name}")
    return found


def run(command, timeout=300):
    result = subprocess.run(command, capture_output=True, text=True, timeout=timeout)
    if result.returncode:
        raise ValueError(f"{Path(command[0]).name} failed ({result.returncode}): {result.stderr[-4000:]}")
    return result


def hash_file(path):
    digest = hashlib.sha256()
    with Path(path).open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def probe(path):
    data = json.loads(run([executable("ffprobe"), "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)], 30).stdout)
    stream = next((item for item in data.get("streams", []) if item.get("codec_type") == "video"), None)
    if stream is None:
        raise ValueError("Input has no video stream")
    duration = None
    for value in (stream.get("duration"), data.get("format", {}).get("duration")):
        try:
            duration = number(value, "source duration", positive=True)
            break
        except (ValueError, TypeError):
            pass
    if duration is None:
        raise ValueError("A finite positive source duration is required")
    if int(stream.get("width", 0)) * int(stream.get("height", 0)) > 33554432:
        raise ValueError("Source exceeds the 32-megapixel frame limit")
    return data, stream, duration


def output_geometry(source, start, width, crop, ffmpeg):
    # Read the actual normalized decoded geometry, including display rotation and SAR.
    result = run([ffmpeg, "-hide_banner", "-loglevel", "info", "-nostdin", "-threads", "1", "-ss", str(start),
                  "-i", str(source), "-map", "0:v:0", "-an", "-sn", "-dn", "-filter_threads", "1",
                  "-vf", "scale=trunc(iw*sar):ih,setsar=1,showinfo", "-frames:v", "1", "-f", "null", "-"], 45)
    found = re.search(r"\[Parsed_showinfo_[^\]]*\][^\n]*\bs:(\d+)x(\d+)\b", result.stderr)
    if found is None:
        raise ValueError("Could not obtain normalized source frame geometry")
    sw, sh = map(int, found.groups())
    if crop is None:
        rect = [0, 0, sw, sh]
    else:
        try:
            rect = [int(item) for item in crop.split(",")]
        except ValueError as error:
            raise ValueError("crop must contain X,Y,WIDTH,HEIGHT integers") from error
        if len(rect) != 4:
            raise ValueError("crop must contain X,Y,WIDTH,HEIGHT integers")
    x, y, cw, ch = rect
    if x < 0 or y < 0 or cw <= 0 or ch <= 0 or x + cw > sw or y + ch > sh:
        raise ValueError("Crop is outside the normalized, display-oriented source frame")
    height = max(1, int(math.floor(width * ch / cw + 0.5)))
    if width < 1 or width > 8192 or height > 8192 or width * height > 33554432:
        raise ValueError("Output must fit within 8192 pixels per side and 32 megapixels")
    return sw, sh, rect, height


def preprocess(args, crop, height, duration, rate):
    x, y, cw, ch = crop
    graph = (f"[0:v:0]trim=duration={duration:.12f},setpts=PTS-STARTPTS,"
             f"fps={rate}:start_time=0:round=near,scale=trunc(iw*sar):ih,setsar=1,"
             f"crop={cw}:{ch}:{x}:{y}:exact=1,scale={args.width}:{height}:flags=lanczos,format=rgba[foreground]")
    if args.background == "transparent":
        return graph + ";[foreground]null[base]"
    return (graph + f";color=c=0x{args.background}:s={args.width}x{height}:r={rate}:d={duration:.12f},format=rgba[background]"
            ";[background][foreground]overlay=shortest=1:format=auto,format=rgb24[base]")


def rounded_cs(seconds):
    return int(math.floor(seconds * 100 + 0.5))


def convert(args):
    start = number(args.start, "start")
    requested = number(args.duration, "duration", positive=True)
    fps = number(args.fps, "fps", positive=True)
    hold = number(args.hold_last, "hold-last")
    if start < 0 or hold < 0 or fps > 100:
        raise ValueError("start and hold-last must be nonnegative; fps must not exceed GIF's 100-Hz timing grid")
    if args.max_bytes <= 0 or not 2 <= args.colors <= 256:
        raise ValueError("max-bytes must be positive and colors must be between 2 and 256")
    if args.dither == "bayer" and args.bayer_scale is None:
        raise ValueError("Choose --bayer-scale 0..5 explicitly for Bayer dithering")
    if args.dither != "bayer" and args.bayer_scale is not None:
        raise ValueError("--bayer-scale is only meaningful with --dither bayer")
    if args.palette == "per-frame" and args.palette_stats != "full":
        raise ValueError("Per-frame palettes use single-frame histograms; --palette-stats diff does not apply")
    if args.background != "transparent" and not re.fullmatch(r"[0-9a-fA-F]{6}", args.background):
        raise ValueError("background must be transparent or exactly six hexadecimal RGB digits")
    source = Path(args.input).expanduser().resolve(strict=True)
    if not source.is_file():
        raise ValueError("Input must be a local regular file")
    requested_output = Path(args.output).expanduser()
    output = requested_output.resolve()
    if requested_output.exists() or requested_output.is_symlink() or output == source:
        raise ValueError("Output must be a new path; source and existing files are preserved")
    if output.suffix.lower() != ".gif":
        raise ValueError("Output must use the .gif extension")
    report_path = output.with_suffix(".preview.json")
    if report_path.exists() or report_path.is_symlink():
        raise ValueError("Preview report path already exists")
    ffmpeg = executable("ffmpeg")
    raw_probe, source_stream, source_duration = probe(source)
    count = int(math.floor(requested * fps + 1e-8))
    if count < 2:
        raise ValueError("Chosen excerpt must contain at least two complete output frames")
    duration = count / fps
    if start + duration > source_duration + 1e-6:
        raise ValueError("Chosen excerpt exceeds the source video duration")
    if count > 100000:
        raise ValueError("Excerpt exceeds the explicit 100000-frame processing bound")
    sw, sh, crop, height = output_geometry(source, start, args.width, args.crop, ffmpeg)
    rate = str(Fraction(str(fps)).limit_denominator(1000000))
    target_cs = rounded_cs(duration + hold)
    final_delay = target_cs - rounded_cs((count - 1) / fps)
    if not 1 <= final_delay <= 65535:
        raise ValueError("Final GIF frame delay must fit in 1..65535 centiseconds")
    source_hash = hash_file(source)
    source_before = source.stat()
    output.parent.mkdir(parents=True, exist_ok=True)
    base = preprocess(args, crop, height, duration, rate)
    transparent = int(args.background == "transparent")
    palette_options = f"max_colors={args.colors}:reserve_transparent={transparent}"
    dither = f"dither={args.dither}:alpha_threshold={args.alpha_threshold}"
    if args.bayer_scale is not None:
        dither += f":bayer_scale={args.bayer_scale}"
    commands = []
    with tempfile.TemporaryDirectory(prefix="." + output.stem + "-", dir=output.parent) as temporary:
        temporary = Path(temporary)
        candidate = temporary / "candidate.gif"
        prefix = [ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-threads", "1", "-ss", str(start), "-i", str(source)]
        if args.palette == "global":
            palette = temporary / "palette.png"
            command = prefix + ["-filter_complex_threads", "1", "-filter_complex", base + f";[base]palettegen={palette_options}:stats_mode={args.palette_stats}[palette]",
                                "-map", "[palette]", "-frames:v", "1", "-threads", "1", str(palette)]
            run(command)
            commands.append(command)
            command = prefix + ["-i", str(palette), "-filter_complex_threads", "1", "-filter_complex",
                                base + f";[base][1:v:0]paletteuse={dither}:new=0:diff_mode=0[gif]"]
        else:
            command = prefix + ["-filter_complex_threads", "1", "-filter_complex",
                                base + f";[base]split[picture][statistics];[statistics]palettegen={palette_options}:stats_mode=single[palette];"
                                f"[picture][palette]paletteuse={dither}:new=1:diff_mode=0[gif]"]
        command += ["-map", "[gif]", "-an", "-frames:v", str(count), "-threads", "1",
                    "-gifflags", "0" if transparent else "offsetting", "-loop", "0" if args.loop == "infinite" else "-1",
                    "-final_delay", str(final_delay), str(candidate)]
        run(command)
        commands.append(command)
        size = candidate.stat().st_size
        parameters = {"start": start, "requested_duration": requested, "source_excerpt_duration": duration,
                      "hold_last": hold, "width": args.width, "height": height, "fps": fps, "expected_frames": count,
                      "palette": args.palette, "colors": args.colors, "palette_stats": args.palette_stats,
                      "dither": args.dither, "bayer_scale": args.bayer_scale, "background": args.background,
                      "alpha_threshold": args.alpha_threshold, "crop": crop, "loop": args.loop,
                      "max_bytes": args.max_bytes}
        if size > args.max_bytes:
            raise BudgetExceeded({"status": "over_budget", "bytes": size, "max_bytes": args.max_bytes,
                                  "ratio": size / args.max_bytes, "parameters": parameters,
                                  "output_written": False, "suggestion": "Review the tradeoff and run an explicitly changed candidate. No settings were silently reduced."})
        info = inspect_file(candidate, args.max_bytes, ffmpeg, decode=True)
        if (info["width"], info["height"], info["frames"]) != (args.width, height, count):
            raise ValueError("Actual GIF dimensions/frame count differ from the declared conversion")
        if abs(info["duration_seconds"] - target_cs / 100) > 0.010001:
            raise ValueError("Actual GIF timing differs from the declared centisecond-quantized duration")
        if args.loop == "infinite" and info["loop_count"] != 0:
            raise ValueError("Actual GIF does not declare the requested infinite loop")
        if args.loop == "once" and info["loop_count"] is not None:
            raise ValueError("Actual GIF unexpectedly includes a repeat-loop extension")
        if not transparent and any(info["transparent_pixels_by_frame"]):
            raise ValueError("Flattened output unexpectedly contains transparent pixels")
        after = source.stat()
        if (source_before.st_size, source_before.st_mtime_ns) != (after.st_size, after.st_mtime_ns):
            raise ValueError("Source changed during conversion; discard this candidate and inspect it again")
        info["file"] = str(output)
        report = {"schema_version": 1, "status": "converted", "input": str(source), "input_sha256": source_hash,
                  "output": str(output), "parameters": parameters, "gif": info,
                  "source": {"coded_width": source_stream.get("width"), "coded_height": source_stream.get("height"),
                             "normalized_width": sw, "normalized_height": sh, "duration": source_duration,
                             "sample_aspect_ratio": source_stream.get("sample_aspect_ratio"),
                             "average_frame_rate": source_stream.get("avg_frame_rate"), "nominal_frame_rate": source_stream.get("r_frame_rate")},
                  "expected_duration_seconds": target_cs / 100, "audio": "GIF is silent; source audio is omitted",
                  "commands": commands,
                  "review": {"first_frame": "pending", "complete_playback": "pending", "loop_seam": "pending",
                             "mobile_size": "pending", "artistic_quality": "pending"}}
        # Preserve raw delivery bytes exactly; no file replacement or publishing occurs here.
        os.link(candidate, output)
        try:
            with report_path.open("x", encoding="utf-8") as stream:
                json.dump(report, stream, ensure_ascii=False, indent=2, allow_nan=False)
                stream.write("\n")
        except OSError:
            # The verified film already exists; report its path instead of retrying conversion.
            print(f"GIF was saved at {output}, but its report could not be written", file=sys.stderr)
            raise
    return report


def parser():
    cli = argparse.ArgumentParser(description=__doc__)
    sub = cli.add_subparsers(dest="command", required=True)
    conversion = sub.add_parser("convert", help="Render one explicitly chosen preview candidate")
    conversion.add_argument("input", type=Path)
    conversion.add_argument("--output", type=Path, required=True)
    conversion.add_argument("--start", type=float, required=True)
    conversion.add_argument("--duration", type=float, required=True)
    conversion.add_argument("--width", type=int, required=True)
    conversion.add_argument("--fps", type=float, required=True)
    conversion.add_argument("--palette", choices=("global", "per-frame"), required=True)
    conversion.add_argument("--colors", type=int, required=True)
    conversion.add_argument("--dither", choices=("none", "bayer", "floyd_steinberg", "sierra2_4a"), required=True)
    conversion.add_argument("--bayer-scale", type=int, choices=range(6))
    conversion.add_argument("--palette-stats", choices=("full", "diff"), default="full")
    conversion.add_argument("--background", required=True, help="Six RGB hex digits, or transparent")
    conversion.add_argument("--alpha-threshold", type=int, choices=range(256), default=128, metavar="0..255")
    conversion.add_argument("--crop", help="X,Y,WIDTH,HEIGHT in normalized display-oriented source pixels")
    conversion.add_argument("--loop", choices=("infinite", "once"), required=True)
    conversion.add_argument("--hold-last", type=float, default=0)
    conversion.add_argument("--max-bytes", type=int, required=True)
    inspection = sub.add_parser("inspect", help="Inspect actual GIF bytes and decode every image frame")
    inspection.add_argument("file", type=Path)
    inspection.add_argument("--max-bytes", type=int, required=True)
    return cli


def main(argv=None):
    cli = parser()
    args = cli.parse_args(argv)
    try:
        if args.command == "inspect":
            result = inspect_file(args.file, args.max_bytes, executable("ffmpeg"), decode=True)
        else:
            result = convert(args)
    except BudgetExceeded as error:
        print(json.dumps(error.result, ensure_ascii=False, indent=2))
        cli.exit(2, str(error) + "\n")
    except (ValueError, OSError, subprocess.SubprocessError, TypeError) as error:
        cli.exit(1, f"Preview failed: {error}\n")
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
