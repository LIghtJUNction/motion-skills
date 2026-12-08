#!/usr/bin/env python3
"""Fetch pinned official acoustic/lexical inputs; never silently change hashes."""
import hashlib
import json
import urllib.request
from pathlib import Path

ROOT=Path(__file__).resolve().parent
records=json.loads((ROOT/'model-sources.json').read_text())['models']
target=ROOT/'models';target.mkdir(exist_ok=True)
for item in records:
    path=target/item['file']
    def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
    if path.is_file() and digest(path)==item['sha256']:
        print('Verified',item['file']);continue
    temporary=path.with_suffix(path.suffix+'.part')
    try:
        with urllib.request.urlopen(item['url'],timeout=45) as response, temporary.open('wb') as out:
            while chunk:=response.read(1024*1024):out.write(chunk)
        if digest(temporary)!=item['sha256']:
            raise ValueError('Downloaded model does not match the pinned SHA-256: '+item['file'])
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)
    print('Downloaded and verified',item['file'])
