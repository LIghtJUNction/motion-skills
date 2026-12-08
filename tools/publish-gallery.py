#!/usr/bin/env python3
"""Publish the inspected exhibition to its fixed Release without overwriting assets."""
import argparse
import hashlib
import importlib.util
import json
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def gh(*args, input=None):
    return subprocess.check_output(["gh", *args], input=input, text=True)


def tag_commit(repo, tag):
    result = subprocess.run(["gh", "api", "repos/" + repo + "/git/ref/tags/" + tag], capture_output=True, text=True)
    if result.returncode:
        if "HTTP 404" in result.stderr:
            return None
        raise RuntimeError(result.stderr)
    obj = json.loads(result.stdout)["object"]
    for _ in range(8):
        if obj["type"] == "commit":
            return obj["sha"]
        if obj["type"] != "tag":
            raise ValueError("The release tag does not identify a commit.")
        obj = json.loads(gh("api", "repos/" + repo + "/git/tags/" + obj["sha"]))["object"]
    raise ValueError("Too many nested annotated tags.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish", action="store_true", help="Execute the already authorized publication")
    parser.add_argument("--assets", default=None)
    parser.add_argument("--compact", action="store_true", help="Publish the compact mosaic instead of the archival individual panels")
    args = parser.parse_args()
    if not args.publish:
        parser.error("Pass --publish to execute the authorized Release publication.")
    config = json.loads((ROOT / "studio/gallery/manifest.json").read_text())
    if args.compact:
        compact = config["compact"]
        config = {**config, **compact, "panels": [{"id": Path(compact["asset"]).stem}],
                  "max_asset_bytes": compact["max_bytes"], "title": "Motion Skills — Compact animated gallery"}
    folder = (ROOT / (args.assets or ("dist/gallery-compact" if args.compact else "dist/gallery"))).resolve()
    report = json.loads((folder / "manifest.json").read_text())
    subprocess.run(["node", str(ROOT / "tools/gallery-disposition.mjs"), str(folder / "manifest.json")], check=True)
    repo, tag = config["repository"], config["release"]
    head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    if report["source"] != head:
        raise ValueError("Render again from the current source before publishing.")
    if os.environ.get("GITHUB_REPOSITORY", repo).lower() != repo.lower():
        raise ValueError("The workflow repository differs from the configured publication target.")
    if report["release"] != tag or {a["name"] for a in report["assets"]} != {p["id"] + ".gif" for p in config["panels"]}:
        raise ValueError("Render report does not describe this complete exhibition.")
    for asset in report["assets"]:
        data = (folder / asset["name"]).read_bytes()
        if len(data) != asset["size"] or hashlib.sha256(data).hexdigest() != asset["sha256"]:
            raise ValueError("Rendered file changed after inspection: " + asset["name"])
    module_path = ROOT / "skills/github-video-embed/scripts/video-embed.py"
    spec = importlib.util.spec_from_file_location("gallery_delivery", module_path)
    delivery = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(delivery)
    try:
        release = delivery.release_info(repo, tag)
    except RuntimeError as error:
        if "HTTP 404" not in str(error):
            raise
        existing_commit = tag_commit(repo, tag)
        if existing_commit is not None and existing_commit != report["source"]:
            raise ValueError("The existing release tag points to different source; choose a new tag.")
        release = json.loads(gh("api", "--method", "POST", "repos/" + repo + "/releases", "--input", "-",
                                input=json.dumps({"tag_name": tag, "target_commitish": report["source"],
                                    "name": config.get("title", "Motion Skills — The animated exhibition"),
                                    "body": ("A lightweight looping mosaic of the original thirteen motion studies. The complete films and linked skill documentation are unchanged." if args.compact else (ROOT / "docs/gallery-release.md").read_text()),
                                    "draft": True, "make_latest": "false"})))
    if release["tag_name"] != tag:
        raise ValueError("Release identity differs from the configured tag.")
    release_endpoint = "repos/" + repo + "/releases/" + str(release["id"])
    existing_manifest = next((a for a in release["assets"] if a["name"] == "manifest.json"), None)
    prior = None
    if existing_manifest:
        raw = subprocess.check_output(["gh", "api", "-H", "Accept: application/octet-stream",
                                      "repos/" + repo + "/releases/assets/" + str(existing_manifest["id"])])
        prior = json.loads(raw)
        if prior["assets"] != report["assets"]:
            raise ValueError("The existing render manifest differs; publish a new version instead.")
    source = prior["source"] if prior else report["source"]
    resolved = tag_commit(repo, tag)
    if resolved is not None and resolved != source:
        raise ValueError("Release tag differs from its recorded render source.")
    if resolved is None and (not release["draft"] or release["target_commitish"] != source):
        raise ValueError("The draft must explicitly target the recorded source commit.")
    receipts = []
    for panel in config["panels"]:
        receipt = delivery.upload(repo, tag, str(folder / (panel["id"] + ".gif")), True, config["max_asset_bytes"], release=release)
        receipts.append(receipt)
        print(("Reused " if receipt["reused"] else "Uploaded ") + panel["id"] + ".gif", flush=True)
    if not existing_manifest:
        endpoint = release["upload_url"].split("{")[0]
        expected = "https://uploads.github.com/" + release_endpoint + "/assets"
        if endpoint != expected:
            raise RuntimeError("Release returned an unexpected upload destination.")
        gh("api", "--method", "POST", endpoint + "?name=manifest.json",
           "-H", "Content-Type: application/json", "--input", str(folder / "manifest.json"))
    if release["draft"]:
        gh("api", "--method", "PATCH", release_endpoint, "-F", "draft=false", "-f", "make_latest=false")
    published = json.loads(gh("api", release_endpoint))
    if published["tag_name"] != tag:
        raise RuntimeError("Published release identity changed.")
    if published["draft"]:
        raise RuntimeError("Release is still a draft.")
    if tag_commit(repo, tag) != source:
        raise RuntimeError("Published release tag differs from its recorded source commit.")
    for receipt in receipts:
        asset = delivery.matching_asset(repo, tag, published, receipt["gif"])
        if asset.get("state") != "uploaded" or asset.get("content_type") != "image/gif":
            raise RuntimeError("Published asset is not a ready GIF: " + asset["name"])
    (folder / "published-release.json").write_text(json.dumps(published, indent=2) + "\n")
    print(published["html_url"])


if __name__ == "__main__":
    main()
