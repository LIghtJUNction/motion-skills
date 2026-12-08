"""Build texture caches from editable Noto Sans CJK SC glyph outlines.

The outlines are generated once from the installed SIL OFL font. Render caches
are ignored output, never source artwork or a replacement for the shader.
"""
from pathlib import Path
import json, argparse
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image

ROOT = Path(__file__).resolve().parent

def vectors(font_path):
    from fontTools.ttLib import TTCollection
    from fontTools.pens.svgPathPen import SVGPathPen
    fonts = TTCollection(font_path)
    font = next(f for f in fonts.fonts if any(n.toUnicode() == 'NotoSansCJKsc-Bold' for n in f['name'].names if n.nameID == 6))
    glyph_set, cmap = font.getGlyphSet(), font.getBestCmap()
    out = {'font':'Noto Sans CJK SC Bold','license':'SIL Open Font License 1.1','unitsPerEm':font['head'].unitsPerEm,'glyphs':{}}
    for ch in '问间闷闻字门口日心耳':
        pen = SVGPathPen(glyph_set)
        glyph_set[cmap[ord(ch)]].draw(pen)
        out['glyphs'][ch] = pen.getCommands()
    (ROOT/'glyphs.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')

def sdf():
    for file in (ROOT/'dist').glob('mask-*.png'):
        alpha = np.array(Image.open(file).convert('RGBA'))[:,:,3]
        inside = alpha > 127
        distance = distance_transform_edt(inside) - distance_transform_edt(~inside)
        distance = distance + (alpha/255-.5)
        channel = np.clip(.5 + distance/160,0,1)
        Image.fromarray(np.uint8(np.round(channel*255)),mode='L').save(file.with_name(file.name.replace('mask-','sdf-')))

if __name__ == '__main__':
    p=argparse.ArgumentParser(); p.add_argument('--font'); p.add_argument('--sdf',action='store_true'); a=p.parse_args()
    if a.font: vectors(a.font)
    if a.sdf: sdf()
