#!/usr/bin/env python3
"""Render a rain-covered window over a local image or video. Coordinates start at top left."""
import argparse
import math
import os
from pathlib import Path
import shutil
import subprocess as sp
import sys
import tempfile
import time

ROOT = Path(__file__).resolve().parent


def options():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    p.add_argument("input", type=Path, help="local still or video, center-cropped to 16:9")
    p.add_argument("output", type=Path, help="new .mp4 file")
    p.add_argument("--seconds", type=float, default=6, help="duration in seconds, 1 to 60")
    p.add_argument("--width", type=int, choices=(640, 960, 1280, 1920), default=960)
    p.add_argument("--fps", type=int, default=24, help="frames per second, 12 to 60")
    p.add_argument("--seed", type=int, default=42)
    p.add_argument("--rain", type=float, default=1.0, help="rain intensity, 0 to 2")
    p.add_argument("--wipe", type=float, help="wiper start time in seconds")
    p.add_argument("--rack", type=float, help="focus pull time in seconds, defaults to wipe time")
    p.add_argument("--flash", type=float, help="lightning time in seconds")
    p.add_argument("--distance", type=float, default=500, help="thunder distance in metres")
    p.add_argument("--beacon", nargs=2, type=float, metavar=("X", "Y"), help="light position, 0 to 1")
    p.add_argument("--waterline", type=float, metavar="Y", help="top of reflected water, 0 to 1")
    p.add_argument("--waves", action="store_true", help="render open water below the waterline")
    p.add_argument("--bolt", nargs=2, type=float, metavar=("X", "Y"), help="bolt endpoint, 0 to 1")
    p.add_argument("--sound", action="store_true", help="synthesize stereo ambience")
    a = p.parse_args()
    if not 1 <= a.seconds <= 60 or not 12 <= a.fps <= 60:
        p.error("--seconds must be 1 to 60 and --fps must be 12 to 60")
    a.frames = round(a.seconds * a.fps)
    if abs(a.frames - a.seconds * a.fps) > 1e-9:
        p.error("--seconds multiplied by --fps must be a whole number of frames")
    if not 0 <= a.seed <= 2147483647 or not 0 <= a.rain <= 2:
        p.error("--seed must be 0 to 2147483647 and --rain must be 0 to 2")
    if not math.isfinite(a.distance) or a.distance <= 0:
        p.error("--distance must be finite and positive")
    if a.rack is None:
        a.rack = a.wipe
    for name in ("wipe", "rack", "flash"):
        t = getattr(a, name)
        if t is not None and not 0 <= t < a.seconds:
            p.error(f"--{name} must be at least zero and earlier than the end")
    if a.waves and (a.waterline is None or not 0 < a.waterline < 1):
        p.error("--waves needs a waterline strictly between 0 and 1")
    if a.bolt and a.flash is None:
        p.error("--bolt requires --flash")
    for value in [*(a.beacon or []), *(a.bolt or []), a.waterline]:
        if value is not None and not 0 <= value <= 1:
            p.error("--beacon, --bolt and --waterline coordinates must be between 0 and 1")
    if not a.input.is_file():
        p.error(f"input file not found: {a.input}")
    if a.output.suffix.lower() != ".mp4" or not a.output.parent.is_dir():
        p.error("use an .mp4 filename in an existing directory")
    if os.path.lexists(a.output):
        p.error(f"output already exists: {a.output}")
    return a


def pipeline(commands):
    """Close inherited pipe ends and stop the other stages if any stage fails."""
    jobs = []
    try:
        for i, cmd in enumerate(commands):
            src = jobs[-1].stdout if jobs else None
            job = sp.Popen(cmd, stdin=src, stdout=sp.PIPE if i + 1 < len(commands) else None)
            jobs.append(job)
            if src is not None:
                src.close()
        while True:
            for stage, job in zip(("decoding", "rain rendering", "encoding"), jobs):
                if job.poll():
                    raise RuntimeError(f"{stage} failed with code {job.returncode}")
            if all(job.returncode is not None for job in jobs):
                return
            time.sleep(0.05)
    finally:
        for job in jobs:
            if job.poll() is None:
                job.kill()
        for job in jobs:
            job.wait()


def render(a, tmp):
    exe, wav, movie = tmp / "rain", tmp / "sound.wav", tmp / "movie.mp4"
    sp.run(["g++", "-std=c++17", "-O3", "-fopenmp", f"-DRAIN_WIDTH={a.width}",
            ROOT / "rain.cpp", "-o", exe], check=True)
    audio = []
    if a.sound:
        synth = [sys.executable, ROOT / "rain_ambience.py", wav, "--seconds", str(a.seconds),
                 "--seed", str(a.seed), "--distance", str(a.distance)]
        for flag, value in (("--wipe", a.wipe), ("--flash", a.flash)):
            if value is not None:
                synth += [flag, str(value)]
        sp.run(synth, check=True)
        audio = ["-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "192k"]
    w, h = a.width, a.width * 9 // 16
    ff = ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-n", "-filter_threads", "2"]
    filters = (f"setpts=PTS-STARTPTS,fps={a.fps}:eof_action=pass,"
               f"scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos,"
               f"crop={w}:{h},setsar=1,format=rgb24,tpad=stop_mode=clone:stop=-1")
    decode = ff + ["-protocol_whitelist", "file,pipe", "-i", a.input.resolve(), "-map", "0:v:0",
                   "-vf", filters, "-frames:v", str(a.frames), "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"]
    params = [a.frames, a.fps, a.seed, a.rain, a.wipe, a.rack, a.flash,
              *(a.beacon or [-1, -1]), a.waterline, *(a.bolt or [-1, -1]), int(a.waves)]
    engine = [exe, *(str(x if x is not None else -1) for x in params)]
    encode = ff + ["-f", "rawvideo", "-s", f"{w}x{h}", "-pix_fmt", "rgb24", "-r", str(a.fps),
                   "-i", "pipe:0", *audio, "-vf", "scale=out_color_matrix=bt709:out_range=tv",
                   "-c:v", "libx264", "-crf", "16", "-preset", "veryfast", "-pix_fmt", "yuv420p",
                   "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                   "-movflags", "+faststart", movie]
    pipeline([decode, engine, encode])
    count = sp.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames",
                             "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", movie], text=True).strip()
    if count != str(a.frames):
        raise RuntimeError(f"expected {a.frames} frames, got {count or 'no video'}")
    with movie.open("rb") as src, a.output.open("xb") as dst:
        try:
            shutil.copyfileobj(src, dst)
            dst.flush()
        except BaseException:
            a.output.unlink(missing_ok=True)
            raise
    print(f"{a.output} ({w}x{h}, {a.frames} frames, {a.fps} fps)")


if __name__ == "__main__":
    os.environ.setdefault("OMP_NUM_THREADS", str(min(8, os.cpu_count() or 1)))
    try:
        with tempfile.TemporaryDirectory(prefix="motion-rain-") as folder:
            render(options(), Path(folder))
    except (OSError, sp.CalledProcessError, RuntimeError) as exc:
        sys.exit(f"render-rain: {exc}")
