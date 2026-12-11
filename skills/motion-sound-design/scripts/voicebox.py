"""Render one dry take with Voicebox on this machine. No third-party client needed."""

import argparse
from array import array
import io
import json
from pathlib import Path
import sys
import unicodedata
from urllib.error import HTTPError
from urllib.request import build_opener, HTTPRedirectHandler, ProxyHandler, Request
import wave


class LocalOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def pacing(samples, rate, channels, line):
    """Locate quiet stretches for listening. No trimming or speech recognition."""
    frames = len(samples) // channels
    window = max(1, round(rate * 0.02))
    powers = []
    for start in range(0, frames, window):
        block = samples[start * channels:(start + window) * channels]
        powers.append(sum(x * x for x in block) / len(block))

    # 40 dB below the loudest window. Sum energy across channels, avoiding phase cancellation.
    floor = max(powers) / 10000
    active = [i * window for i, power in enumerate(powers) if power >= floor]
    first, last = active[0], min(frames, active[-1] + window)
    gaps = []
    for left, right in zip(active, active[1:]):
        start = left + window
        if (right - start) / rate >= 0.300:
            gaps.append({"start_s": round(start / rate, 6), "end_s": round(right / rate, 6),
                         "duration_s": round((right - start) / rate, 6)})
    han = sum(unicodedata.name(c, "").startswith("CJK UNIFIED IDEOGRAPH-") for c in line)
    return {"leading_quiet_s": round(first / rate, 6),
            "trailing_quiet_s": round((frames - last) / rate, 6),
            "internal_quiet": gaps,
            "longest_internal_quiet_s": max((g["duration_s"] for g in gaps), default=0),
            "han_count": han, "han_per_second": round(han * rate / (last - first), 2) if han else None}


def measure(data, line=None):
    with wave.open(io.BytesIO(data)) as wav:
        if wav.getsampwidth() != 2:
            raise ValueError("Expected 16-bit PCM from Voicebox")
        frames, rate, channels = wav.getnframes(), wav.getframerate(), wav.getnchannels()
        samples = array("h", wav.readframes(frames))
    if sys.byteorder == "big":
        samples.byteswap()
    if len(samples) != frames * channels or not frames or not rate or max(map(abs, samples)) < 32:
        raise ValueError("Empty, truncated or effectively silent take")
    timing = {"frames": frames, "sample_rate": rate, "duration_s": round(frames / rate, 6)}
    if line is not None:
        timing["pacing"] = pacing(samples, rate, channels, line)
    return timing


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New WAV file. Read the spoken line from stdin.")
    parser.add_argument("--voice", required=True, help="Exact ID from /v1/audio/voices")
    parser.add_argument("--model", required=True, help="Matching engine or variant from /v1/models")
    parser.add_argument("--instructions", help="Acting direction for a supported model, separate from dialogue")
    parser.add_argument("--speed", type=float, default=1.0)
    parser.add_argument("--port", type=int, default=17493)
    args = parser.parse_args()
    line = sys.stdin.read().strip()
    if not line or not 0.25 <= args.speed <= 4 or not 1 <= args.port <= 65535:
        parser.error("Supply text, a speed from 0.25 to 4 and a valid port")
    if args.output.suffix.lower() != ".wav" or args.output.exists():
        parser.error("Choose a fresh .wav filename")
    settings = {"model": args.model, "voice": args.voice, "speed": args.speed}
    if args.instructions:
        if args.model in {"kokoro", "qwen-custom-voice-0.6B"} or args.voice.startswith("kokoro:"):
            parser.error("This voice ignores acting instructions. Use a compatible model such as Qwen CustomVoice 1.7B.")
        settings["instructions"] = args.instructions
    request = Request(
        f"http://127.0.0.1:{args.port}/v1/audio/speech",
        data=json.dumps(dict(settings, input=line, response_format="wav")).encode(),
        headers={"Content-Type": "application/json"},
    )
    try:
        client = build_opener(ProxyHandler({}), LocalOnly())
        with client.open(request, timeout=300) as response:
            data = response.read()
        timing = measure(data, line)
        with args.output.open("xb") as f:
            f.write(data)
    except HTTPError as exc:
        parser.error(f"Voicebox HTTP {exc.code} {exc.read(512).decode(errors='replace')}")
    except (OSError, ValueError, EOFError, wave.Error) as exc:
        parser.error(f"Voicebox take failed ({exc}). Check the local service, model and output path.")
    print(json.dumps(dict(settings, file=str(args.output), **timing), ensure_ascii=False))


if __name__ == "__main__":
    main()
