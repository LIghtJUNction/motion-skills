# Production checklist

## Brief and routing

Define the deliverable first. Use the catalog's descriptions and tags to identify a primary style, optional supporting motion, and any delivery workflow. For an existing file, skip generation and inspect the file. For a style-only request, produce a reusable recipe with neutral content slots rather than retaining a particular source's subject.

## Shared timeline

Record each shot's start, end, focal object, transition, settled hold and text. Normalize geometry and define a single time unit (seconds). Ensure overlapping skills share layout and timing rather than competing for attention. Test at the target aspect ratio and size.

## Verification

Inspect the actual preview and final output. Confirm readable text, stable identity, coherent depth, no accidental clipping or flash, and consistent frame timing. Check container, streams, resolution, duration and frame rate with an available media inspector. If no visual playback tool is available, explicitly distinguish still-frame and metadata checks from playback.

## Delivery boundary

Keep rendered media outside Git. Publication, uploading public media, closing issues, force pushes, and release creation are separate side effects; perform only those authorized by the user's task. Do not treat skill installation or invocation as permission to publish. If publishing is requested, use the registered delivery skill, verify its actual player and media response, and report the destination and limitations.

## Maintain the collection

In the repository, register a new child in the root catalog and run `npm run catalog:sync` followed by `npm run validate`. This updates the bundled index that travels with the manual entry point. Install the entry point and the desired child directories together under the same skills root; installing just the entry point is enough to inspect the catalog, but not to execute missing child instructions.
