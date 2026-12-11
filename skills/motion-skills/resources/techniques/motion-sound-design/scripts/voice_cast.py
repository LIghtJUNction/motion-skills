#!/usr/bin/env python3
"""Find, audition and reuse Motion Skills voices with local Voicebox."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from urllib.error import HTTPError
from urllib.request import build_opener, ProxyHandler, Request

from voicebox import LocalOnly

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "assets/voice-catalog.json"


def catalog():
    return json.loads(CATALOG.read_text(encoding="utf-8"))["voices"]


def find(rows, query="", language=None, gender=None, engine=None):
    for row in rows:
        if language and language not in (row["language"], row.get("locale")):
            continue
        if gender and row["gender"] != gender:
            continue
        if engine and not row["id"].startswith(engine):
            continue
        haystack = " ".join(str(value) for value in row.values()).casefold()
        if all(term in haystack for term in query.casefold().split()):
            yield row


class Service:
    def __init__(self, port):
        if not 1 <= port <= 65535:
            raise ValueError("Invalid local port")
        self.url = f"http://127.0.0.1:{port}"
        self.client = build_opener(ProxyHandler({}), LocalOnly())

    def __call__(self, path, body=None):
        data = None if body is None else json.dumps(body).encode()
        request = Request(self.url + path, data=data, headers={"Content-Type": "application/json"})
        with self.client.open(request, timeout=30) as response:
            return json.load(response)


def profile(row, profiles, api, create=False):
    if "voice" in row:
        return row["voice"]
    name = f"Motion {row['id']} {row['name']}"
    body = dict(name=name, language=row["language"], voice_type="designed",
                design_prompt=row["design"], default_engine="qwen_voice_design")
    matches = [p for p in profiles if p["name"].casefold() == name.casefold()]
    if matches:
        if len(matches) != 1 or any(matches[0].get(k) != body[k]
                                    for k in ("language", "voice_type", "design_prompt")):
            raise ValueError(f"{name} conflicts with an existing profile. No changes made to it.")
        return matches[0]["id"]
    if not create:
        raise ValueError(f"Missing {name}. Run voice_cast.py register {row['id']} first.")
    saved = api("/profiles", body)
    profiles.append(saved)
    return saved["id"]


def models(api):
    return {m["model_name"]: m for m in api("/models/status")["models"]}


def ready(model):
    return bool(model and model.get("available", True) and
                (model.get("loaded") or model.get("downloaded")))


def render(row, args, api, text):
    if not text or len(text) > 10000:
        raise ValueError("Supply 1 to 10000 spoken characters on stdin")
    if args.output.exists() or args.output.suffix.lower() != ".wav":
        raise ValueError("Choose a new .wav path")
    if args.direction and row["model"] == "kokoro":
        raise ValueError("Kokoro ignores direction. Use D or Q for acted takes.")
    if not ready(models(api).get(row["model"])):
        raise ValueError(f"Check availability and weights for {row['model']}. No fallback selected.")
    voice = row.get("voice") or profile(row, api("/profiles"), api)
    command = [sys.executable, str(ROOT / "scripts/voicebox.py"), "--port", str(args.port),
               "--model", row["model"], "--voice", voice]
    if args.direction:
        command.extend(["--instructions", args.direction])
    command.extend(["--", str(args.output)])
    subprocess.run(command, input=text, text=True, check=True)


def main():
    rows = catalog()
    ids = {r["id"]: r for r in rows}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=17493)
    sub = parser.add_subparsers(dest="cmd", required=True)
    ls = sub.add_parser("list", help="Search the offline catalogue")
    ls.add_argument("query", nargs="?", default="")
    ls.add_argument("--lang", help="Voice language or locale, e.g. zh, en-GB")
    ls.add_argument("--gender", choices=["F", "M"])
    ls.add_argument("--engine", choices=["D", "Q", "K"])
    ls.add_argument("--json", action="store_true")
    sub.add_parser("show").add_argument("id", type=str.upper)
    sub.add_parser("status", help="Inspect local engine metadata without synthesizing")
    reg = sub.add_parser("register", help="Create missing designed profiles only")
    reg.add_argument("ids", nargs="+", type=str.upper, help="D IDs or ALL")
    syn = sub.add_parser("render", help="Read fresh dialogue from stdin")
    syn.add_argument("id", type=str.upper)
    syn.add_argument("output", type=Path)
    syn.add_argument("--direction", help="Acting for this line only")
    args = parser.parse_args()
    if args.cmd == "list":
        chosen = list(find(rows, args.query, args.lang, args.gender, args.engine))
        if args.json:
            print(json.dumps(chosen, ensure_ascii=False, indent=2))
        else:
            for r in chosen:
                print(*(r[k] for k in ("id", "language", "gender", "name", "style", "use")), sep="\t")
        return
    if args.cmd in ("show", "render") and args.id not in ids:
        parser.error(f"Unknown voice {args.id}")
    if args.cmd == "show":
        print(json.dumps(ids[args.id], ensure_ascii=False, indent=2))
        return
    try:
        api = Service(args.port)
        if args.cmd == "status":
            current = models(api)
            for name in sorted({r["model"] for r in rows}):
                item = current.get(name, {})
                print(name, "reported installed" if ready(item) else "missing or unavailable")
            print("Model status does not verify individual preset files. Render a short take.")
        elif args.cmd == "register":
            chosen = [k for k in ids if "design" in ids[k]] if args.ids == ["ALL"] else args.ids
            if any(k not in ids or "design" not in ids[k] for k in chosen):
                parser.error("Use only D IDs or ALL")
            profiles = api("/profiles")
            for key in dict.fromkeys(chosen):
                print(key, profile(ids[key], profiles, api, create=True), flush=True)
        else:
            render(ids[args.id], args, api, sys.stdin.read().strip())
    except HTTPError as exc:
        parser.error(f"Voicebox HTTP {exc.code} at local port {args.port}")
    except (OSError, KeyError, TypeError, ValueError, subprocess.CalledProcessError) as exc:
        parser.error(f"Voicebox operation failed ({exc})")


if __name__ == "__main__":
    main()
