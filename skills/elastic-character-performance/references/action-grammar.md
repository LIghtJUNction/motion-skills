# Action grammar

Turn a requested verb into contact changes and an observable outcome. Choose only the phases the action needs; a glance needs no grasp, and a held pose needs no compulsory bounce. Use seconds from the shot clock, a declared world scale and explicit actor/prop IDs.

## Write the score

For each action record: actor, goal, initial state, target, supports, effectors, reach/clearance, timed events, object owner, intended force or stylization, final state and failure condition. An effector is the part making contact: a hand, foot, jaw, gripper or another authored body feature. Name these parts from the actual anatomy.

Separate four clocks when needed: attention, body motion, contact and response. They share the shot's time origin. Let gaze find the target before a reach; let an external response follow the contact that causes it. Derive secondary motion from the main action or a repeatable simulation rather than unrelated noise.

| Action family | Required relationships | Inspect the difficult interval |
| --- | --- | --- |
| Walk, run, crawl | Alternate support and swing; move the root consistently with stride; lock a stance foot to its support's local coordinates | Landing, weight transfer, toe-off, corners and stops; foot sliding relative to the moving floor |
| Reach, grasp, lift, carry, place | Approach a reachable grasp; close the grip; transfer support to the hand; keep one prop geometry and binding; establish destination support before release | Finger/prop alignment, onset of load, lift clearance, set-down and hand withdrawal |
| Push, pull, press, turn | Contact a defined control; couple the effector to the control's actual degrees of freedom; show travel and its resulting state | First contact, force direction, rotation center, end stop, release and response order |
| Throw, catch, exchange | Release from a known pose and velocity; use a continuous free trajectory; meet a reachable intercept; bind at interception without a pose jump | Last attached frame, first free frame, intercept, deceleration and any second actor's support |
| Sit, kneel, climb, jump | Declare support changes, body clearance and center-of-mass intent; use feasible footholds and handholds | Take-off/landing or seat contact, pelvis height, penetration, balance and recovery |
| Talk, look, gesture, react | Keep face topology and marks; choose gaze targets; layer authored facial poses over body intent; align speech only to available audio | View changes, blinks, mouth closure, timing of reaction and held expression |
| Swim, fly, float | Declare the medium, propulsion or deliberate stylization; remove ground contacts; couple trajectory, orientation and appendage strokes | Start/stop, turns, acceleration, collisions and transition to a solid support |
| Write, cook, assemble, use tools | Compose simpler actions with persistent intermediate results, separate working tips and grasp anchors, and the tool's actual operating constraints | Tip/surface contact, tool orientation, changing material state and handoff between sub-actions |

Complex requests become a dependency graph of these actions. An object must exist and be reachable before it can be grasped; a container must open before insertion; a destination must support a placed object before the hand leaves. Preserve the intermediate result instead of silently resetting the scene between verbs.

## Keep ownership explicit

Assign each prop one authoritative transform owner at a time: scene support, controlling hand, authored free trajectory or simulation. During a two-handed grip, let one common prop state drive both hand targets; do not let two independently animated hands each overwrite the prop. A second actor follows the same shared object until ownership changes.

At attachment time capture the object's transform relative to the new parent. Multiply that offset by the parent's current transform while attached. At detachment preserve the last world pose; when free motion follows, also preserve the chosen outgoing velocity and angular velocity. The contact helper preserves pose; the author must supply velocity continuity or a physically motivated impulse. A pose-preserving switch alone does not prevent a speed discontinuity.

Model a placement as approach, first surface contact, load transfer, grip opening and withdrawal. Keep the object supported throughout. If a deliberate impact or bounce changes velocity, make the event and material response visible. Never hide an unresolved handoff behind a fast cut.

## Adapt the action rather than distorting identity

When a new actor cannot reach, change a stance, grasp, path, intermediate step, prop scale justified by the story, or scene layout. Keep a meaningful height relationship and joint range. Retarget task goals and contact landmarks before joint angles. Short limbs, tails, wings and grippers need their own support and manipulation logic.

Choose one consistent physical convention: grounded mass, broad cartoon exaggeration or an explicitly magical action. Preserve causal timing and identity in all three. Make heaviness readable with preparation, torso/pelvis response, load transfer, speed change and recovery; arbitrary shaking does not communicate weight reliably.

## Carry state across shots

Record the last and first character root, orientation, pose, gaze, support IDs, prop owner, world pose and relevant velocity. Maintain these through a continuous-action cut. For a location or time cut, declare the discontinuity and establish the new state visibly. Keep costume changes, handedness swaps, disappearing props and unexplained position resets out of continuity shots.

For reduced motion use a stable camera, slower and shorter paths, clear held key poses and the same contact order. Preserve the action's result. Remove camera shake, repeated oscillation and rapid environment changes before weakening the contact evidence.
