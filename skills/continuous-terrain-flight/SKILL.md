---
name: continuous-terrain-flight
description: Design continuous journeys through a coherent landscape or spatial scene using grounded camera paths, near-to-far parallax and purposeful landmarks. Use when traversal, scale or a changing environment explains the product or visual brief. Rebuild the world, route and tempo for the subject; prohibit stock flythroughs, arbitrary speed ramps and copied scenery.
---

# Continuous Terrain Flight

Reveal distance, scale or an environment by travelling through a persistent world. Choose continuous movement when the unfolding spatial relationships carry the message.

## Find the reason to travel

1. Inspect the spatial scene or terrain model and product brief. State what movement between locations teaches the viewer. Mark imaginary terrain and staged motion as illustration.
2. Compare continuous passage, a fixed overview and focused views. Choose travel when continuity explains scale, approach, obstruction or a useful sequence.
3. Design subject-specific landmarks and a purposeful route. Set height, framing, dwell and speed from what must become visible. Do not reuse a scenic opening, fast canyon and distant sunset.
4. Compare the direction with available prior work. If an unrelated product can reuse its world and journey unchanged, rebuild the spatial relationships and narrative.

## Build persistent geography

Declare world units, up axis and origin. Keep terrain, structures and landmarks in world space. Generate procedural detail from stable world coordinates and a fixed scene seed, never the current frame.

Use depth relationships to make travel readable: a near feature supplies parallax, a middle landmark carries meaning, and a distant reference gives orientation. These can be corridor columns and an opening, rather than a landscape.

Evaluate adjacent terrain boundaries from a shared world function or join explicit meshes. Keep lighting, fog and detail selection coherent. Read [world and camera continuity](references/flight.md).

## Direct a readable path

Specify camera position and look direction separately. Use seconds, world units and radians. Reparameterize a curved path by distance when constant travel speed matters.

Maintain clearance and a deliberate horizon. Do not let automatic look-at tracking snap at waypoints. Smooth orientation as well as position. Check that smoothing does not cut through an obstacle.

Choose speed from projected movement and reading demands. Foreground features may cross the frame rapidly at modest world speed. Keep text in a stable screen layer or slow travel for attached labels.

A walk, low glide and high survey are alternatives. Choose the one that supports the subject. Avoid decorative speed bursts that skip the useful evidence.

## Compose and hand off

Receive scene identity, evidence status, unit scale, world origin, camera path, landmark anchors, clearance and holds. Yield final camera transform, active origin, visible landmarks and next focal direction.

This skill owns travel. A material skill can own surfaces; a field overlay can own a verified quantity. If a semantic map already explains the subject, use its navigation method. Only one camera controls a shot.

For reduced motion, choose a stationary elevated view, slow drift or settled locations. Retain orientation and landmark identity; remove rapid low-altitude travel and strong roll.

## Acceptance

- Inspect the full route, turns, nearest obstacles, terrain boundaries and final stop.
- Verify persistent landmarks when scrubbing backward or rendering out of order.
- Check clearance and near/far clipping throughout the route.
- Inspect foreground screen motion, horizon stability and labels at delivery size.
- Confirm that geography and tempo follow this brief, beyond title or palette changes.
- Report path sampling and full playback separately; static studies do not establish viewing comfort.

The [neutral route study](assets/templates/reference.svg) shows parallax and continuity. Author a new world and route for the brief.
