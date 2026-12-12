#!/usr/bin/env python3
"""Place local audio against shared semantic events; keep listening review explicit."""
import argparse
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


def require(condition, message):
    if not condition:
        raise ValueError(message)


def number(value, name, minimum=None):
    require(type(value) in (int, float) and math.isfinite(value), name + " must be finite numeric data.")
    require(minimum is None or value >= minimum, name + " is below its minimum.")
    return value


def text(value, name):
    require(isinstance(value, str) and bool(value.strip()), name + " must be a nonempty string.")
    return value


def records(value, name):
    require(isinstance(value, list) and all(isinstance(item, dict) for item in value), name + " must be an object array.")
    return value


def load(path):
    with Path(path).open(encoding="utf-8") as stream:
        return json.load(stream)


def samples(seconds, rate):
    return math.floor(seconds * rate + 0.5)


def gain(value, name):
    db = number(value, name)
    try:
        amplitude = 10 ** (db / 20)
    except OverflowError:
        amplitude = math.inf
    require(0 < amplitude <= 3.402823466e38, name + " cannot be represented by float PCM.")
    return db


def parse_fps(value):
    if isinstance(value, str):
        match = re.fullmatch(r"(\d+)/(\d+)", value.strip())
        require(match is not None, "video.fps must be numeric or an integer ratio.")
        numerator, denominator = map(int, match.groups())
        require(numerator > 0 and denominator > 0, "video.fps ratio must be positive.")
        value = numerator / denominator
    return number(value, "video.fps", 0)


def compile_plan(plan, mix, mix_directory):
    require(isinstance(plan, dict) and type(plan.get("schema_version")) is int and plan["schema_version"] == 1, "plan.schema_version must be 1.")
    require(isinstance(mix, dict) and type(mix.get("schema_version")) is int and mix["schema_version"] == 1, "mix.schema_version must be 1.")
    video = plan.get("video")
    require(isinstance(video, dict), "video must be an object.")
    duration = number(video.get("duration"), "video.duration", 0)
    fps = parse_fps(video.get("fps"))
    require(duration > 0 and fps > 0, "video duration and fps must be positive.")
    require(video.get("audio") in ("required", "optional", "forbidden"), "video.audio must declare required, optional, or forbidden.")
    rate = mix.get("sample_rate", 48000)
    require(type(rate) is int and 8000 <= rate <= 192000, "sample_rate must be an integer from 8000 to 192000.")
    total_samples = samples(duration, rate)
    require(total_samples > 0, "The film must contain at least one audio sample.")
    master_gain = gain(mix.get("master_gain_db", 0), "master_gain_db")
    event_times = {}
    for event in records(plan.get("events"), "events"):
        identity = text(event.get("id"), "event.id")
        require(identity not in event_times, "Duplicate event: " + identity)
        text(event.get("kind"), "event.kind")
        at = number(event.get("at"), "event.at", 0)
        require(at <= duration, "Event exceeds video.duration: " + identity)
        event_times[identity] = at
    sources = {}
    for source in records(mix.get("sources"), "sources"):
        identity = text(source.get("cue"), "source.cue")
        require(identity not in sources, "Duplicate source for cue: " + identity)
        sources[identity] = source
    cue_ids, schedule, markers = set(), [], []
    cues = records(plan.get("sound_cues"), "sound_cues")
    require(video["audio"] != "forbidden" or not cues, "A forbidden audio track cannot contain sound cues.")
    for cue in cues:
        identity = text(cue.get("id"), "cue.id")
        require(identity not in cue_ids, "Duplicate cue: " + identity)
        cue_ids.add(identity)
        event = text(cue.get("event"), "cue.event")
        require(event in event_times, "Unknown event: " + event)
        offset = number(cue.get("offset", 0), "cue.offset")
        length = number(cue.get("duration", 0), "cue.duration", 0)
        anchor = number(cue.get("asset_anchor", 0), "cue.asset_anchor", 0)
        require((length == 0 and anchor == 0) or anchor < length, "asset_anchor must lie inside the retained cue: " + identity)
        anchor_at = event_times[event] + offset
        at = anchor_at - anchor
        require(math.isfinite(at + length) and at >= -1e-9 and at + length <= duration + 1e-9,
                "Cue starts before zero or ends beyond video.duration: " + identity)
        at = max(0, at)
        if length == 0:
            markers.append({"id": identity, "event": event, "at": at})
            continue
        require(identity in sources, "Missing source for cue: " + identity)
        source = sources.pop(identity)
        path = text(source.get("path"), "source.path")
        require(not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", path), "Only local source paths are supported.")
        path = str((Path(mix_directory) / path).resolve())
        trim = number(source.get("trim_start", 0), "source.trim_start", 0)
        level = gain(source.get("gain_db", 0), "source.gain_db")
        fade_in = number(source.get("fade_in", 0), "source.fade_in", 0)
        fade_out = number(source.get("fade_out", 0), "source.fade_out", 0)
        require(fade_in + fade_out <= length + 1e-9, "Cue fades overlap: " + identity)
        start_sample = samples(at, rate)
        end_sample = samples(at + length, rate)
        count = end_sample - start_sample
        anchor_sample = samples(anchor, rate)
        require(count > 0 and anchor_sample < count, "Cue or anchor is too short for the selected sample rate: " + identity)
        schedule.append({
            "id": identity, "event": event, "path": path, "at": at,
            "duration": length, "anchor_at": anchor_at, "asset_anchor": anchor,
            "start_sample": start_sample, "sample_count": count,
            "source_start_sample": samples(trim, rate), "gain_db": level,
            "fade_in_samples": samples(fade_in, rate), "fade_out_samples": samples(fade_out, rate),
            "anchor_error_ms": ((start_sample + anchor_sample) / rate - anchor_at) * 1000,
        })
    require(not sources, "Sources refer to unknown or zero-duration cues: " + ", ".join(sorted(sources)))
    return {"schema_version": 1, "duration": duration, "fps": fps, "audio": video["audio"],
            "sample_rate": rate, "total_samples": total_samples, "master_gain_db": master_gain,
            "cues": schedule, "markers": markers, "listening_review": "not-reviewed"}


def run(arguments):
    try:
        result = subprocess.run(arguments, capture_output=True, text=True, check=False)
    except FileNotFoundError as error:
        raise ValueError("Required executable is unavailable: " + arguments[0]) from error
    if result.returncode:
        raise ValueError(arguments[0] + " failed: " + result.stderr[-4000:].strip())
    return result


def probe(path):
    require(Path(path).is_file(), "Media file is missing: " + str(path))
    data = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)]).stdout)
    streams = [stream for stream in data.get("streams", []) if stream.get("codec_type") == "audio"]
    require(bool(streams), "Media contains no audio stream: " + str(path))
    return data, streams[0]


def stream_duration(stream):
    value = stream.get("duration")
    if value is not None:
        try:
            value = float(value)
            if math.isfinite(value) and value >= 0:
                return value
        except (TypeError, ValueError):
            pass
    if stream.get("duration_ts") is not None and stream.get("time_base"):
        numerator, denominator = map(int, stream["time_base"].split("/"))
        return float(stream["duration_ts"]) * numerator / denominator
    raise ValueError("Audio duration is unavailable; decode this source to a PCM WAV before rendering.")


def render(schedule, output):
    output = Path(output).resolve()
    require(output.suffix.lower() == ".wav", "Render output must use the .wav extension.")
    require(not output.exists(), "Refusing to overwrite: " + str(output))
    require(bool(schedule["cues"]), "No audible cues were supplied; render intentional silence in the project's explicit silent workflow.")
    rate, total = schedule["sample_rate"], schedule["total_samples"]
    inputs, filters, labels = [], [], []
    durations = {}
    for index, cue in enumerate(schedule["cues"]):
        path = cue["path"]
        if path not in durations:
            _, stream = probe(path)
            durations[path] = stream_duration(stream)
        source_end = cue["source_start_sample"] + cue["sample_count"]
        require(source_end / rate <= durations[path] + 1 / rate,
                "Source is shorter than its retained cue: " + cue["id"])
        inputs.extend(["-i", path])
        chain = ["asetpts=N/SR/TB", f"aresample={rate}",
                 f"aformat=sample_fmts=fltp:sample_rates={rate}:channel_layouts=stereo",
                 f"atrim=start_sample={cue['source_start_sample']}:end_sample={source_end}",
                 "asetpts=N/SR/TB", f"volume={cue['gain_db']:.17g}dB"]
        if cue["fade_in_samples"]:
            chain.append(f"afade=t=in:ss=0:ns={cue['fade_in_samples']}")
        if cue["fade_out_samples"]:
            chain.append(f"afade=t=out:ss={cue['sample_count'] - cue['fade_out_samples']}:ns={cue['fade_out_samples']}")
        chain.append(f"adelay=delays={cue['start_sample']}S:all=1")
        label = f"cue{index}"
        filters.append(f"[{index}:a:0]" + ",".join(chain) + f"[{label}]")
        labels.append(f"[{label}]")
    filters.append("".join(labels) + f"amix=inputs={len(labels)}:duration=longest:dropout_transition=0:normalize=0,"
                   f"volume={schedule['master_gain_db']:.17g}dB,apad=whole_len={total},atrim=end_sample={total},asetpts=N/SR/TB[out]")
    output.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary = tempfile.mkstemp(prefix=".audio-plan-", suffix=".wav", dir=output.parent)
    os.close(descriptor)
    try:
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y", *inputs,
             "-filter_complex", ";".join(filters), "-map", "[out]", "-c:a", "pcm_f32le", "-ar", str(rate),
             "-ac", "2", "-f", "wav", temporary])
        # Link only the completed private temporary file. An existing target is never replaced.
        os.link(temporary, output)
    finally:
        Path(temporary).unlink(missing_ok=True)
    return {"status": "rendered", "path": str(output), "sample_rate": rate,
            "samples": total, "channels": 2, "codec": "pcm_f32le",
            "processing": "explicit cue gain and fades; no normalization, compression, or limiter",
            "technical_inspection": "not-performed", "listening_review": "not-reviewed"}


def mono_comparison(metadata, rate):
    """Compare mean channel power with the power of (L+R)/2 in decoded time."""
    windows, start = [], 0
    for block in re.split(r"^frame:", metadata, flags=re.MULTILINE)[1:]:
        fields = dict(re.findall(r"^lavfi\.astats\.([^=\n]+)=(\S+)", block, re.MULTILINE))
        count = int(float(fields["Overall.Number_of_samples"]))
        levels = [float(fields[f"{channel}.RMS_level"]) for channel in (1, 2, 3)]
        require(0 < count <= rate and all(math.isfinite(x) or x == -math.inf for x in levels),
                "Invalid FFmpeg mono comparison data.")
        left, right, mono = levels
        power = (10 ** (left / 10) + 10 ** (right / 10)) / 2
        stereo_db = 10 * math.log10(power) if power else None
        mono_db = mono if math.isfinite(mono) else None
        windows.append({
            "start_seconds": start / rate, "end_seconds": (start + count) / rate,
            "stereo_rms_dbfs": stereo_db, "mono_rms_dbfs": mono_db,
            "loss_db": round(stereo_db - mono_db, 6) if power and mono_db is not None else None,
            "cancelled": bool(power) and mono_db is None,
        })
        start += count
    require(windows, "FFmpeg returned no mono comparison windows.")
    return {"clock": "decoded sample zero", "mix": "(L+R)/2", "windows": windows}


def inspect(path):
    path = Path(path).resolve()
    data, stream = probe(path)
    rate = int(stream["sample_rate"])
    stereo = stream.get("channels") == 2
    filters = ["-map", "0:a:0", "-af", "loudnorm=print_format=json"]
    if stereo:
        # Measure the unprocessed channels and their mono sum in one decode.
        # Map both outputs to the null muxer. An internal anullsink can leave
        # FFmpeg 7.1 without a schedulable input as loudnorm drains short clips.
        graph = ("[0:a:0]asplit[full][pair];[full]loudnorm=print_format=json[out];"
                 f"[pair]aformat=sample_fmts=dblp:sample_rates={rate},asetnsamples=n={rate}:p=0,"
                 "pan=3.0|c0=c0|c1=c1|c2=0.5*c0+0.5*c1,"
                 "astats=metadata=1:reset=1:measure_perchannel=RMS_level:measure_overall=Number_of_samples,"
                 "ametadata=mode=print:file=-[stats]")
        filters = ["-filter_complex", graph, "-map", "[out]", "-map", "[stats]"]
    result = run(["ffmpeg", "-hide_banner", "-nostdin", "-i", str(path), *filters, "-vn", "-f", "null", "-"])
    blocks = re.findall(r'\{\s*"input_i"\s*:[^{}]+\}', result.stderr, re.DOTALL)
    require(bool(blocks), "FFmpeg returned no input loudness measurement.")
    raw = json.loads(blocks[-1])
    def measurement(key):
        value = float(raw[key])
        return value if math.isfinite(value) else None
    integrated, peak = measurement("input_i"), measurement("input_tp")
    return {"status": "measured", "media": str(path), "selected_audio_stream": stream.get("index"),
            "codec": stream.get("codec_name"), "sample_rate": rate,
            "mono_fold_down": mono_comparison(result.stdout, rate) if stereo else None,
            "channels": stream.get("channels"), "channel_layout": stream.get("channel_layout"),
            "audio_start_time": stream.get("start_time"), "audio_duration": stream.get("duration"),
            "container_duration": data.get("format", {}).get("duration"),
            "integrated_lufs": integrated, "true_peak_dbfs": peak,
            "loudness_range_lu": measurement("input_lra"), "threshold_lufs": measurement("input_thresh"),
            "digital_silence": raw["input_tp"].lower() == "-inf",
            "integrated_status": "measured" if integrated is not None else "below-gate-or-too-short",
            "true_peak_over_zero": peak is not None and peak > 0,
            "measurement_basis": "input statistics from FFmpeg loudnorm; processed output discarded",
            "listening_review": {key: "not-reviewed" for key in
                                 ("intelligibility", "pronunciation", "sound_alignment", "mix_balance", "mono_mobile")}}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("compile", "render"):
        command = commands.add_parser(name)
        command.add_argument("--plan", required=True)
        command.add_argument("--mix", required=True)
        if name == "render":
            command.add_argument("--out", required=True)
    commands.add_parser("inspect").add_argument("--media", required=True)
    args = parser.parse_args(argv)
    try:
        if args.command == "inspect":
            result = inspect(args.media)
        else:
            schedule = compile_plan(load(args.plan), load(args.mix), Path(args.mix).resolve().parent)
            result = render(schedule, args.out) if args.command == "render" else schedule
        print(json.dumps(result, ensure_ascii=False, allow_nan=False, indent=2))
    except (ValueError, OSError, OverflowError, KeyError, ZeroDivisionError) as error:
        print("Audio plan failed: " + str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
