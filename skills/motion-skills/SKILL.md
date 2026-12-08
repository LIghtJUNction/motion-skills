---
name: motion-skills
description: Manual entry point for planning, composing, rendering, reviewing, and delivering motion graphics with the Motion Skills collection. Invoke explicitly to select and combine registered skills for a supplied brief, or to list available skills.
disable-model-invocation: true
---

# Motion Skills

Use this skill only when the user explicitly invokes it (for example, `$motion-skills` or `/motion-skills`) or explicitly requests the collection's orchestration workflow. Do not activate it for unrelated work. In Codex, agent metadata disables implicit invocation; Claude Code uses the frontmatter setting. Other hosts may require their own manual-invocation configuration.

## Discover and route

Read [references/catalog.json](references/catalog.json) for the current collection. Run `node scripts/list-skills.mjs` from this package, or read the bundled index directly if Node is unavailable. Each registered child package is a sibling of this directory under the installed skills root. Read the selected child's own `SKILL.md`, then only its linked references and scripts needed for the task. Do not scan unrelated installed skills. If a registered child is missing, explain how to install it from the same collection; do not silently fetch or execute third-party code.

Route according to the requested outcome and each catalog description, not just keywords. A list request returns the catalog and availability. A production request selects one primary visual skill and only supporting skills that improve the outcome. A request to publish an existing video routes to the delivery skill without generating new media. A combined production-and-publication request separates these stages; publish only when explicitly requested.

## Production contract

1. Establish the subject, audience, required copy, duration, aspect ratio, output format and destination. Use supplied constraints and state practical defaults for missing values. Keep source footage, confidential content and identifying material outside reusable templates.
2. Create a shot plan with absolute time intervals, a focal subject, readable text holds, and explicit arrival/exit states. Define one coordinate system, palette, type scale, easing policy and camera convention across selected skills.
3. Apply the selected child instructions. Preserve identity through continuous transitions; separate rendering time from frame count. Prefer editable geometry and deterministic state over frame-by-frame randomness.
4. Implement with the available renderer, reuse child helpers where appropriate, and verify assets and font licenses. Keep project-specific copy and output outside skill packages.
5. Render a lightweight preview; examine settled poses, transition midpoints, and the full timeline at playback speed. Resolve readability, clipping, discontinuities, timing, audio sync and performance defects before final export.
6. Export the requested media and inspect actual codec, frame rate, dimensions, duration and playback. Preserve source code and vector templates; keep generated binaries out of Git unless explicitly requested.
7. If the user asks to publish, follow the registered delivery skill and verify the real destination. Never assume a render request authorizes publication or a repository history rewrite.

Use [references/workflow.md](references/workflow.md) and the [neutral pipeline template](assets/templates/reference.svg) as a planning aid. The parent skill is an orchestrator, not an additional visual effect or a replacement renderer. Child instructions remain independently usable. No parallel agent or new branch is required.

## Output

Report the selected skills and why, source/output locations, actual validation results, and any limitations. Distinguish a storyboard, preview, rendered file and verified publication; never claim one when only another exists.
