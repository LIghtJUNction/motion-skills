#!/usr/bin/env python3
"""Encode the five native studies into one silent, seekable MP4.

The PNGs already contain Blender's display transform. Spatial removegrain and
nlmeans operate in explicitly full-range YUV444 with an sRGB transfer; zscale
then converts once to limited-range BT.709. No second AgX transform is applied.
This denoise/CRF preset is a study delivery choice, not a physical solver,
temporal filter, frame interpolator, or replacement for adequate render samples.
"""
import argparse
from fractions import Fraction
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile

SHOTS = ("optics", "label", "light", "shadow", "wrap")
SPATIAL = "removegrain=1:1:1,nlmeans=s=3:p=5:r=15"
FILTER = (
    "format=gbrp,"
    "zscale=pin=bt709:tin=iec61966-2-1:min=gbr:rin=full:"
    "p=bt709:t=iec61966-2-1:m=bt709:r=full,"
    "format=yuv444p," + SPATIAL + ","
    "zscale=pin=bt709:tin=iec61966-2-1:min=bt709:rin=full:"
    "p=bt709:t=bt709:m=bt709:r=limited,format=yuv420p"
)

def run(command):
    try:
        return subprocess.run(command, check=True, capture_output=True, text=True).stdout
    except subprocess.CalledProcessError as error:
        raise RuntimeError(error.stderr.strip()[-4000:] or str(error)) from error

def positive_integer(value, label):
    if type(value) is not int or value <= 0:
        raise ValueError(label + " must be a positive integer")
    return value

def inspect_shot(root, shot):
    directory = root / shot
    report = json.loads((directory / "render-report.json").read_text())
    dimensions = tuple(positive_integer(report[key], shot + "." + key)
                       for key in ("width", "height", "fps"))
    if dimensions[0] % 2 or dimensions[1] % 2:
        raise ValueError(shot + " needs even dimensions for YUV420 delivery")
    duration = float(report["duration"])
    if not math.isfinite(duration) or duration <= 0:
        raise ValueError(shot + " duration must be finite and positive")
    count = positive_integer(round(duration * dimensions[2]), shot + ".frame_count")
    actual = [record["frame"] for record in report["frames"]]
    if actual != list(range(1, count + 1)) or report["output_frames"] != count:
        raise ValueError(shot + " report does not describe a completed contiguous shot")
    rendered, reused = report["renderer_evaluations"], report["reused_frames"]
    if type(rendered) is not int or type(reused) is not int or rendered <= 0 or reused < 0 or rendered + reused != count:
        raise ValueError(shot + " render/reuse counts are inconsistent")
    for frame in range(1, count + 1):
        path = directory / ("frame-%04d.png" % frame)
        if not path.is_file() or path.stat().st_size == 0:
            raise FileNotFoundError("Missing or empty frame: " + str(path))
    return directory, dimensions, count, rendered, reused

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    output = args.output.absolute()
    if output.exists() or output.is_symlink():
        raise FileExistsError("Choose a new output path: " + str(output))
    studies = [inspect_shot(args.input, shot) for shot in SHOTS]
    width, height, fps = studies[0][1]
    if any(study[1] != (width, height, fps) for study in studies):
        raise ValueError("All five shots must have matching width, height and fps")
    output.parent.mkdir(parents=True, exist_ok=True)
    total = sum(study[2] for study in studies)
    with tempfile.TemporaryDirectory(prefix=".editable-encode-", dir=output.parent) as temporary:
        directory = Path(temporary)
        for shot, (frames, _, count, _, _) in zip(SHOTS, studies):
            run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-n", "-threads", "2",
                 "-filter_threads", "2", "-framerate", str(fps), "-start_number", "1",
                 "-i", str(frames / "frame-%04d.png"), "-frames:v", str(count), "-an",
                 "-vf", FILTER, "-c:v", "libx264", "-crf", "18", "-preset", "medium",
                 "-threads", "2", "-pix_fmt", "yuv420p", "-color_range", "tv",
                 "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                 str(directory / (shot + ".mp4"))])
        concat = directory / "concat.txt"
        concat.write_text("".join("file '" + shot + ".mp4'\n" for shot in SHOTS))
        finished = directory / "finished.mp4"
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-n", "-threads", "2",
             "-f", "concat", "-safe", "1", "-i", str(concat), "-c", "copy",
             "-movflags", "+faststart", "-an", str(finished)])
        probe = json.loads(run(["ffprobe", "-v", "error", "-show_format", "-show_streams",
                                "-of", "json", str(finished)]))
        video = probe["streams"][0]
        duration = float(probe["format"]["duration"])
        if (len(probe["streams"]) != 1 or video["codec_type"] != "video"
                or (video["width"], video["height"]) != (width, height)
                or Fraction(video["avg_frame_rate"]) != fps or int(video["nb_frames"]) != total
                or not math.isfinite(duration) or duration <= 0 or abs(duration - total / fps) > 1 / fps):
            raise ValueError("Encoded video metadata or length differs from the completed studies")
        # Same-directory filesystem link installs the verified file atomically
        # and refuses an output created by somebody else while encoding.
        os.link(finished, output)
    print(json.dumps({"output": str(output), "width": width, "height": height, "fps": fps,
                      "output_frames": total, "duration_seconds": duration,
                      "renderer_evaluations": sum(item[3] for item in studies),
                      "reused_frames": sum(item[4] for item in studies),
                      "codec": "H.264", "crf": 18, "preset": "medium", "threads": 2,
                      "color": "BT.709 limited", "spatial_finishing": SPATIAL, "audio": False}))

if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, RuntimeError) as error:
        print("Encoding failed: " + str(error), file=sys.stderr)
        raise SystemExit(1)
