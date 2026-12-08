# Preserve the detail across coordinate systems

## Fit before motion

Use one screen-coordinate convention for the source rectangle `S` and the destination region `D`. Compute `scale = min(D.width / S.width, D.height / S.height)`, then center the scaled source inside `D`. This preserves the entire fragment without anisotropic stretching or an unannounced crop.

Interpolate the source rectangle toward that fitted destination with one progress value. For normalized progress `p`, the helper uses `p³(10 − 15p + 6p²)`. This curve has zero endpoint velocity and acceleration; clamp time before evaluating it. Interpolating x, y, width and height with the same eased progress keeps the source aspect ratio constant.

For a local point `(u,v)`, calculate `x = rect.x + u * rect.width` and `y = rect.y + v * rect.height`. Apply this to the leader endpoint, highlight mask and interaction marker. Keep label text in the screen coordinate system so it remains upright and readable.

## Preserve drawing ownership

Render the context with a reserved region for the selected fragment, then draw the detail through one content function throughout the sequence. At the source pose, the detail's rectangle exactly fills that reserved region. During the move, the reserved region can show a subdued outline that records its origin. Avoid drawing a frozen copy under the moving object unless that duplication is explicitly the subject of the explanation.

For screenshot extraction, obtain exact source pixels and a context exclusion mask. A semi-transparent extracted crop over an unchanged screenshot creates two competing copies and can imply an interface state that never existed. Label reconstructed or illustrative interfaces at the production level.

## Treat content time separately from layout time

Choose a freeze-frame or a shared live media clock. With a freeze-frame, retain the same captured state until the explanation finishes. With live media, make both the parent and extracted view sample the same timestamp. Never play the extracted content from its beginning merely because its rectangle moved.

If an explanatory animation changes the data, distinguish the operation from the editorial extraction. For example, first settle an actual code expression, then evaluate it using declared inputs. Keep the original expression visible. Do not interpolate measured numbers through invented intermediate observations.

## Design the explanation around the subject

A chart can reserve a margin for a value and its units. A code expression may need monospaced alignment, a caret beneath an operand and a short input/output relation. A map region may need a locator retained in the full map. These different information structures should change the composition and hold length, not merely the card title.

Keep one explanation legible before adding another. Reduce surrounding contrast without covering the source locator. Start a return only after the viewer has had time to connect the detail and annotation. If the subject has no meaningful original context, omit extraction entirely.

## Inspect concrete failures

- Render just before and after each ownership boundary. Check for a second visible instance and a one-frame discontinuity.
- Verify that a wide code line stays wide and that a tall instrument panel stays tall throughout the lift.
- Inspect every annotation anchor at the widest and smallest poses. The endpoint must stay on the same local feature.
- Confirm that the authoritative values and source frame do not change while the layout moves.
- Compare normal and reduced-motion exports. They must retain the same identity, content and readable detail interval.

The helper validates finite coordinates, positive rectangles and durations, normalized anchors and context opacity. It does not determine whether the selected content is truthful, whether the parent's hole matches the crop, or whether the final text is readable. Inspect those in the actual render.
