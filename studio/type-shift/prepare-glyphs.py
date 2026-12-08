#!/usr/bin/env python3
"""Export licensed TYPE / SHIFT font outlines without downloading any assets.

Requires fontTools. Example:
    python prepare-glyphs.py --font-dir ./fonts --output ./glyphs.json

The ASCII words in this film use cmap glyphs, hmtx advances and the font's
Latin/default GPOS `kern` pair-positioning lookups (formats 1 and 2). Legacy
horizontal `kern` is a fallback. No artificial tracking or outline changes are
applied. GSUB ligatures are deliberately disabled so every letter remains an
independent animated path. This is a purpose-scoped Latin exporter, not a
general complex-script shaping engine.

All paths and bounds retain font coordinates: the baseline is y=0, y points
upwards, and unitsPerEm is declared per font. A word path is fully positioned.
Each word's `glyphs` entry instead has an unpositioned path plus x/y placement;
translate to x/y before drawing or animating that individual letter.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


WORDS = ["TYPE", "SHIFT", "SHAPE", "S", "Aa", "motion-skills", "T", "Y", "P", "E", "R", "shift"]
FONT_SPECS = {
    "archivo": ("ArchivoBlack-Regular.ttf", WORDS),
    "serif": ("InstrumentSerif-Italic.ttf", ["shift", "Aa"]),
}
VALUE_FIELDS = ("XPlacement", "YPlacement", "XAdvance", "YAdvance")


def number(value: float) -> int | float:
    value = round(float(value), 6)
    return int(value) if value.is_integer() else value


def number_string(value: float) -> str:
    return str(number(value))


def font_name(font: TTFont) -> str:
    for name_id in (4, 1):
        for record in font["name"].names:
            if record.nameID == name_id:
                return record.toUnicode()
    raise ValueError("Font has no family or full name")


def kern_lookups(font: TTFont) -> list:
    if "GPOS" not in font:
        return []
    table = font["GPOS"].table
    scripts = {record.ScriptTag: record.Script for record in table.ScriptList.ScriptRecord}
    script = scripts.get("latn") or scripts.get("DFLT")
    if script is None:
        return []
    language = script.DefaultLangSys
    if language is None:
        return []
    indices: list[int] = []
    for feature_index in language.FeatureIndex:
        feature = table.FeatureList.FeatureRecord[feature_index]
        if feature.FeatureTag == "kern":
            for index in feature.Feature.LookupListIndex:
                if index not in indices:
                    indices.append(index)
    return [table.LookupList.Lookup[index] for index in indices]


def pair_values(subtable, left: str, right: str):
    """Return pair ValueRecords, or None if this subtable does not match."""
    if left not in subtable.Coverage.glyphs:
        return None
    if subtable.Format == 1:
        pair_set = subtable.PairSet[subtable.Coverage.glyphs.index(left)]
        for record in pair_set.PairValueRecord:
            if record.SecondGlyph == right:
                return record.Value1, record.Value2
        return None
    if subtable.Format == 2:
        class1 = subtable.ClassDef1.classDefs.get(left, 0)
        class2 = subtable.ClassDef2.classDefs.get(right, 0)
        record = subtable.Class1Record[class1].Class2Record[class2]
        return record.Value1, record.Value2
    raise ValueError(f"Unsupported GPOS pair format: {subtable.Format}")


def add_value(target: dict, value) -> None:
    if value is not None:
        for field in VALUE_FIELDS:
            target[field] += getattr(value, field, 0)


def position(font: TTFont, text: str, lookups: list) -> tuple[list[dict], float]:
    cmap = font.getBestCmap()
    if any(ord(char) not in cmap for char in text):
        raise ValueError(f"Missing character in {font_name(font)}: {text!r}")
    glyphs = [
        {
            "char": char,
            "name": cmap[ord(char)],
            "nominalAdvance": font["hmtx"].metrics[cmap[ord(char)]][0],
            **{field: 0 for field in VALUE_FIELDS},
        }
        for char in text
    ]
    for lookup in lookups:
        if lookup.LookupFlag not in (0, 8):
            # These exported words have no marks, but unsupported flags must
            # fail visibly instead of silently pretending to shape any text.
            raise ValueError(f"Unsupported GPOS lookup flag: {lookup.LookupFlag}")
        if lookup.LookupFlag == 8 and "GDEF" in font:
            glyph_class_def = font["GDEF"].table.GlyphClassDef
            if glyph_class_def and any(glyph_class_def.classDefs.get(g["name"]) == 3 for g in glyphs):
                raise ValueError("Combining marks are outside this per-letter Latin exporter")
        for left, right in zip(glyphs, glyphs[1:]):
            for raw_subtable in lookup.SubTable:
                subtable = raw_subtable
                lookup_type = lookup.LookupType
                if lookup_type == 9:
                    lookup_type = subtable.ExtensionLookupType
                    subtable = subtable.ExtSubTable
                if lookup_type != 2:
                    raise ValueError(f"Unsupported GPOS kern lookup: {lookup_type}")
                values = pair_values(subtable, left["name"], right["name"])
                if values is not None:
                    add_value(left, values[0])
                    add_value(right, values[1])
                    break
    if not lookups and "kern" in font:
        for subtable in font["kern"].kernTables:
            if subtable.coverage & 1 and not subtable.coverage & 6:
                for left, right in zip(glyphs, glyphs[1:]):
                    left["XAdvance"] += subtable.kernTable.get((left["name"], right["name"]), 0)
    cursor_x = cursor_y = 0
    for glyph in glyphs:
        glyph["x"] = cursor_x + glyph["XPlacement"]
        glyph["y"] = cursor_y + glyph["YPlacement"]
        glyph["advance"] = glyph["nominalAdvance"] + glyph["XAdvance"]
        cursor_x += glyph["advance"]
        cursor_y += glyph["YAdvance"]
    if cursor_y:
        raise ValueError("Unexpected vertical advance in the Latin horizontal export")
    return glyphs, cursor_x


def outline(glyph_set, name: str) -> tuple[str, list | None]:
    svg_pen = SVGPathPen(glyph_set, ntos=number_string)
    bounds_pen = BoundsPen(glyph_set)
    glyph_set[name].draw(svg_pen)
    glyph_set[name].draw(bounds_pen)
    bounds = None if bounds_pen.bounds is None else [number(v) for v in bounds_pen.bounds]
    return svg_pen.getCommands(), bounds


def export_word(font: TTFont, glyph_set, text: str, lookups: list) -> dict:
    positioned, advance = position(font, text, lookups)
    word_pen = SVGPathPen(glyph_set, ntos=number_string)
    word_bounds = BoundsPen(glyph_set)
    exported = []
    for glyph in positioned:
        transform = (1, 0, 0, 1, glyph["x"], glyph["y"])
        glyph_set[glyph["name"]].draw(TransformPen(word_pen, transform))
        glyph_set[glyph["name"]].draw(TransformPen(word_bounds, transform))
        path, bounds = outline(glyph_set, glyph["name"])
        exported.append({
            "char": glyph["char"],
            "name": glyph["name"],
            "x": number(glyph["x"]),
            "y": number(glyph["y"]),
            "path": path,
            "bounds": bounds,
            "advance": number(glyph["advance"]),
            "nominalAdvance": number(glyph["nominalAdvance"]),
        })
    return {
        "path": word_pen.getCommands(),
        "bounds": None if word_bounds.bounds is None else [number(v) for v in word_bounds.bounds],
        "advance": number(advance),
        "glyphs": exported,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--font-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path(__file__).with_name("glyphs.json"))
    args = parser.parse_args()
    result = {
        "schemaVersion": 1,
        "coordinates": "Font units; baseline y=0; Y points upward. Word paths are positioned; glyph paths use x/y placement.",
        "shaping": "Latin/default native GPOS kern pair positioning, or legacy horizontal kern fallback; cmap glyphs; GSUB ligatures disabled for per-letter animation; no added tracking.",
        "fonts": {},
        "words": {},
    }
    for key, (filename, words) in FONT_SPECS.items():
        source = args.font_dir / filename
        with TTFont(source) as font:
            glyph_set = font.getGlyphSet()
            lookups = kern_lookups(font)
            result["fonts"][key] = {
                "name": font_name(font),
                "source": f"fonts/{filename}",
                "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
                "license": "SIL Open Font License 1.1",
                "unitsPerEm": font["head"].unitsPerEm,
            }
            # Single-character entries support independent letter transforms.
            export_texts = list(dict.fromkeys([*words, *"".join(words)]))
            for text in export_texts:
                result["words"][f"{key}:{text}"] = export_word(font, glyph_set, text, lookups)
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(args.output), "fonts": list(result["fonts"]), "words": len(result["words"]), "bytes": args.output.stat().st_size}))


if __name__ == "__main__":
    main()
