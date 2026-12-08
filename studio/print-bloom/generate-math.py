#!/usr/bin/env python3
"""Build exact mathematical paths used by the PRINT film (Matplotlib MathText)."""
from pathlib import Path
import re
import matplotlib
matplotlib.use('Agg')
from matplotlib.mathtext import math_to_image
from matplotlib.font_manager import FontProperties

DEST = Path(__file__).parent / 'assets'
DEST.mkdir(exist_ok=True)
matplotlib.rcParams['svg.fonttype'] = 'path'
matplotlib.rcParams['mathtext.fontset'] = 'stix'
FORMULAS = {
    'circle': r'$e^{i\theta}=\cos\theta+i\sin\theta$',
    'euler': r'$e^{i\pi}+1=0$',
    'series': r'$e^x=\sum_{n=0}^{\infty}\frac{x^n}{n!}$',
    'bezier': r'$B(t)=\sum_{k=0}^{3}\binom{3}{k}(1-t)^{3-k}t^kP_k$',
}
for name, expression in FORMULAS.items():
    math_to_image(expression, DEST / f'{name}.svg',
                  prop=FontProperties(size=70), dpi=180, format='svg',
                  color='#f7fbff')
    path = DEST / f'{name}.svg'
    svg = path.read_text()
    svg = re.sub(r'<g id="patch_1">.*?</g>', '', svg, flags=re.S)
    svg = re.sub(r'<dc:date>.*?</dc:date>', '', svg)
    path.write_text('\n'.join(line.rstrip() for line in svg.splitlines()) + '\n')
print(f'Built {len(FORMULAS)} path-based formulas in {DEST}')
