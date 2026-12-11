#!/usr/bin/env python3
"""Render a trusted fixed-tempo Strudel score using @strudel/web 1.4.0 and Chromium."""
import argparse
import json
import os
from pathlib import Path
import wave

RENDER = """async ({code, seconds}) => {
    const repl = await strudel.initStrudel({onEvalError: e => {throw e}});
    const pattern = await repl.evaluate(code, false);
    const cps = repl.scheduler.cps;
    if (!pattern?.queryArc || !Number.isFinite(cps) || cps <= 0)
        throw Error('Expected a pattern and a positive constant tempo');
    const end = cps * seconds;
    const events = pattern.queryArc(0, end, {_cps: cps})
        .filter(h => h.hasOnset())
        .map(h => {
            h.ensureObjectValue();
            if (h.value.cps !== undefined) throw Error('Use one setcps() for the full score');
            return {time: Number(h.whole.begin) / cps, duration: h.duration / cps, value: h.value};
        })
        .sort((a,b) => a.time - b.time);
    if (!events.length) throw Error('No events within render range');
    if (strudel.getAudioContext().state === "closed") strudel.setAudioContext(new AudioContext());
    await strudel.renderPatternAudio(pattern, cps, 0, end, 48000, 128, false, 'score');
    return JSON.stringify(events);
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("score", type=Path)
    parser.add_argument("wav", type=Path)
    parser.add_argument("--seconds", required=True, type=float)
    parser.add_argument("--events", type=Path)
    parser.add_argument("--bundle", type=Path,
                        default=os.getenv("STRUDEL_BUNDLE") or Path(__file__).with_name("strudel-web.js"))
    args = parser.parse_args()
    if not 0 < args.seconds < float("inf"):
        parser.error("duration must be finite and positive")
    events = args.events or args.wav.with_suffix(".json")
    if len({path.resolve() for path in [args.wav, events, args.score, args.bundle]}) < 4:
        parser.error("use distinct paths for score, bundle, WAV and events")
    if not args.score.is_file() or not args.bundle.is_file():
        parser.error("expected an existing score and @strudel/web bundle")
    try:
        from playwright.sync_api import Error, sync_playwright
    except ImportError:
        parser.error("install playwright and Chromium to render audio")
    try:
        render(args, events, sync_playwright)
    except (Error, OSError, wave.Error) as err:
        raise SystemExit(str(err))


def render(args, events, sync_playwright):
    code = args.score.read_text(encoding="utf8")
    errors, downloads = [], []

    def inspect_message(msg):
        if msg.type == "error" or "] error:" in msg.text.lower():
            errors.append(msg.text)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        page = browser.new_page()
        page.on("console", inspect_message)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("download", lambda item: downloads.append(item))
        # Local secure origin for AudioWorklet. No network samples or server.
        page.route("**/*", lambda route: route.abort())
        page.route("https://localhost/", lambda route: route.fulfill(
            content_type="text/html", body="<!doctype html>"))
        page.goto("https://localhost/")
        page.add_script_tag(path=args.bundle)
        data = page.evaluate(RENDER, {"code": code, "seconds": args.seconds})
        output = downloads[0] if downloads else page.wait_for_event("download")
        if errors:
            raise SystemExit(errors[0])
        with wave.open(str(output.path())) as audio:
            if audio.getnchannels() != 2 or audio.getframerate() != 48000:
                raise SystemExit("Expected stereo, 48000 Hz")
            if abs(audio.getnframes() - args.seconds * 48000) > 1:
                raise SystemExit("Rendered duration differs from score length")
            if not any(any(chunk) for chunk in iter(lambda: audio.readframes(48000), b"")):
                raise SystemExit("Silent render")
        output.save_as(args.wav)
        browser.close()
    events.write_text(data + "\n", encoding="utf8")
    print(f"{args.wav} + {events} ({len(json.loads(data))} events)")


if __name__ == "__main__":
    main()
