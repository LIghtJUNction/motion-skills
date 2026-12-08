# Registered image treatments

Use a structured coverage change when revealing detail in the same subject helps direct attention. Keep both authored treatments registered to the same image, crop and subject identity. Treat the effect as display emphasis; it does not establish loading, decryption or a real product interaction.

## Coverage and sampling

Define the coverage field `G(u,v,p)` in persistent image coordinates, bounded to [0,1], with exact overview and detailed endpoints. Choose cells, thresholds or a spatial boundary from the product's meaningful features. Keep cell identities and threshold values fixed while coverage changes; regenerate them only at a declared subject or treatment change. Transform both image treatments and their aperture together. For continuous coverage, use continuous threshold ramps; a hard threshold is a discrete replacement and must be reviewed as such.

For these equations, use one declared working color space and premultiplied RGB for both treatments and the backing. Blend the registered treatments: `C = (1-G)*C0 + G*C1` and `a = (1-G)*a0 + G*a1`. Apply aperture `A` once to obtain `Cs = A*C` and `as = A*a`, then source-over the backing `(Cb, ab)`: `Cout = Cs + (1-as)*Cb`, `aout = as + (1-as)*ab`. Convert alpha conventions only at the renderer's declared boundary.

Here `G` mixes two treatments; it is not an additional open-gate multiplier. The existing helper can compute `as` as `revealAlpha(a, A, 1)`; passing `G` again would hide part of the already blended image. Two separately composited translucent treatments also produce different intermediate coverage. Confirm that the detailed endpoint matches its intended source without residual cells, tint or offset.

These are proposed construction rules, not recovered source implementation. The existing coverage helper provides geometric coverage operations; it does not generate image treatments or selection events.

## Selection and interrupted transitions

Keep the actual selected ID under the product or editorial controller. Coverage may continue changing after that ID changes. When two detailed treatments overlap, use an independent state cue if selection matters; visible detail alone must not imply multiple selections.

When a new visual target takes effect, evaluate each affected item's current `p` at that absolute time and retarget from that value. Preserve both treatments, crop, aperture and the same threshold field, so the coverage value does not reset at the retarget boundary. Continuous coverage still depends on the declared threshold ramp; continuous velocity requires an explicitly compatible trajectory. Declare whether visual transitions replace or queue, while retaining the real controller's selection event times. The coverage helper does not implement this state controller. Use an authored schedule only for an identified illustration; a visible pointer alone does not verify the triggering input.

## Review

Inspect the two exact endpoints, partial coverage of an important feature and any reversal. Check the final output at its smallest delivery size for crawling, aliasing, gaps and crop drift. Choose pattern spacing and reading time from that output and content, without a fixed grid or duration. Test rapid input with the actual controller before claiming it works. For reduced motion, retain selection and detail with settled states or a short blend. Report frame inspection, playback and input tests separately.
