# Compose techniques into a film

## Shot contract

For each shot record `start`, `end`, `purpose`, `evidence`, `focal_id`, `primary`, `supports`, `entry`, `exit`, `reading_hold`, and `camera_owner`. The plan is project data. Derive its number of shots, durations and transitions from the story rather than a collection-wide skeleton.

Use absolute timeline seconds for scheduling and local seconds (`timeline - shot.start`) inside a technique. Distinguish presentation time from experiment time. When a comparison is retimed, every compared stream uses the same time mapping and the film discloses the change.

Represent the shared scheduling subset with [production-plan.md](production-plan.md): contiguous shots, semantic events, event-linked sound cues and explicit fully readable text intervals. Retain evidence, primary/supporting skills and state handoffs as additional project data. The compiler allows that editorial information while checking the timing contract. A camera's reason may be to remain still for observation or reading.

## Coordinate and identity handoff

| Contract | Required agreement |
| --- | --- |
| Canvas | Dimensions, aspect ratio, safe areas and responsive layout |
| Coordinates | World, screen or normalized space; axis orientation; units and transform |
| Identity | Persistent IDs for a tracked object, trace, selected item or data series |
| Time | Start, end, local clock, data clock, hold and transition overlap |
| Ownership | One owner per camera or transform channel, with a planned relationship between concurrent movements |
| State | Exact exit pose and the next shot's matching entry pose |
| Semantics | Color meaning, measured/simulated/illustrative status, labels and units |

Normalize a child's design coordinates at the scene boundary. Do not apply an additional camera transform to screen-space captions or already projected pointers. Match object identity and position before handing a focal element between techniques. If two states have no meaningful continuity, choose an honest cut and a readable reorientation interval.

## Useful combinations

These are conditional relationships, not ready-made scene orders.

| Combination | How to compose | Avoid |
| --- | --- | --- |
| UI demo + type | Hold the UI result while a short outcome label settles | A typing animation covering the clicked control |
| Comparison + field overlay | Sample both fields with one experiment clock and one color scale | Independent normalization that exaggerates a difference |
| Scan trace + atlas | Finish the trace, retain its identity, then reveal its role within the map | Moving the probe and camera simultaneously during explanation |
| One operation + several output views | Evaluate one domain state, derive each channel, then project it with declared units and transforms | Independently tweened outputs or derived values presented as independent measurements |
| Atlas + interface layers | Let the atlas own the camera, reveal layers after it settles | Two concurrent camera paths |
| Reactive field + UI demo | Trigger the response from the actual UI event and keep the hit target stable | Particle celebration on every hover |
| Reveal + feature annotation | Use the same subject transform; introduce the callout only when its feature is visible | A label tracking the cover instead of the exposed feature |
| Flexible cover + aperture | Drive coverage and foreground deformation from one separation edge; preserve final occlusion | Exposed content leaking through a curled foreground |
| Categorical comparison + type | Hold the fully revealed verified chart before stating its scoped conclusion | Presentation order treated as observation time |
| Persistent sentence + montage | Retain sharp text and its anchor while imagery changes; schedule new language from meaning | Replaying the full text entrance or accidental wrapping at every cut |
| Local feedback + state views | Derive auxiliary readouts from the same event state; use causal traces when an operation must explain dependent history | Unrelated numbers, an unverified waveform or decorative material motion presented as measurement |
| Contrast field + reveal | Keep polarity and visibility as separate operations with shared subject coordinates | Treating color inversion as alpha uncovering or changing evidence colors |
| Spatial media + boundary feedback | Share media and target transforms; retain a crisp reading layer | Independent reflection timing or a decorative halo presented as progress |
| Field surface + atlas | Preserve model time, driver delay and a world landmark through a registered camera move | Mistaking lighting for a scalar value or camera motion for a surface response |
| Construction + overview | Evaluate one constructed set and its counts, then change camera scale independently | Rebuilding identities or continuously pumping the fit at every birth event |
| Fixed montage region + annotation | Keep the window mask fixed; map subject callouts with the internal media crop | Dragging global captions or the region edge with a content pan |
| Nested map + inspection window | Compose parent transforms, register alternate detail, and keep window position separate from selection | Rebasing only the geometry or moving focus when the window moves |
| UI emphasis + editorial transition | Read the real result, then release a matching decorative copy to the edit owner | A travelling highlight presented as task completion or data transfer |
| Local type distortion + semantic text | Preserve final shaping, bound sampling displacement, and match the crisp reading layer at handoff | Duplicate accessible text, cropped strokes or a one-frame layout reset |
| Paired scalar views + field surface | Share sample values, model time, interpolation and missing-data policy; declare color and height mappings | Independent smoothing or per-frame normalization that changes the apparent relationship |
| Map imagery + relief | Register imagery and elevation to one ground location; preserve map, edition and height identities | Treating a new image edition or brighter pixel as evidence of changed terrain |
| Image treatment + selection | Blend registered treatments before aperture clipping; keep the actual selected ID separate from coverage lifetime | Multiplying the treatment weight twice or rewriting real input timing to fit an effect |
| Glyph material + reading layer | Separate sample identity, shaped text state and essential copy; retain one clock and camera owner | Treating decorative microtext as readable evidence or clipping only its sample center |
| Continuous surface + moving imagery | Separate material, lighting environment and visible background roles; carry required source maps, sampling spaces and clock phase | Treating alpha coverage as transmission, or assuming a screen background supplies the material environment |
| Geometry + type | Preserve the product shape while the main message becomes readable | A generic shape loop competing with a long paragraph |

## Combining style with an explanatory action

Assign ownership before stacking treatments. A paper, cloth, clay, pigment or pixel style can change the representation while an interaction or assembly technique retains the action's meaning. Use [style directions](style-directions.md) to select a justified combination.

| Combination | Shared state | Preserve |
| --- | --- | --- |
| Paper folding + UI evidence | A selected content region and a meaningful boundary | Keep the real UI action unwarped; fold an explanatory layer around it |
| Mechanical assembly + archival drawing | Part IDs, pivots and joint parameters | Let the assembly own transforms and the drawing own surface/annotation treatment |
| Diorama + fiber or painterly surface | World layout and stable surface coordinates | Keep spatial relationships readable beneath material detail |
| Terrain travel + painterly scene | World origin, scene IDs and camera | Let travel own the camera and keep pigment attached to surfaces |
| Elastic performance + clay cadence | Character pose, contact and separate presentation clocks | Decide whether geometry is held or continuous; do not independently animate two rigs |
| Ink treatment + readable type | Final glyph outlines and reading interval | Settle ink before the protected hold; preserve counters and a sharp text layer when needed |
| Macro scene + calibrated field overlay | Subject transforms, units and data clock | Distinguish an illustrative material surface from measured values |

One skill owns geometry, one owns any material treatment, and one owns camera movement. These may be the same skill. Explicitly resolve a conflict before production; do not average two cameras, two contact models or two unrelated time samplers.

## Local motion within a held scene

Use local movement when it helps sustain a meaningful scene relationship. Keep that relationship readable as a still, then choose which regions need movement. A painted appearance belongs to the material owner; contact and deformation belong to the geometry owner. A quiet scene does not require a new style or a compulsory cycle.

Name the contact, alignment or containment that must persist. Drive connected regions from one shared anchor or trajectory, and check their projected relationship after camera motion. Choose an error tolerance from the feature and delivery size. Independently keyframing both sides can introduce separation even when each path looks smooth.

Separate movement inside a surface from changes to its coverage. A reflection or texture can move while the silhouette stays fixed. If an edge moves, prepare the background it exposes and remove the obsolete foreground from that backplate. When the hidden content is unavailable, retain the boundary or reduce excursion. Feathering does not reconstruct missing content.

Inspect the intended still regions as well as the animated ones. Compare maximum excursion, contact, mask edges and exposed background at delivery size. Use the selected material skill's attachment rules instead of reseeding texture to manufacture movement.

Choose the exit explicitly. A held result must protect what the viewer needs to inspect. Secondary texture, light or sound can continue while the result remains legible. A continuous loop must join all animated channels at the boundary. Similar endpoint poses alone cannot verify the join. A deliberate editorial-cut loop is a different valid choice; inspect its reset as a cut. Use [temporal review](temporal-review.md) for native-frame measurements, local regions and the half-open export interval. A static reduced-motion version can preserve the entire relationship.

## Attention, rhythm and sound

Plan where attention should gather, alternate or divide. Check whether concurrent actions can be followed at the intended size and speed. Give required reading and recognition enough time. Let measured data run at its declared clock even when decorative entrances are eased. Align a sound cue with a semantic event rather than every frame or every cut. Record intentional silence as a valid choice.

Let scene and sound code read the same event IDs. Set a cue's explicit offset only when an audible lead or delay serves the action, then inspect that relationship in the encoded result. Choose the sound character from the subject: material response, action feedback, environment, voice, music or silence. A cut does not require a hit, and a film does not require a fixed musical arc.

For small screens, enlarge the region that proves the claim or recompose into sequential details. Do not shrink a desktop dashboard into unreadable proof. For reduced motion, replace travel with stable cuts or restrained fades, remove decorative propagation and preserve state changes and reading time.

## Verification

Render settled states and several consecutive frames around each handoff. Check identity, coordinate continuity, chronology and final-frame stability. Inspect complete playback when available; separate frame/metadata validation from playback inspection in the report. Review a comparison's data alignment and a process trace's mathematical dependence as carefully as its visual composition.
