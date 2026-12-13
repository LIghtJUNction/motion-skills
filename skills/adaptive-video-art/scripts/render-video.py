#!/usr/bin/env python3
"""Stream video through an explicitly authored local Python recipe; no default look."""
import argparse
from contextlib import ExitStack, contextmanager
from fractions import Fraction
import hashlib
import importlib.util
import json
import math
import os
from pathlib import Path
import random
import subprocess
import sys
import tempfile

from video_runtime import dimensions, executable, finite, geometry_filter, log_tail, probe_video, read_frame, write_json_new


def parse_cuts(value, fps, frame_count):
    """Cut seconds are output-local; the first sample at/after a cut starts a shot."""
    if value is None:
        return {}
    if value.lstrip().startswith("["):
        cuts = json.loads(value)
    else:
        cuts = json.loads(Path(value).expanduser().read_text(encoding="utf-8"))
    if not isinstance(cuts, list):
        raise ValueError("Cuts must be a JSON array of output-local seconds")
    result, previous = {}, 0.0
    for item in cuts:
        if isinstance(item, bool) or not isinstance(item, (int, float)):
            raise ValueError("Every cut must be a finite number of seconds")
        second = finite(item, "cut")
        if second <= previous:
            raise ValueError("Cuts must be strictly increasing and greater than zero")
        index = math.ceil(second * fps - 1e-9)
        if index >= frame_count:
            raise ValueError("Cut must occur before the final output frame")
        if index in result:
            raise ValueError("Two cuts map to the same output frame")
        result[index] = second
        previous = second
    return result


def load_recipe(path):
    path = Path(path).expanduser().resolve(strict=True)
    if not path.is_file() or path.suffix != ".py":
        raise ValueError("Recipe must be an explicit local .py file")
    module_name = "video_art_recipe_" + hashlib.sha256(str(path).encode("utf-8")).hexdigest()[:16]
    spec = importlib.util.spec_from_file_location(module_name, path)
    module = importlib.util.module_from_spec(spec)
    # The recipe is trusted local code, not sandboxed. Resolve its local helper imports.
    sys.path.insert(0, str(path.parent))
    previous_module = sys.modules.get(module_name)
    sys.modules[module_name] = module
    try:
        spec.loader.exec_module(module)
    except BaseException:
        if previous_module is None:
            sys.modules.pop(module_name, None)
        else:
            sys.modules[module_name] = previous_module
        raise
    finally:
        sys.path.pop(0)
    if getattr(module, "API_VERSION", 1) != 1:
        raise ValueError("Unsupported recipe API_VERSION; expected 1")
    if not callable(getattr(module, "process_frame", None)):
        raise ValueError("Recipe must export callable process_frame(frame, index, time, context)")
    for name in ("prepare", "on_shot", "finish"):
        if hasattr(module, name) and not callable(getattr(module, name)):
            raise ValueError(f"Recipe {name} must be callable when present")
    return path, module


def checked_output(value, expected):
    if not isinstance(value, (bytes, bytearray, memoryview)):
        raise ValueError("Recipe output must be bytes, bytearray or a uint8 memoryview in RGB24 order")
    if isinstance(value, memoryview) and (value.itemsize != 1 or value.format not in ("B", "b", "c")):
        raise ValueError("Recipe memoryview must contain one-byte RGB channels")
    result = bytes(value)
    if len(result) != expected:
        raise ValueError(f"Recipe returned {len(result)} bytes; expected {expected} for RGB24 dimensions")
    return result


def new_shot(context, shot_index, frame_index, requested_cut):
    context["state"] = {}
    context["shot_index"] = shot_index
    context["shot_start"] = frame_index / context["fps"]
    context["requested_cut"] = requested_cut
    context["rng"] = random.Random(f"{context['seed']}:{shot_index}")


def stop(process):
    if process is not None and process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=5)


@contextmanager
def decoder(label, source, *, start, rate, count, width, height, fit, pixel_format):
    """Own a single bounded pipe, including when a sibling or the recipe fails."""
    size = width * height * (1 if pixel_format == "gray" else 3)
    filters = (f"fps={rate}:start_time=0:round=near," +
               geometry_filter(width, height, fit) + f",format={pixel_format}")
    command = [executable("ffmpeg"), "-hide_banner", "-loglevel", "error", "-nostdin",
               "-threads", "1", "-ss", str(start), "-i", str(source), "-map", "0:v:0",
               "-an", "-sn", "-dn", "-vf", filters, "-frames:v", str(count),
               "-threads", "1", "-f", "rawvideo", "-pix_fmt", pixel_format, "pipe:1"]
    with tempfile.TemporaryFile() as log:
        process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=log)

        def read(index):
            data = read_frame(process.stdout, size)
            if data is None:
                raise ValueError(f"{label} ended after {index} frames, expected {count}. " + log_tail(log))
            return data

        try:
            yield read
            if process.stdout.read(1):
                raise ValueError(f"{label} produced more frames than requested")
            if process.wait(timeout=30):
                raise ValueError(f"{label} decoder failed. " + log_tail(log))
        finally:
            process.stdout.close()
            stop(process)


def render(args):
    dimensions(args.width, args.height)
    fps = finite(args.fps, "fps", 0.1)
    if fps > 240:
        raise ValueError("fps must not exceed 240")
    start = finite(args.start, "start", 0)
    requested_duration = finite(args.duration, "duration", 0)
    if requested_duration <= 0:
        raise ValueError("duration must be positive")
    source, metadata, video, available_duration = probe_video(args.input)
    frame_count = int(math.floor(requested_duration * fps + 1e-8))
    if frame_count < 1:
        raise ValueError("Requested duration contains no complete output frame")
    actual_duration = frame_count / fps
    if start + actual_duration > available_duration + 1e-6:
        raise ValueError("Requested source interval exceeds the reported video duration")
    cuts = parse_cuts(args.cuts, fps, frame_count)
    requested_output = Path(args.output).expanduser()
    output = requested_output.resolve()
    if output == source or requested_output.exists() or requested_output.is_symlink():
        raise ValueError("Output must be a new path; input and existing files are never overwritten")
    if output.suffix.lower() != ".mp4":
        raise ValueError("Output must use the .mp4 extension")
    report_path = output.with_suffix(".render.json")
    if report_path.exists() or report_path.is_symlink():
        raise ValueError(f"Render report already exists: {report_path}")
    has_audio = any(s.get("codec_type") == "audio" for s in metadata.get("streams", []))
    if args.audio == "source" and not has_audio:
        raise ValueError("--audio source requested, but the source has no audio stream")
    recipe_path, recipe = load_recipe(args.recipe)
    if output == recipe_path:
        raise ValueError("Output cannot replace the recipe")
    output.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg = executable("ffmpeg")
    rate = str(Fraction(str(fps)).limit_denominator(1000000))
    size = args.width * args.height * 3
    layers = {}
    for name, fmt, fit in (("insert", "rgb24", "cover"), ("visibility", "gray", args.fit)):
        path = getattr(args, name, None)
        if path is not None:
            resolved, _, _, duration = probe_video(path)
            if start + actual_duration > duration + 1e-6:
                raise ValueError(f"Requested interval exceeds {name} duration")
            layers[name] = {"path": str(resolved), "pixel_format": fmt, "fit": fit}
    layer_hashes = {name: hashlib.sha256() for name in layers}
    descriptor, temporary = tempfile.mkstemp(prefix="." + output.stem + "-", suffix=".mp4", dir=output.parent)
    os.close(descriptor)
    temp_path = Path(temporary)
    encode = [ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-threads", "1",
              "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{args.width}x{args.height}", "-r", rate, "-i", "pipe:0"]
    if args.audio == "source":
        encode += ["-ss", str(start), "-i", str(source), "-map", "0:v:0", "-map", "1:a:0",
                   "-c:a", "aac", "-af", "asetpts=PTS-STARTPTS,apad"]
    else:
        encode += ["-map", "0:v:0", "-an"]
    encode += ["-c:v", "libx264", "-preset", "medium", "-crf", str(args.crf), "-pix_fmt", "yuv420p", "-threads", "1",
               "-t", str(actual_duration), "-movflags", "+faststart", "-metadata", "creation_time=", str(temp_path)]
    context = {"width": args.width, "height": args.height, "fps": fps, "start": start, "seed": args.seed,
               "duration": actual_duration, "frame_count": frame_count, "source": str(source),
               "recipe_root": str(recipe_path.parent), "shared": {}, "time": 0.0, "source_time": start,
               "shot_time": 0.0, "cut": True}
    new_shot(context, 0, 0, 0.0)
    encoder = None
    rendered = 0
    decoded_hash, processed_hash = hashlib.sha256(), hashlib.sha256()
    try:
        with ExitStack() as streams, tempfile.TemporaryFile() as encode_log:
            if hasattr(recipe, "prepare"):
                recipe.prepare(context)
            clock = dict(start=start, rate=rate, count=frame_count, width=args.width, height=args.height)
            read_plate = streams.enter_context(decoder("plate", source, **clock, fit=args.fit, pixel_format="rgb24"))
            readers = {
                name: streams.enter_context(decoder(name, layer["path"], **clock, fit=layer["fit"],
                                                    pixel_format=layer["pixel_format"]))
                for name, layer in layers.items()
            }
            encoder = subprocess.Popen(encode, stdin=subprocess.PIPE, stderr=encode_log)
            try:
                for index in range(frame_count):
                    frame = read_plate(index)
                    for name, read in readers.items():
                        context[name] = read(index)
                        layer_hashes[name].update(context[name])
                    local_time = index / fps
                    context.update(time=local_time, source_time=start + local_time, cut=index == 0 or index in cuts)
                    if index in cuts:
                        new_shot(context, context["shot_index"] + 1, index, cuts[index])
                    context["shot_time"] = local_time - context["shot_start"]
                    if context["cut"] and hasattr(recipe, "on_shot"):
                        recipe.on_shot(context)
                    result = checked_output(recipe.process_frame(frame, index, local_time, context), size)
                    decoded_hash.update(frame)
                    processed_hash.update(result)
                    encoder.stdin.write(result)
                    rendered += 1
                streams.close()
                encoder.stdin.close()
                if encoder.wait(timeout=60):
                    raise ValueError("Encoder failed: " + log_tail(encode_log))
                if hasattr(recipe, "finish"):
                    recipe.finish(context)
            except BrokenPipeError as error:
                raise ValueError("Encoder closed its input: " + log_tail(encode_log)) from error
        if not temp_path.is_file() or temp_path.stat().st_size == 0:
            raise ValueError("Encoder did not produce a nonempty output")
        # Atomic no-clobber install; a concurrently created destination is preserved.
        os.link(temp_path, output)
        temp_path.unlink()
        report = {"schema_version": 1, "status": "rendered", "input": str(source), "recipe": str(recipe_path),
                  "output": str(output), "width": args.width, "height": args.height, "fps": fps,
                  "start": start, "requested_duration": requested_duration, "duration": actual_duration,
                  "frames": rendered, "seed": args.seed, "fit": args.fit, "audio": args.audio,
                  "cuts": [{"frame": i, "requested_time": t, "sample_time": i / fps} for i, t in cuts.items()],
                  "time_basis": "CFR resampled output; source_time is nominal source time, not recovered source PTS",
                  "decoded_rgb_sha256": decoded_hash.hexdigest(), "processed_rgb_sha256": processed_hash.hexdigest(),
                  "recipe_sha256": hashlib.sha256(recipe_path.read_bytes()).hexdigest(),
                  "review": {"encoded_frame_inspection": "pending", "normal_speed_playback": "pending", "listening": "pending" if args.audio == "source" else "not_applicable"}}
        if layers:
            report["layers"] = {name: {**info, "decoded_sha256": layer_hashes[name].hexdigest()}
                                for name, info in layers.items()}
        write_json_new(report_path, report)
        return report
    finally:
        if encoder is not None and encoder.stdin is not None and not encoder.stdin.closed:
            try:
                encoder.stdin.close()
            except BrokenPipeError:
                pass
        stop(encoder)
        temp_path.unlink(missing_ok=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--recipe", type=Path, required=True)
    parser.add_argument("--insert", type=Path, help="Aligned second video, center-filled RGB24")
    parser.add_argument("--visibility", type=Path, help="Aligned grayscale video, white permits the effect")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--fps", type=float, required=True)
    parser.add_argument("--width", type=int, required=True)
    parser.add_argument("--height", type=int, required=True)
    parser.add_argument("--start", type=float, default=0)
    parser.add_argument("--duration", type=float, required=True)
    parser.add_argument("--seed", type=int, default=0)
    parser.add_argument("--cuts", help="Inline JSON array or path to JSON array; output-local seconds")
    parser.add_argument("--fit", choices=("contain", "cover", "stretch"), default="contain")
    parser.add_argument("--audio", choices=("omit", "source"), default="omit")
    parser.add_argument("--crf", type=int, choices=range(0, 52), default=18, metavar="0..51")
    args = parser.parse_args(argv)
    try:
        result = render(args)
    except (ValueError, OSError, subprocess.SubprocessError, TypeError, RuntimeError) as error:
        parser.exit(1, f"Render failed: {error}\n")
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
