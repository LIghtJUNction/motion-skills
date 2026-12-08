#!/usr/bin/env python3
"""Make bounded whole-duration samples and honest descriptive signals, not an art preset."""
import argparse
import json
import math
from pathlib import Path
import shutil
import statistics
import subprocess
import sys

from video_runtime import executable, finite, fraction, geometry_filter, probe_video, write_json_new


def luminance(rgb):
    # Integer approximation to display-referred Rec.709 luma; not scene-linear radiance.
    return bytes((54 * rgb[i] + 183 * rgb[i + 1] + 19 * rgb[i + 2] + 128) // 256
                 for i in range(0, len(rgb), 3))


def frame_statistics(gray, width, height, threshold):
    count = len(gray)
    if count != width * height:
        raise ValueError("Sample dimensions disagree with gray byte count")
    mean = sum(gray) / count
    variance = max(0.0, sum(value * value for value in gray) / count - mean * mean)
    edge_count, comparisons = 0, 0
    for y in range(height):
        for x in range(width):
            index = y * width + x
            if x + 1 < width:
                edge_count += abs(gray[index + 1] - gray[index]) >= threshold
                comparisons += 1
            if y + 1 < height:
                edge_count += abs(gray[index + width] - gray[index]) >= threshold
                comparisons += 1
    return {"brightness": mean / 255, "contrast": math.sqrt(variance) / 255,
            "edge_fraction": edge_count / comparisons if comparisons else 0.0}


def rotation_info(stream):
    values = []
    tagged = stream.get("tags", {}).get("rotate")
    if tagged is not None:
        try:
            values.append({"source": "tag", "degrees": finite(tagged, "rotation")})
        except (TypeError, ValueError):
            pass
    for item in stream.get("side_data_list", []):
        if "rotation" in item:
            try:
                values.append({"source": "display_matrix", "degrees": finite(item["rotation"], "rotation")})
            except (TypeError, ValueError):
                pass
    return values


def inspect(args):
    if not 2 <= args.samples <= 96:
        raise ValueError("samples must be between 2 and 96")
    if not 64 <= args.width <= 640 or args.width % 2:
        raise ValueError("Inspection width must be an even integer between 64 and 640")
    if not 1 <= args.edge_threshold <= 255:
        raise ValueError("edge-threshold must be between 1 and 255")
    source, raw, stream, duration = probe_video(args.input)
    requested_output = Path(args.output).expanduser()
    out = requested_output.resolve()
    if requested_output.exists() or requested_output.is_symlink():
        raise ValueError("Inspection output directory must be new; existing files are preserved")
    ffmpeg = executable("ffmpeg")
    nominal_rate, average_rate = fraction(stream.get("r_frame_rate")), fraction(stream.get("avg_frame_rate"))
    rate_hint = average_rate or nominal_rate or 25.0
    rotations = rotation_info(stream)
    sar_text = stream.get("sample_aspect_ratio", "1:1")
    sar = fraction(sar_text.replace(":", "/")) or 1.0
    display_width, display_height = int(stream["width"]) * sar, int(stream["height"])
    if rotations and abs(rotations[-1]["degrees"]) % 180 == 90:
        display_width, display_height = display_height, display_width
    width = args.width
    height = max(2, 2 * round(width * display_height / display_width / 2))
    if height > 640:
        width = max(2, 2 * round(width * 640 / height / 2))
        height = 640
    count = min(args.samples, max(2, int(math.ceil(duration * rate_hint))))
    # Sample through the final nominal frame; requested seek times are not source PTS.
    last = max(0.0, duration - max(1 / rate_hint, 0.001))
    times = [i * last / (count - 1) for i in range(count)]
    out.mkdir(parents=True, exist_ok=False)
    samples_dir = out / "sample-frames"
    samples_dir.mkdir()
    rows, previous, differences = [], None, []
    sample_size = width * height * 3
    for index, second in enumerate(times):
        command = [ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-threads", "1", "-ss", f"{second:.9f}",
                   "-i", str(source), "-map", "0:v:0", "-an", "-sn", "-dn", "-frames:v", "1",
                   "-vf", geometry_filter(width, height, "contain") + ",format=rgb24", "-threads", "1",
                   "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"]
        result = subprocess.run(command, capture_output=True, timeout=45, check=False)
        if result.returncode or len(result.stdout) != sample_size:
            raise ValueError(f"Sample {index} at {second:.6f}s failed; expected {sample_size} RGB bytes, received {len(result.stdout)}. "
                             + result.stderr[-2000:].decode("utf-8", errors="replace"))
        rgb = result.stdout
        gray = luminance(rgb)
        stats = frame_statistics(gray, width, height, args.edge_threshold)
        difference = None if previous is None else sum(abs(a - b) for a, b in zip(gray, previous)) / (255 * len(gray))
        if difference is not None:
            differences.append(difference)
        rows.append({"index": index, "requested_source_time": second, "actual_source_pts": None,
                     **stats, "sample_frame_difference": difference})
        previous = gray
        (samples_dir / f"{index:04d}.ppm").write_bytes(f"P6\n{width} {height}\n255\n".encode("ascii") + rgb)
    median = statistics.median(differences) if differences else 0.0
    mad = statistics.median(abs(x - median) for x in differences) if differences else 0.0
    threshold = max(0.12, median + 4 * mad)
    candidates = [{"interval_start": rows[i - 1]["requested_source_time"], "interval_end": row["requested_source_time"],
                   "score": row["sample_frame_difference"], "verified_cut": False}
                  for i, row in enumerate(rows) if i and row["sample_frame_difference"] >= threshold]
    columns = min(6, count)
    grid_rows = math.ceil(count / columns)
    contact = out / "contact.png"
    command = [ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-threads", "1", "-framerate", "1",
               "-i", str(samples_dir / "%04d.ppm"), "-vf", f"tile={columns}x{grid_rows}:nb_frames={count}:padding=6:margin=6:color=0x181818",
               "-frames:v", "1", "-threads", "1", str(contact)]
    result = subprocess.run(command, capture_output=True, timeout=45, check=False)
    if result.returncode or not contact.is_file():
        raise ValueError("Contact sheet failed: " + result.stderr[-3000:].decode("utf-8", errors="replace"))
    report = {"schema_version": 1, "input": str(source), "duration": duration,
              "coded_width": stream["width"], "coded_height": stream["height"], "codec": stream.get("codec_name"),
              "pixel_format": stream.get("pix_fmt"), "color_range": stream.get("color_range"),
              "color_transfer": stream.get("color_transfer"), "color_primaries": stream.get("color_primaries"),
              "sample_aspect_ratio": sar_text, "rotation_metadata": rotations,
              "sampling_rotation": "FFmpeg display autorotation enabled",
              "average_fps": average_rate, "nominal_fps": nominal_rate,
              "vfr": {"status": "suspected" if average_rate and nominal_rate and abs(average_rate - nominal_rate) > 0.01 else "unknown",
                      "basis": "Header-rate mismatch is a hint only; equal rates do not prove CFR. Source PTS were not scanned."},
              "has_audio": any(s.get("codec_type") == "audio" for s in raw.get("streams", [])),
              "sampling": {"method": "Uniform requested seek times across the reported duration, through the final nominal frame",
                           "count": count, "width": width, "height": height,
                           "actual_pts_available": False, "continuous_frame_scan": False,
                           "contact_columns": columns, "contact_rows": grid_rows,
                           "order": "left to right, then top to bottom; indices/times are in samples"},
              "signal_definitions": {"brightness": "Mean display-referred luma / 255",
                                     "contrast": "Population luma standard deviation / 255",
                                     "edge_fraction": f"Fraction of horizontal/vertical neighbor pairs differing by >= {args.edge_threshold} luma levels",
                                     "sample_frame_difference": "Mean absolute luma difference between sparse adjacent samples / 255; not optical flow or motion velocity"},
              "samples": rows, "cut_candidates": candidates,
              "candidate_method": {"threshold": threshold, "median": median, "mad": mad,
                                   "limitations": "Sparse differences miss brief cuts and also respond to camera motion, exposure and moving subjects. Inspect candidate intervals before declaring cuts."},
              "contact_sheet": str(contact), "review": {"contact_sheet_inspection": "pending", "consecutive_frame_inspection": "pending", "normal_speed_playback": "pending", "listening": "pending"}}
    write_json_new(out / "report.json", report)
    write_json_new(out / "probe.json", raw)
    if not args.keep_samples:
        shutil.rmtree(samples_dir)
    return report


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--samples", type=int, default=24)
    parser.add_argument("--width", type=int, default=192)
    parser.add_argument("--edge-threshold", type=int, default=20)
    parser.add_argument("--keep-samples", action="store_true")
    args = parser.parse_args(argv)
    try:
        result = inspect(args)
    except (ValueError, OSError, subprocess.SubprocessError, TypeError) as error:
        parser.exit(1, f"Inspection failed: {error}\n")
    print(json.dumps({"report": str(Path(args.output).expanduser().resolve() / "report.json"),
                      "contact_sheet": result["contact_sheet"], "samples": len(result["samples"]),
                      "cut_candidates": len(result["cut_candidates"])}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
