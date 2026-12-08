---
name: pixel-world-cinema
description: Build original pixel scenes with deliberate grid resolution, readable silhouettes, stepped poses, and layered depth. Use when discrete states, playful systems, a compact world, or a retro visual identity serves the product. Derive subjects, action, camera and palette from its actual behavior; reject generic game scenery, cosmetic reskins and reused scene sequences.
---

# Pixel World Cinema

Make a few deliberately placed pixels carry the action. Separate the logical world, the pixel canvas, and the delivered image so a moving camera does not turn stable shapes into shimmer.

## Choose the reason for pixels

Start with a real product action and its evidence. Decide what the viewer should recognize before and after the action: a changed state, a traversable space, a tool at work, or a relationship between small parts. Compare narrative and visual directions before choosing pixels. Omit this technique if the only reason is nostalgia, if tiny lettering carries the claim, or if material fidelity matters more than discrete shapes.

Design a silhouette, world layout, action vocabulary and palette for this brief. Change motion causes, composition, pacing and handoffs when the subject changes. The [neutral study](assets/templates/reference.svg) demonstrates grid alignment and layered depth; it is not a reusable scene, character sheet, or film template.

## Define the pixel contract

| Input | Required decision |
| --- | --- |
| `world` | Logical distance unit, origin, axes, traversable bounds and stable object ids |
| `canvas` | Integer width/height in logical pixels; coordinate origin at top left with +x right and +y down |
| `scale` | Integer output multiplier and letterbox/crop policy when the delivery size is not an exact multiple |
| `palette` | Colors assigned to background, subject, interactive state and focal contrast; accessibility requirement |
| `action` | Evidence-backed cause, pose/state sequence, event time in seconds and final readable state |
| `layers` | Depth order, per-layer parallax factor and object-to-camera transform |
| `clock` | Output fps, pose tick rate and shared time origin; seeded incidental variation |
| `entryState` | World coordinates, focal id, camera offset, active pose, palette state and current time |

Use one clock for actions, camera, captions and feedback. Quantize only the drawing coordinates after applying the world and camera transforms. Keep simulation and collision coordinates continuous when they need subpixel precision. Use nearest-neighbor enlargement; disable smoothing in the final resampling step.

## Choreograph readable change

Choose a pose when its silhouette communicates a different state. Hold it long enough to read at the delivery size. Treat stepped animation as intentional sampling of a meaningful action, not random frame dropping. Use anticipation or follow-through only when it explains the subject's weight, intent or response.

Keep the main action on a stable foreground plane. Let background layers move less with camera travel, and ensure every object remains attached to its own plane. Move the camera when geography matters; hold it during a fine state change. Limit unrelated particles, flashing sprites and interface counters.

Read [grid and timing notes](references/grid-and-timing.md) before rendering. They define quantization order, frame selection, text treatment and failure checks. They are proposed production methods, not a claim about how a reference was made.

## Compose and hand off

Return `exitState` with the final world/camera coordinates, focal id, pose index, palette roles, event state and shared time. Carry the same focal silhouette into a detail shot or preserve its normalized screen anchor through a justified match cut. Other treatments may reveal text or UI afterward; do not switch the entire product into a game metaphor without a reason.

For reduced motion, keep the camera fixed, replace scroll travel with labeled state cuts or gentle opacity changes, and show the final pose with persistent state cues. Do not require the viewer to perceive flicker or follow a moving sprite to understand the result.

## Acceptance

- **Product substitution:** Replace the product in the brief. If the same subject, scene logic and action still work unchanged, redesign the scene.
- **Visual causality:** Identify the input or event that causes each state change; decorative motion must not impersonate a real feature.
- **Reference comparison:** Compare silhouettes, framing, order and rhythm with any study. Rework copied compositions or cosmetic reskins before export.
- Inspect the sprite at native pixel resolution and delivery size. Preserve clear foreground/background separation and avoid one-pixel gaps that change meaning.
- Inspect consecutive frames before, during and after the event. Confirm stable feet/contact points, correct depth order, no scrolling seams and no shimmering static edges.
- Render the same timestamp twice. Confirm identical poses, camera alignment and incidental detail; inspect the final state and reduced-motion variant separately.
- Keep any real performance values, UI states and claims tied to supplied evidence. Pixel styling does not make invented data acceptable.
