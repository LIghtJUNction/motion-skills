#!/usr/bin/env python3
"""Measure audio sections without inferring words, instruments, beats or causes."""
import argparse
import array
from contextlib import contextmanager
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import tempfile

WINDOW = 2048
HOP = 1024


def require(condition, message):
    if not condition:
        raise ValueError(message)


@contextmanager
def pipe(arguments, text=False):
    with tempfile.TemporaryFile() as errors:
        process = subprocess.Popen(arguments, stdout=subprocess.PIPE, stderr=errors, text=text)
        try:
            yield process.stdout
            code = process.wait()
            if code:
                errors.seek(0, 2)
                errors.seek(max(0, errors.tell() - 4000))
                raise ValueError(arguments[0] + " failed: " + errors.read().decode("utf-8", "replace").strip())
        finally:
            process.stdout.close()
            if process.poll() is None:
                process.kill()
            process.wait()


def probe(path):
    result = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0",
                             "-show_entries", "stream=index,codec_name,sample_rate,channels,start_time,duration:format=start_time,duration",
                             "-of", "json", str(path)], text=True, capture_output=True)
    require(result.returncode == 0, "FFprobe failed: " + result.stderr[-4000:].strip())
    data = json.loads(result.stdout)
    require(bool(data.get("streams")), "Media contains no audio stream.")
    stream = data["streams"][0]
    require(stream.get("channels") in (1, 2), "Analyze mono or stereo; prepare an intentional downmix for multichannel material.")
    require(int(stream.get("sample_rate", 0)) > 0, "Audio sample rate is unavailable.")
    return stream, data.get("format", {})


def db(amplitude):
    return 20 * math.log10(amplitude) if amplitude > 0 else None


def accumulator(channels):
    return {"n": 0, "sum": [0.0] * channels, "square": [0.0] * channels, "cross": 0.0, "peak": 0.0}


def finish(values, start, rate, channels):
    count = values["n"]
    squares = sum(values["square"])
    rms = math.sqrt(squares / (count * channels))
    stereo = None
    if channels == 2:
        left, right = values["square"]
        covariance = values["cross"] - values["sum"][0] * values["sum"][1] / count
        variance = [max(0, values["square"][c] - values["sum"][c] ** 2 / count) for c in range(2)]
        denominator = math.sqrt(variance[0] * variance[1])
        correlation = max(-1, min(1, covariance / denominator)) if denominator > 0 else None
        side = max(0, (left + right - 2 * values["cross"]) / 4)
        mid = max(0, (left + right + 2 * values["cross"]) / 4)
        stereo = {"correlation": correlation, "side_energy_fraction": side / (side + mid) if side + mid > 0 else None}
    return {"start_sample": start, "end_sample": start + count, "sample_count": count,
            "start_seconds": start / rate, "end_seconds": (start + count) / rate,
            "rms": rms, "rms_dbfs": db(rms), "sample_peak": values["peak"],
            "sample_peak_dbfs": db(values["peak"]), "digital_silence": values["peak"] == 0,
            "stereo": stereo}


def section_levels(path, rate, channels, section_samples):
    command = ["ffmpeg", "-hide_banner", "-v", "error", "-nostdin", "-i", str(path), "-map", "0:a:0",
               "-vn", "-af", "asetpts=N/SR/TB", "-ar", str(rate), "-ac", str(channels), "-f", "f32le", "-"]
    sections, values, start, carry = [], accumulator(channels), 0, b""
    with pipe(command) as stream:
        while True:
            chunk = stream.read(65536)
            if not chunk:
                break
            chunk = carry + chunk
            complete = len(chunk) // (channels * 4) * (channels * 4)
            carry = chunk[complete:]
            samples = array.array("f")
            samples.frombytes(chunk[:complete])
            if sys.byteorder != "little":
                samples.byteswap()
            for index in range(0, len(samples), channels):
                for channel in range(channels):
                    value = samples[index + channel]
                    require(math.isfinite(value), "Decoded audio contains nonfinite samples.")
                    values["sum"][channel] += value
                    values["square"][channel] += value * value
                    values["peak"] = max(values["peak"], abs(value))
                if channels == 2:
                    values["cross"] += samples[index] * samples[index + 1]
                values["n"] += 1
                if values["n"] == section_samples:
                    sections.append(finish(values, start, rate, channels))
                    start += values["n"]
                    values = accumulator(channels)
    require(not carry, "Decoded PCM ended inside a sample frame.")
    if values["n"]:
        sections.append(finish(values, start, rate, channels))
    require(bool(sections), "No audio samples were decoded.")
    return sections


def section_spectrum(path, rate, channels, sections, section_samples):
    chain = (f"asetpts=N/SR/TB,aspectralstats=win_size={WINDOW}:win_func=hann:overlap=0.5:"
             "measure=mean+centroid+rolloff,ametadata=mode=print:file=-")
    command = ["ffmpeg", "-hide_banner", "-v", "error", "-nostdin", "-i", str(path), "-map", "0:a:0",
               "-vn", "-af", chain, "-f", "null", "-"]
    totals = [{"centroid": 0.0, "rolloff": 0.0, "count": 0} for _ in sections]
    frame, values = None, {}

    def collect():
        if frame is None:
            return
        index = frame // section_samples
        if index < 0 or index >= len(sections):
            return
        section = sections[index]
        # A conservative full-window guard removes warm-up, tail and section-edge frames.
        if frame - WINDOW < section["start_sample"] or frame + WINDOW > section["end_sample"]:
            return
        for channel in range(1, channels + 1):
            item = values.get(channel, {})
            if item.get("mean", 0) <= 0:
                continue
            if not all(key in item and math.isfinite(item[key]) and item[key] >= 0 for key in ("centroid", "rolloff")):
                continue
            totals[index]["centroid"] += item["centroid"]
            totals[index]["rolloff"] += item["rolloff"]
            totals[index]["count"] += 1

    with pipe(command, text=True) as stream:
        for line in stream:
            if line.startswith("frame:"):
                collect()
                match = re.search(r"\bpts_time:([^\s]+)", line)
                frame = round(float(match[1]) * rate) if match else None
                values = {}
            else:
                match = re.fullmatch(r"lavfi\.aspectralstats\.(\d+)\.(mean|centroid|rolloff)=([^\s]+)\s*", line)
                if match:
                    values.setdefault(int(match[1]), {})[match[2]] = float(match[3])
    collect()
    for section, total in zip(sections, totals):
        count = total["count"]
        section["spectrum"] = {"centroid_hz_mean": total["centroid"] / count if count else None,
                               "rolloff_hz_mean": total["rolloff"] / count if count else None,
                               "nonzero_channel_windows": count}


def analyze(media, section_seconds=1):
    require(type(section_seconds) in (int, float) and math.isfinite(section_seconds) and section_seconds > 0,
            "section-seconds must be a positive finite number.")
    path = Path(media).resolve()
    require(path.is_file(), "Media file is missing: " + str(path))
    stream, container = probe(path)
    rate, channels = int(stream["sample_rate"]), stream["channels"]
    section_samples = max(1, math.floor(section_seconds * rate + 0.5))
    require(section_samples >= 1, "Section length must include a sample.")
    sections = section_levels(path, rate, channels, section_samples)
    section_spectrum(path, rate, channels, sections, section_samples)
    return {"schema_version": 1, "status": "measured", "media": str(path), "audio_stream": stream,
            "container": container, "sample_rate": rate, "channels": channels,
            "decoded_sample_count": sections[-1]["end_sample"], "decoded_duration_seconds": sections[-1]["end_seconds"],
            "clock": "decoded sample zero; sample intervals are half-open; original PTS starts are metadata only",
            "requested_section_seconds": section_seconds, "section_samples": section_samples,
            "actual_section_seconds": section_samples / rate,
            "spectral_analysis": {"window_samples": WINDOW, "hop_samples": HOP, "window_function": "hann",
                                  "boundary_guard_samples": WINDOW, "aggregation": "equal mean of nonzero channel windows"},
            "sections": sections, "listening_review": "not-reviewed",
            "limitations": ["Decoded sample time is not an automatic mapping to video presentation timestamps.",
                            "Codec delay and padding can make decoded duration differ from presentation duration.",
                            "Section RMS and sample peak are not LUFS, true peak, or exact onset times.",
                            "Spectrum uses windowed summaries; short and silent sections may have no eligible windows.",
                            "Spectral and stereo changes do not identify instruments, speech, beats, or production processing."]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--media", required=True)
    parser.add_argument("--section-seconds", type=float, default=1)
    args = parser.parse_args()
    try:
        print(json.dumps(analyze(args.media, args.section_seconds), ensure_ascii=False, allow_nan=False, indent=2))
        return 0
    except (ValueError, OSError, OverflowError) as error:
        print("Reference audio failed: " + str(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
