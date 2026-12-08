# Paint and temporal coherence

## Layer the treatment

Start with readable value masses, add patches turning around the form, then use accents at meaningful edges. Keep background, subject and text at different contrast and texture densities.

Choose brush width in delivered pixels after geometry scale. An optional starting range is 8–30 pixels for middle marks in a 1080-pixel-high image; reduce detail at distance. Adapt the values to the subject and smallest delivery size.

## Attachment space

| Space | Useful for | Inspect |
| --- | --- | --- |
| Object/rest space | Rigid or deforming modeled objects | Surface deformation and nonuniform scaling |
| Stable UV | Authored mesh surfaces | Seams, stretching, changing topology |
| World space | Stationary terrain/environment | Moving objects appearing to pass through paint |
| Screen space | Deliberate print overlays or graphic accents | Sliding marks if used as surface material |

Preserve mark IDs and deterministic seeds. Store attachment and tangent for a rest-space stroke, then transform both with deformation. Reproject at render time without reseeding for each camera angle.

An optional boil moves existing marks within a bounded envelope. Keep major silhouettes and letterforms stable. Express frequency in cycles per second and displacement in the owner's actual object units or output pixels. Avoid frame-rate-dependent randomness.

## Group light

Use luminance bands when they help describe the form. Three to five groups are an optional study range; soft pigment boundaries may coexist with crisp silhouettes. Stable noise can soften a threshold without flicker.

Attach highlights to the chosen light model. Painted exaggeration is an art decision, not measured reflectance. Keep calibrated data separate when the scene explains a real quantity.

## Review

Hold camera and lights while animating the subject, then reverse the experiment. Compare a directly rendered frame with the same time reached sequentially.

Review oblique surfaces, tiny strokes and high-contrast edges. Simplify before adding blur. For reduced motion, retain settled marks and palette while removing movement and boil.
