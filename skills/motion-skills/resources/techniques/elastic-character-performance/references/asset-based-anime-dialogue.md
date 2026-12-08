# Asset-Based Anime Dialogue

Use this workflow when the brief calls for adult-proportion anime characters, real image materials and a restrained conversational scene. Compose character artwork, photographs, textures, voice and editorial timing as separate inputs. Carry the user's visual preference from [dialogue comedy](dialogue-comedy.md#calibrate-the-characters-visual-age-and-medium) into the actual asset selection.

## 1. Establish the media cast

Choose the character artwork and environment together before extending the edit. Keep the actor's proportions, costume, hair, face and rendering style stable across expressions. Inspect the combined frame at delivery size so the chosen portrait, photographic detail and text scale belong to the same scene.

Maintain an asset manifest with local paths, source identities, creators or generation records, reuse terms, dimensions, alpha treatment and intended use. Label downloaded photographs, material textures and original generated artwork separately. A generated anime portrait is artwork; do not describe it as a photograph or assign it a stock license. Preserve exact supplied or generated assets when a matching later render depends on them.

The repository example `studio/last-change-at-dawn` uses two original generated character atlases, downloaded night-city, keyboard, coffee and morning-window photographs, and a paper texture. Its sources and byte identities are recorded in its asset manifest. The artwork and photographs remain media inputs rather than being redrawn as simple character primitives.

## 2. Build a small, consistent expression atlas

Prepare only the expressions the exchange needs. Match head placement, pose, crop, scale and transparent edges across the cells so a change of expression reads as the same person reacting. Check hair, hands, sleeves and the waist crop for jumps. Choose expression changes from the speaker's intention and the listener's response.

The executed example uses three expressions per character in a 1536 × 1024 transparent atlas, sampled as three 512 × 1024 cells. These dimensions describe that asset contract, not a universal format. Its single-character reverse shots retain a complete focal face and avoid unintended half-faces cut off at the frame edge; the two-shot establishes the relationship between the characters. Expression sampling preserves the authored character image.

Keep motion within the available controls. Expression swaps, small root changes and camera reframing can support a dynamic comic. Add a full rig, articulated action or mouth animation only when those controls and matching artwork actually exist. Do not describe a three-expression atlas as a continuously animated face.

## 3. Integrate the photographs into one room

Scale photographic crops uniformly to cover their destination and choose the crop anchor explicitly. Preserve source proportions; stretching a photograph to fill a frame changes its geometry. Check the usable source resolution at the largest crop.

Build a simple depth order: environment, far actor, near listener and foreground obstruction. In the example, a blurred night-city photograph sits behind a shallow window frame; an almost black laptop edge covers the lower portrait cut. Keyboard and coffee photographs become full-frame inserts. The inserts establish work and elapsed time while the character portraits carry the exchange.

Unify the image through controlled color and light. The example combines a cool night window, a warm light contribution from the side, subdued photographic contrast and a small paper-texture contribution on the room surface. Its background blur is an image-space depth cue; no optical or three-dimensional relighting simulation is claimed. Check face visibility, alpha edges, foreground overlap and the balance between sharp character art and photographic detail after compositing.

## 4. Lock the dialogue before arranging the edit

Select the actual takes and measure their starts, ends and useful pauses. Keep line IDs, speakers, exact copy, captions, music withdrawal and story events in one production timeline. Use those timings to decide when to show the speaker, retain the listener, cut to a prop or hold a reaction. A spoken sentence does not require a new shot every time.

Use reverse shots to show a changed conversational position. Keep the actors' screen sides and looking directions understandable. Let inserts bridge a pause or reveal something the dialogue leaves unstated. Give a still response enough time to register; avoid a continuous scale pulse on both portraits.

The 27.6-second example contains nine dialogue takes. Its sequence moves between opposing close views, a shared two-shot, keyboard and coffee inserts, then the morning-window reveal. The decisive events are explicit:

| Time | Event | Picture job |
| --- | --- | --- |
| 19.1 s | “晚安。” | Complete the apparent closing exchange. |
| 22.2 s | “哦。” | Hold the listener's realization. |
| 22.9 s | Morning reveal | Show the actual morning-window photograph for the first time. |
| 23.6 s | “早安。” | Let the spoken correction resolve the visible discovery. |

The timeline declares `dawn-reveal` at 22.9 seconds, and the compositor uses the same cut boundary. Keep that information unavailable in earlier frames. A recognizably dawn-lit window, an early morning insert or a caption that reveals the answer ahead of the cut can weaken the reversal. For another story, choose a new withheld fact and event time rather than copying these numbers.

## 5. Review the dynamic comic honestly

Describe the implemented performance as asset-based cutout compositing with authored expression changes. In this example, there is no phoneme-by-phoneme mouth animation. Small portrait motion, camera drift and expression selection support the dialogue; they do not establish lip synchronization. Inspect expression handoffs and final holds in sequence, not only as isolated stills.

Check encoded media, caption timing, asset continuity, source dimensions, alpha edges and reveal order. Review visual composition, complete real-time playback and actual listening as separate scopes. A valid file, matched timestamp or successful technical check does not decide whether the style, voice or humor suits the user.

Record the example as `candidate_awaiting_user_review`. Its audio has not received auditory review in the production environment. Keep that limitation explicit and do not label the film accepted, pleasant-sounding or approved on the strength of signal measurements or sampled images. Preserve the earlier rejected film as a separate negative example; producing this replacement does not revise the owner's judgment of that film.
