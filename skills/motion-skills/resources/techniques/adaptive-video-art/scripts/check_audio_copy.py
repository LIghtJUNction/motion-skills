"""Verify an AAC stream copy in a short MP4 edit without printing media data."""
import argparse
from fractions import Fraction
import json
from pathlib import Path
import subprocess


FIELDS = (
    "stream=codec_name,profile,sample_rate,channels,channel_layout,time_base,"
    "start_pts,duration_ts,extradata_size,extradata_hash:stream_side_data:"
    "packet=pts,dts,duration,size,flags,data_hash:packet_side_data"
)


def probe(path, index=0):
    """Read a zero-based audio stream, including priming and end padding."""
    if index < 0:
        raise ValueError("Use a nonnegative audio stream index")
    result = subprocess.run([
        "ffprobe", "-v", "error", "-select_streams", f"a:{index}",
        "-show_data_hash", "sha256", "-show_entries", FIELDS,
        "-of", "json", str(Path(path).resolve(strict=True))
    ], capture_output=True, check=True)
    if result.stderr:
        raise ValueError("Probe reported a media error")
    doc = json.loads(result.stdout)
    streams, packets = doc.get("streams", []), doc.get("packets", [])
    if len(streams) != 1 or not packets:
        raise ValueError("Selected audio track is missing or empty")
    stream = streams[0]
    if (stream.get("codec_name") != "aac" or not stream.get("extradata_hash")
            or not stream.get("channels") or not stream.get("sample_rate")):
        raise ValueError("Expected AAC with readable decoder configuration")
    try:
        tick = Fraction(stream.pop("time_base"))
        stream["start_pts"] = int(stream["start_pts"]) * tick
        stream["duration_ts"] = int(stream["duration_ts"]) * tick
        for packet in packets:
            if not packet.get("data_hash") or int(packet["size"]) <= 0:
                raise ValueError("Missing packet payload or digest")
            for field in ("pts", "dts", "duration"):
                packet[field] = int(packet[field]) * tick
            if tick <= 0 or packet["duration"] <= 0:
                raise ValueError("Invalid packet timing")
    except (KeyError, TypeError, ZeroDivisionError) as error:
        raise ValueError("Incomplete stream or packet metadata") from error
    return stream, packets


def verify(source, output, index=0, output_index=0):
    before, original = probe(source, index)
    after, copied = probe(output, output_index)
    if len(original) != len(copied):
        raise ValueError("Audio packet count changed")
    for number, (a, b) in enumerate(zip(original, copied), 1):
        if a != b:
            fields = sorted(k for k in a.keys() | b.keys() if a.get(k) != b.get(k))
            raise ValueError(f"Audio packet {number} changed ({', '.join(fields)})")
    if before != after:
        raise ValueError("Audio configuration, start or presentation length changed")
    return len(original)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source")
    cli.add_argument("output")
    cli.add_argument("--index", type=int, default=0, help="Source audio index")
    cli.add_argument("--output-index", type=int, default=0, help="Output audio index")
    args = cli.parse_args()
    try:
        count = verify(args.source, args.output, args.index, args.output_index)
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        cli.exit(1, f"Audio copy unverified. {error}\n")
    print(f"Verified AAC configuration, timing and {count} audio packets.")
