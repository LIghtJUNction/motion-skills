# Select a visual direction

Start with the [intended experience and visual relationships](art-direction.md). Choose mechanisms that contribute to it, then construct and inspect their production inputs. The catalog describes available techniques. A custom direction can combine techniques or use its own scene and renderer.

## Direction and input map

| Direction | Goal | Required inspected input, one of | Communicative use |
| --- | --- | --- | --- |
| Paper Fold Engineering / 折纸结构 (`paper-fold-engineering`) | `style-paper-fold` | `fold-plan` or `hinged-mesh` | Let faces and creases explain construction or a change from flat to volume. |
| Clay Stop Motion / 黏土定格 (`clay-stop-motion`) | `style-clay` | `pose-design` or `clay-model` | Use held poses, replacement forms and coherent contact for tactile change. |
| Fiber Macro Worlds / 纤维微观世界 (`fiber-macro-worlds`) | `style-fiber` | `surface-design` or `surface-model` | Build readable textile forms or fine tethers between separated material layers, with stable surface anchors. |
| Fabric Light Sculpture / 透光布料 (`fabric-light-sculpture`) | `style-fabric-light` | `cloth-layout` or `cloth-model` | Read attachment, tension and folds through controlled transmitted light. |
| Ink Fluid Type / 水墨字形 (`ink-fluid-type`) | `style-ink-flow` | `glyph-outlines` or `vector-motif` | Guide ink toward authored contours, then protect a readable settled form. |
| Chalk Drawn Motion / 粉笔手绘 (`chalk-drawn-motion`) | `drawn-explanation` | `drawing-plan` or `vector-artwork` | Animate attached marks and articulated drawings on a tactile ground. |
| Archival Schematic / 工程手稿 (`archival-schematic`) | `mechanical-drawing` | `mechanism-model` or `illustrative-mechanism` | Connect original linework, joint state and registered annotations. |
| Retro Broadcast Design / 复古电视广告 (`retro-broadcast-design`) | `playful-broadcast` | `product-scene-plan` | Stage a clear graphic argument before applying restrained analog texture. |
| Miniature Diorama / 微缩景观 (`miniature-diorama`) | `miniature-world` | `semantic-map` or `spatial-model` | Explain a meaningful bounded world with readable scale and local events. |
| Character Performance / 虚拟角色表演 (`elastic-character-performance`) | `character-response`, `character-action`, `character-in-scene`, `performance-transfer`, `character-dance` | `character-plan`, `character-rig` or `performance-contract` | Keep the actor consistent across scene changes; solve support, reach and prop handoff; use elastic acting only when appropriate. |
| Mechanical Assembly Choreography / 机械装配编排 (`mechanical-assembly-choreography`) | `component-assembly` | `assembly-model` or `subject-model` | Reveal interfaces through ordered part motion and verified clearance. |
| Continuous Terrain Flight / 连续地形穿行 (`continuous-terrain-flight`) | `continuous-travel` | `spatial-scene` or `terrain-model` | Explain traversal and scale through a persistent world and grounded camera path. |
| Painterly Scene Motion / 笔触场景 (`painterly-scene-motion`) | `painted-surface` | `subject-model` or `layered-artwork` | Keep pigment planes and brush marks attached to moving dimensional surfaces. |
| [Sound-led montage / 声画蒙太奇](../resources/techniques/adaptive-video-art/references/sound-led-montage.md) (`adaptive-video-art`) | `video-art` | Inspected production footage | Carry a sound across a change of scale and give the next shot a visible consequence. |
| [Beat-synced masks / 蒙版卡点](../resources/techniques/layered-mask-reveal/references/mask-beats.md) (`layered-mask-reveal`) | `layer-reveal` | `layered-content` with registered treatments and cutouts | Pass color between regions or complete a pattern on an accent in the chosen take. |
| [Lyric posters / 歌词海报](../resources/techniques/soft-type-reveals/references/lyric-poster.md) (`soft-type-reveals`) | `lyric-poster` | Final lyrics and phrasing from the chosen take | Stage a sung word as the main action, hold it for reading and change the outcome on its return. |
| Local Text Fields / 局部像素文字、文字透镜 (`soft-type-reveals`) | `typography` | Final shaped copy, outgoing/incoming slot layouts and a declared visual event | Resolve a meaningful local wording state or move a bounded distortion through text while preserving stable context and a clear reading hold. |
| Pixel World Cinema / 像素世界 (`pixel-world-cinema`) | `pixel-world` | `sprite-set` or `pixel-scene-model` or `custom-geometry` | Use a declared grid, readable silhouettes, stepped poses and layered depth. |
| Synchronized Comparison / 科学小多图、参数联动 (`synchronized-comparison`) | `comparison` | `equation-model`, paired measurements, paired simulation or categorical measurements | Link a visible input to matched views, formulas and geometry; keep scale, projection and ongoing state stable while attention shifts. |
| Scientific Macro Cinema / 科学微距、写实微距 (`scientific-macro-cinema`) | `macro-mechanism` | `subject-model` or `scientific-model` or `custom-geometry` | Observe small structures with coherent support contact, refraction, depth and focus; distinguish authored material imagery from measured evidence. |
| Abstract Field Sculpture / 抽象场雕塑 (`abstract-field-sculpture`) | `continuous-form` | `scalar-field` or `vector-field` or `custom-geometry` | Shape a surface or contour through a field. For [叙事电音 MV](../resources/techniques/abstract-field-sculpture/references/engraved-mv.md), pull contours through a contact and stage the return against the score. For 马赛克光影 or mosaic lighting, vary colored area with incidence and cast visibility. Declare material and background models when imagery carries the form. |
| Halftone Focus Stage / 半调焦点舞台 (`halftone-focus-stage`) | `background-focus` | `backdrop-model` | Keep a screen-space lattice stable while backdrop contrast and filtering yield attention to untouched foreground content. |
| Selection Reel Handoff / 选择轮盘 (`selection-reel-handoff`) | `selection-handoff` | `selection-model` | Resolve ordered candidates in one fixed aperture and preserve the selected identity through a single ownership handoff. |
| Context Detail Handoff / 上下文细节接力 (`context-detail-handoff`) | `context-detail` | `registered-fragment` | Preserve one fragment, its data and aspect ratio while moving it from known source bounds to an explanation area. |
| Representation Flow / 表示转换 (`representation-flow`) | `representation-change` | `representation-map` | Keep item IDs and membership traceable while changing the encoding or computing a declared aggregation. |
| Material Event Cinema / 材质事件 (`material-event-cinema`) | `material-event` | `material-event`, `material-footage` or `simulation-cache` | Give one complete material event a stable anchor, coherent release and visible aftermath. |

Sound has a separate production role. Route original music through `motion-soundtrack` with the `soundtrack` goal and the shared production plan or inspected edit; choose notes, texture, density and silence for the subject. Gesture-based material work uses the `gesture-response` goal on `abstract-field-sculpture` and its mapped input/history reference.

A production input may be authored from the brief. A planned fold plan, pose design or model becomes `available` only after it exists and its topology, meaning and relevant constraints have been inspected. An illustrative model remains illustrative even when its geometry is correct. Scientific measurements and physical claims require their own evidence.

## Choose boundaries before effects

- Use **material directions** for meaningful construction, tactile change, surface character or translucency. Omit them when they obscure an actual interface or measured result.
- Use **graphic directions** for approachable drawing, technical reasoning, playful broadcast language or discrete pixel states. Preserve the subject’s content and reading needs.
- Use **spatial directions** when part interfaces, bounded places, travel or small-scale structure matter. Distinguish a scenic journey from a semantic map and a miniature from a miniature-shaped decoration.
- Use **performance and field directions** when intent or continuous relationships carry the message. A bouncing mascot and a liquid surface require a product reason.

## Explicit selection

The `style` field accepts a skill ID, display name or catalog alias. Examples include `折纸`, `水墨字形`, `科学微距`, `写实微距`, `液滴微距` and `continuous-terrain-flight`. The director interprets natural language; the helper performs exact normalized matching and preserves prerequisite checks. Use `requested_skills` for several explicitly requested methods and ordered `goals` for their distinct jobs. One chosen style is not a complete storyboard.

```json
{
  "style": "折纸",
  "goals": ["interaction", "typography"],
  "assets": [
    {"id": "authored-fold", "type": "fold-plan", "status": "available"},
    {"id": "verified-action", "type": "ui-capture", "status": "available"}
  ]
}
```

This example routes paper folding and an actual interaction. The asset names are schema examples; supply only resources actually created and inspected. Rebuild the scene relationship for the specific product.

## Distinguish related methods

| Nearby methods | Choose by this difference |
| --- | --- |
| Fiber and fabric | Fiber exposes stitch or strand construction, including fine connections between separated surfaces; fabric explains attached-sheet drape and transmitted light. |
| Tethered fibers and curve anatomy | Fibers own attachment, density and material scale; curve anatomy owns shared contour construction. Combine them through the same surface transforms when needed. |
| Paper fold and layer reveal | Folding changes connected surface geometry; a reveal changes coverage. Use a shared boundary only when both describe the same event. |
| Archival drawing and assembly | Drawing owns linework and annotations; assembly owns part transforms and clearance. |
| Pixel world and local text fields | A pixel world discretises a scene; a local text field changes coverage or sampling of already shaped text. Keep the surrounding layout continuous and readable. |
| Pixel world and point cloud | A pixel world has a discrete display grid and scene layers; point-based geometry preserves sample identities in space. |
| Field sculpture and field overlay | Sculpture makes an authored continuous form the subject; an overlay encodes a known quantity with units and calibration. |
| Terrain flight and atlas camera | Flight reveals a persistent environment through travel; atlas navigation explains known semantic locations. |
| Painterly surface and montage | Surface marks stay attached through a scene; montage connects separate meaningful media views through editing. |
| Halftone stage and point cloud | Halftone samples an authored image field on a fixed screen lattice; point clouds keep geometry samples in world space. Draw foreground reading content after the halftone pass. |
| Selection reel and semantic text replacement | A reel resolves a finite set of named candidates and transfers the selected object into the next action; text replacement changes wording within a continuing phrase. |
| Context detail and spatial panels | Context detail preserves one fragment's origin, identity and content during extraction; spatial panels explain relationships among multiple planes. |
| Parameter comparison and causal trace | Comparison puts alternative operators or outcomes under the same input; causal trace follows one process and its dependent histories. They can share the same computed state when both questions matter. |
| Scientific macro and material event | Macro owns support contact, optical appearance, focus and scale; material event owns preparation, response and aftermath. Combine them through one event state and clock. |

Use [composition](composition.md) for clocks, ownership and state handoff. Load only selected package instructions using [single-entry installation](installation.md).

## Persistent actors in new scenes

Use the character method for a recognizable actor completing a task, including transfer from an inspected performance. Separate immutable design, adaptable anatomy mapping, scene geometry and action contact states. A generic scene swap does not adapt the supports, reach, occlusion or lighting. Read the selected package's character-direction and performance-review references; choose a production route with the controls the interaction actually needs.

The same method handles rigid robots, articulated actors and drawn characters. A nonhuman design needs its own support and manipulation surfaces. The catalog retains the original `elastic-character-performance` ID; aliases include `虚拟角色`, `角色替换`, `virtual character` and `character performance`. Existing elastic styles and springs remain available.

For `眼神戏`, `沉默特写` or `wordless close-up`, use [quiet acting](../resources/techniques/elastic-character-performance/references/quiet-look.md) with a character plan, rig or performance contract. Stage the gaze targets and the held contact before adding a camera move. A sad song alone leaves the visual direction open.

For group dance or `依次入场群舞`, derive `character-dance` and follow [ensemble movement](character-direction.md#direct-ensemble-movement). Use style aliases such as `可爱动漫`, `可爱卡通`, `Q版群舞`, `动漫群舞` or `卡通群舞` only when requested. Preserve the brief's art direction, stage distinct arrivals and continuous local performance, and share musical accents without cloning the whole cast's motion. Choose full-body or closer framing for the actual action, with contact diagnosis separately when necessary.

## Making-of passages

| Direction | Goal | Essential input | Production choice |
| --- | --- | --- | --- |
| Process to Film / 制作过程入片 (`process-to-film`) | `production-process` | `production-stage-set` or `reconstructed-stage-set` | When explicitly requested, show construction, refinement, assembly, materials and lighting through connected viewpoints, then land in the finished result |

Use the exact aliases 制作过程入片, 制作过程, 制作花絮, 从灰模到成品, making-of or production breakdown when requested. Choose the stages and camera from the work; a general spectacle request does not add a process passage. Distinguish captured checkpoints from authored presentation stages and fixed-view references from navigable scenes.
