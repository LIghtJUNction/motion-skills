#!/usr/bin/env python3
"""Author the film's deformable geometric assets. Python standard library only.

The scene renderer lights and projects these 3D centerlines on every frame.
This generator creates no footage, textures, third-party models or render plates.
"""
import argparse
import json
import math
from pathlib import Path

TAU = math.tau

def route(u, lane):
    spread = math.sin(math.pi * u) ** 1.4
    return [-4.6 + 9.2 * u, lane * 1.5 * spread, lane * .72 * spread]

def knot(u):
    a = TAU * u
    radius = 2.18 + .58 * math.cos(3 * a)
    return [radius * math.cos(2 * a), .79 * radius * math.sin(2 * a), .82 * math.sin(3 * a)]

def gesture(u):
    p0 = [a + b for a, b in zip(knot(.16), [.8, .75, .35])]
    p1, p2, p3 = [3.8, 3.3, 1.4], [4.0, -2.5, -1.2], knot(.67)
    return [(1-u)**3*p0[i]+3*(1-u)**2*u*p1[i]+3*(1-u)*u*u*p2[i]+u**3*p3[i] for i in range(3)]

def build():
    count = 385
    values = [i / (count - 1) for i in range(count)]
    return {
        'schemaVersion': 2,
        'title': 'Open Possibilities',
        'units': 'authored scene units, not product measurements',
        'description': 'One source splits into three technique routes; their coordinates remain addressable during composition and human revision.',
        'routes': [[route(u, lane) for u in values] for lane in [-1, 0, 1]],
        'knot': [knot(u) for u in values],
        'gesture': [gesture(u) for u in values],
        'materials': {
            'porcelain': {'color': [225, 227, 220], 'metal': .2, 'gloss': 32},
            'silver': {'color': [163, 190, 206], 'metal': .95, 'gloss': 70},
            'amber': {'color': [208, 107, 54], 'metal': .75, 'gloss': 48},
            'ink': {'color': [46, 61, 67], 'metal': .4, 'gloss': 24},
        },
    }

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', '--out', default='dist/promo-assets')
    args = parser.parse_args()
    folder = Path(args.output)
    folder.mkdir(parents=True, exist_ok=True)
    output = folder / 'geometry.json'
    output.write_text(json.dumps(build(), ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'Authored 3 route curves, a composition and a revision gesture: {output}')

if __name__ == '__main__':
    main()
