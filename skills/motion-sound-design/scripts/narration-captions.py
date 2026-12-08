#!/usr/bin/env python3
"""Export already-aligned narration captions and keep display copy separate."""
import argparse
from decimal import Decimal, ROUND_HALF_UP
import html
import json
import math
from pathlib import Path
import shutil
import sys
import tempfile


def require(condition, message):
    if not condition:
        raise ValueError(message)


def number(value, name, minimum=0):
    require(type(value) in (int, float) and math.isfinite(value),
            name + " must be finite numeric data, not a boolean.")
    require(value >= minimum, name + " is below its minimum.")
    return value


def text(value, name):
    require(isinstance(value, str) and bool(value.strip()), name + " must be nonempty text.")
    value = value.replace("\r\n", "\n").replace("\r", "\n").strip()
    require(all(line.strip() for line in value.split("\n")), name + " cannot contain an empty line.")
    require(not any(ord(char) < 32 and char not in "\n\t" for char in value),
            name + " contains an unsupported control character.")
    return value


def records(value, name, nonempty=False):
    require(isinstance(value, list) and all(isinstance(item, dict) for item in value),
            name + " must be an object array.")
    require(not nonempty or bool(value), name + " must contain at least one entry.")
    return value


def milliseconds(value):
    return int((Decimal(str(value)) * 1000).to_integral_value(rounding=ROUND_HALF_UP))


def timestamp(value, separator):
    seconds, millis = divmod(value, 1000)
    minutes, seconds = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d}{separator}{millis:03d}"


def characters(value):
    # This declared review metric counts non-whitespace Unicode code points.
    return sum(not char.isspace() for char in value)


def compile_manifest(manifest):
    require(isinstance(manifest, dict), "Manifest must be an object.")
    require(type(manifest.get("schema_version")) is int and manifest["schema_version"] == 1,
            "schema_version must be 1.")
    duration = number(manifest.get("duration"), "duration")
    require(duration > 0 and milliseconds(duration) > 0, "duration must be at least one output millisecond.")
    review = manifest.get("review", {})
    require(isinstance(review, dict), "review must be an object.")
    require(set(review) <= {"caption_cps_limit", "display_cps_limit", "max_caption_lines"},
            "Unknown review setting.")
    for field in ("caption_cps_limit", "display_cps_limit"):
        if field in review:
            require(number(review[field], "review." + field) > 0, field + " must be positive.")
    line_limit = review.get("max_caption_lines", 2)
    require(type(line_limit) is int and line_limit > 0, "max_caption_lines must be a positive integer.")
    units, captions, warnings, identities = [], [], [], set()
    previous_unit_end = previous_caption_end = 0
    previous_caption_end_ms = 0

    def warn(unit_id, kind, message, caption_index=None):
        item = {"unit_id": unit_id, "kind": kind, "message": message}
        if caption_index is not None:
            item["caption_index"] = caption_index
        warnings.append(item)

    for source in records(manifest.get("units"), "units", nonempty=True):
        identity = text(source.get("id"), "unit.id")
        require("\n" not in identity and identity not in identities, "Duplicate or multiline unit id: " + identity)
        identities.add(identity)
        start = number(source.get("start"), identity + ".start")
        end = number(source.get("end"), identity + ".end")
        require(start < end <= duration, "Invalid unit interval or duration overrun: " + identity)
        require(start >= previous_unit_end, "Units must be ordered and non-overlapping: " + identity)
        previous_unit_end = end
        spoken = text(source.get("spoken_text"), identity + ".spoken_text")
        unit = {"id": identity, "start": start, "end": end, "spoken_text": spoken, "stress": []}
        for mark in records(source.get("stress", []), identity + ".stress"):
            at = number(mark.get("time"), identity + ".stress.time")
            require(start <= at < end, "Stress must lie within its unit: " + identity)
            unit["stress"].append({"text": text(mark.get("text"), identity + ".stress.text"), "time": at})
        if "display_text" in source:
            display = text(source["display_text"], identity + ".display_text")
            readable = number(source.get("fully_readable_at", start), identity + ".fully_readable_at")
            display_end = number(source.get("display_end", end), identity + ".display_end")
            require(start <= readable < display_end <= duration,
                    "Invalid fully readable display interval: " + identity)
            hold = display_end - readable
            cps = characters(display) / hold
            unit.update({"display_text": display, "fully_readable_at": readable,
                         "display_end": display_end, "readable_seconds": hold, "display_cps": cps})
            if "display_cps_limit" in review and cps > review["display_cps_limit"]:
                warn(identity, "display-reading-rate", "Display text exceeds the project's declared reading-rate limit.")
        else:
            require("fully_readable_at" not in source and "display_end" not in source,
                    "Display timing requires display_text: " + identity)
        source_captions = source.get("captions", [{"start": start, "end": end, "text": spoken}])
        for entry in records(source_captions, identity + ".captions", nonempty=True):
            cue_start = number(entry.get("start"), identity + ".caption.start")
            cue_end = number(entry.get("end"), identity + ".caption.end")
            require(start <= cue_start < cue_end <= end, "Caption must lie within its unit: " + identity)
            require(cue_start >= previous_caption_end, "Captions must be ordered and non-overlapping: " + identity)
            start_ms, end_ms = milliseconds(cue_start), milliseconds(cue_end)
            require(start_ms < end_ms, "Caption collapses after millisecond rounding: " + identity)
            require(start_ms >= previous_caption_end_ms, "Caption overlaps after millisecond rounding: " + identity)
            previous_caption_end, previous_caption_end_ms = cue_end, end_ms
            cue_text = text(entry.get("text"), identity + ".caption.text")
            line_count = len(cue_text.split("\n"))
            cps = characters(cue_text) / ((end_ms - start_ms) / 1000)
            index = len(captions) + 1
            captions.append({"index": index, "unit_id": identity, "start": cue_start, "end": cue_end,
                             "start_ms": start_ms, "end_ms": end_ms, "text": cue_text,
                             "line_count": line_count, "caption_cps": cps})
            if line_count > line_limit:
                warn(identity, "caption-lines", "Caption exceeds the project's declared line-count limit.", index)
            if "caption_cps_limit" in review and cps > review["caption_cps_limit"]:
                warn(identity, "caption-reading-rate", "Caption exceeds the project's declared reading-rate limit.", index)
        units.append(unit)
    return {"schema_version": 1, "duration": duration, "caption_track": "single-speaker",
            "timebase": "milliseconds; round to nearest, half up", "review": {"max_caption_lines": line_limit, **review},
            "reading_metric": "non-whitespace Unicode code points per second; project review aid",
            "units": units, "captions": captions, "warnings": warnings,
            "alignment_review": "not-reviewed", "listening_review": "not-reviewed", "visual_review": "not-reviewed"}


def render_srt(report):
    return "".join(f"{cue['index']}\n{timestamp(cue['start_ms'], ',')} --> {timestamp(cue['end_ms'], ',')}\n"
                   + cue["text"] + "\n\n" for cue in report["captions"])


def render_vtt(report):
    return "WEBVTT\n\n" + "".join(
        f"{cue['index']}\n{timestamp(cue['start_ms'], '.')} --> {timestamp(cue['end_ms'], '.')}\n"
        + html.escape(cue["text"], quote=False) + "\n\n" for cue in report["captions"])


def write_outputs(report, directory):
    directory = Path(directory).resolve()
    require(not directory.exists(), "Output directory already exists; choose a fresh directory: " + str(directory))
    contents = {"captions.srt": render_srt(report), "captions.vtt": render_vtt(report),
                "narration-review.json": json.dumps(report, ensure_ascii=False, allow_nan=False, indent=2) + "\n"}
    directory.parent.mkdir(parents=True, exist_ok=True)
    staging = Path(tempfile.mkdtemp(prefix=".narration-captions-", dir=directory.parent))
    try:
        for name, content in contents.items():
            (staging / name).write_text(content, encoding="utf-8")
        staging.rename(directory)
    finally:
        shutil.rmtree(staging, ignore_errors=True)
    return {"status": "compiled", "output_directory": str(directory), "files": list(contents),
            "caption_count": len(report["captions"]), "warning_count": len(report["warnings"]),
            "listening_review": "not-reviewed"}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    command = parser.add_subparsers(dest="command", required=True).add_parser("compile")
    command.add_argument("manifest")
    command.add_argument("--out-dir", required=True)
    args = parser.parse_args(argv)
    try:
        manifest = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
        result = write_outputs(compile_manifest(manifest), args.out_dir)
        print(json.dumps(result, ensure_ascii=False, allow_nan=False, indent=2))
    except (ValueError, OSError, OverflowError) as error:
        print("Narration captions failed: " + str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
