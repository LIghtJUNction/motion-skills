# Registered relief maps

Use relief when height explains a relationship between mapped features. Prefer a flat view when exact plan position or label comparison matters more. Reuse [camera and handoff](camera.md); this reference adds the relationship between surface imagery, height and geographic identity.

## Establish correspondence

Record image and height sources separately, including their dates, extents, coordinate systems, units and evidence status. A dated image over newer terrain does not reconstruct historical landform. Missing height or uncertain correspondence calls for a flat view, separate annotated views, or explicitly illustrative relief.

Choose compatible local ground coordinates. Register each image to that ground plane and check landmarks against a declared error budget. Declare image axes and pixel-center/corner conventions. For affine georeferencing, invert the nonsingular image-to-ground transform to obtain texture coordinates. Cropping or changing image resolution must not move the represented ground feature.

## Separate geometry from presentation

Use horizontal coordinates `x,y` and height `h` in compatible linear units. Declare origin `(x0,y0)`, elevation reference `h0`, positive uniform scene scale `s`, and positive vertical factor `E`. With vertical axis `z`:

```text
P = s * (x - x0, y - y0, E * (h(x,y) - h0))
```

`E = 1` adds no vertical exaggeration. Disclose other values when viewers may judge slope or height; keep the factor stable during an image comparison. Preserve missing height samples or apply a disclosed fill policy. Image brightness alone does not establish factual elevation.

Sample the image and height at the same ground location. Attach each annotation to that surface point before projection; reuse [registered overlays](../../subject-registered-overlays/REFERENCE.md) for leaders, visibility and label ownership. Use the existing [perspective contract](camera.md#perspective-scenes) for the 3D camera.

## Change editions without changing claims

Keep `mapId`, `editionId`, `heightId` and `focusId` distinct. When switching imagery, retain the valid extent, surface and selected ground anchor; update edition metadata and associated labels together. A blended intermediate image is a presentation transition, not another historical state. Change height only with independently declared evidence. Hide unsupported anchors and reacquire only verified features. Assign a new map identity when the geographic domain changes.

Pass these identities, coordinate transforms, vertical factor and camera state at handoff. For continuous traversal, compose with [terrain flight](../../continuous-terrain-flight/REFERENCE.md) under one camera owner.

Check registration in top and oblique views, during edition changes and at delivery size. If slopes hide the evidence, reduce tilt or exaggeration, or return to plan view. Reduced motion retains a fixed registered view and the same explanatory state changes.

Technical foundations: [GDAL georeferencing](https://gdal.org/en/stable/tutorials/geotransforms_tut.html) and [QGIS terrain settings](https://docs.qgis.org/3.44/en/docs/user_manual/map_views/3d_map_view.html).
