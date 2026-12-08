# Clear and diffuse type in one composition

Use type as both language and shape only when the brief benefits from that tension. Assign each text run a role before animating it: required reading, optional expressive wording or nonessential graphic texture. Preserve required wording in a complete readable view or a separate caption layer.

## Build from the sharp layout

Shape and measure the final text first. Keep complete language runs, accents and glyph bounds. Render that layout to an offscreen surface with enough padding for its maximum blur and displacement. Derive both a sharp layer and an expressive layer from this same layout; avoid two independently positioned copies that drift apart.

Control their opacity, scale and sampling separately. A soft layer can enlarge or spread while a clear word holds the focal point. Conversely, the sharp layer may withdraw during a nonessential abstract passage. Choose which layer owns attention at each time; leaving both at full contrast throughout produces an accidental double image.

For a readable arrival, resolve distortion and blur before starting the required reading hold. Count the hold from the last necessary glyph becoming legible, including the restoration of scale, contrast and crop. A soft edge becoming less blurred does not make clipped wording readable.

## Choose the changing relationship

| Relationship | Construction | Stable element |
| --- | --- | --- |
| Clear word against diffuse mass | Hold one complete run; spread a supporting copy or another nonessential run | The required word's shape and location |
| Oversized type and quiet annotation | Crop a graphic text layer while a separate short annotation remains legible | Reading hierarchy and safe margins |
| Whole layout becomes a detail | Snapshot a complete layout and scale it into the next composition | The identity and bounds of that layout region |
| Separated semantic units | Move complete words, phrases or shaped clusters to distinct regions | Reading order and language-specific grouping |

A transition can change the relation between these elements without animating every glyph. For scripts without spaces, choose meaningful phrases or complete shaped runs. Do not impose Latin-letter splitting on another writing system.

## Separate the time controls

Define the sharpness envelope, scale envelope and movement envelope independently. Give each an explicit settled value. A short spread can precede a scale change, or a movement can settle before sharpness resolves; choose the ordering from the message. Do not couple every property to one repeated ease curve.

For a brief graphic disturbance, start with a small affected area or restrained amount, increase it near the intended accent and restore a complete state. Use [localized warp](localized-warp.md) when a spatial disturbance is the appropriate construction. Use the montage package's [graphic relay](../../palette-led-montage/references/graphic-relay.md) for image strips or whole-layout nesting. These methods operate on captured pixels and do not change the underlying text's language structure.

Keep screen-space captions outside a nested layout's parent transform. When an old layout shrinks below reading size, its former copy becomes graphic texture; retain any still-required information in the new reading layer. Layout nesting is optional, not a mandatory repeating recursion.

## Coordinate spoken words

When a spoken word carries meaning, place its important visual state at the selected take's measured stress or completion. Keep the complete caption aligned with the actual phrase. A decorative duplicate may stretch or fragment, while the necessary caption stays readable. For a wordless film, design the visual rhythm directly; do not add narration to justify a type effect.

## Inspect and simplify

Inspect the final sharp frame, maximum spread, frame of smallest required type and the complete reading interval. Check blur padding, crop edges, glyph marks and contrast against the moving background. Review at the smallest intended viewing size.

Omit the treatment for long instructions, unfamiliar terminology requiring careful reading or content whose meaning depends on exact character order during movement. For reduced motion, retain the chosen hierarchy with stable text, an opacity change or a small number of resolved layouts. Avoid repeated full-screen blur pulses and flashes.
