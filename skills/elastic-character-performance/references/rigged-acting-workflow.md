# Rigged Acting with Aligned Mandarin Speech

**Case status: `render_verified`. User acceptance is pending.** This note records implemented controls and scoped evidence for *这张不许发*. Complete decode, signal checks and selected encoded-image review are recorded; actual listening and complete real-time audiovisual playback were not performed. Evidence paths below are relative to `studio/this-photo-is-private`; component results do not establish user acceptance.

The two previous films remain separate `user_rejected` examples: the childish cartoon treatment and the slideshow-like portrait dialogue. The replacement must demonstrate appealing continuous performance and matching mouth articulation. Anime, photography and textures remain available materials.

## 1. Start with a functioning deforming character

Load the existing character mesh, skin weights, deform bones, corrective shapes and animator controls together. Drive the control rig and inspect the resulting mesh through actual movement. Preserve the character's joint structure while authoring the acting; a bone hierarchy by itself does not establish usable deformation.

This production uses the third-party Rain character and painted maps. `blender/body.py` drives pelvis, spine, head, clavicles, hand and foot controls, fingers and secondary hair controls; `blender/face.py` drives jaw, lips, eyelids and brows. `blender/stage.py` adapts surface shaders and render-copy texture resolution while retaining the original mesh, UVs, weights and corrective shapes. Inspect deformation in the rendered movement; the case records selected visual samples rather than complete real-time playback.

Replace only `rig.animation_data.action` when beginning a new performance. Preserve the full armature driver inventory and corrective actions referenced by constraints. The source Blender 4.3.2 audit contains 515 drivers; `render-audit.json` records 519 valid drivers on loading the packed scene in Blender 5.3.0. Record counts and invalid paths with the actual Blender version rather than imposing 515 on every version. `animation_data_clear()` removes drivers as well as the action; the earlier driver-cleared calibration images are explicitly invalid evidence. These counts describe Rain's armature, not every driver on every scene object; the cause of the version-dependent difference has not been established. [Evidence: `blender/film.py`; `blender/face-preview/driver-preservation.json`; `blender/face-preview/invalid-without-rig-drivers/INVALID.txt`.]

## 2. Repair a known rig defect narrowly

For the inspected Rain file, `blender/rig_fixes.py` changes one transform-variable target on `pose.bones["DEF-Spine3"].bbone_easeout` from the absent `STR-Spine4` to `STR-Spine5`. It first requires the expected missing/existing bones, the single matching Stretch To endpoint, one scalar scripted driver with expression `scale-1`, and one `scale` variable reading the same rig's local `SCALE_Y`. A different structure causes a recorded skip.

For the eye target, select ROOT parent space, construct orientation from the bone rest matrix and convert the desired camera point from world to armature space. Reusing an already constrained target matrix can accumulate rotation during repeated sampling. The implemented correction is in `blender/film.py`; diagnostic evidence is in `blender/eye-diagnostics/summary.json`.

Keep the expression, constraints and original source file intact. Store the repair audit in the adapted scene and check that a second application reports `already_applied`. The component verification records 515 total and 515 valid armature drivers after this repair; it is a rig check, not a film-quality judgment. [Evidence: `blender/face-preview/rig-fix-verification.json`.]

## 3. Give every system the same clock

Use `t = (frame - 1) / fps` for body, expression, gaze and camera evaluation. The inspected plan requests 15 seconds at 24 fps, so baking covers frames 1–360. Speech controls use clip-local time `t - line.start`; add the placement offset only once. The mixer places the selected takes using the same `timeline.json`.

Body beats are authored in seconds in `body.py`; they are not automatically regenerated from event names. If a selected take or its placement changes, update the associated preparation, action, reaction and camera timing together. Re-evaluate a pose from time without accumulating transforms so previewing out of order gives the same result. [Evidence: `blender/film.py`; `blender/body.py`; `timeline.json`; `audio/mix-report.json`.]

## 4. Animate preparation, weight, action and recovery

Let the pelvis carry weight changes while fixed foot targets maintain the support. Coordinate spine, chest, head and clavicles before directing the hands. The sneeze includes preparation, a short forward action and recovery; fingers change shape with the promise, pose and stop gestures. Keep elbow poles outside the torso, disable unwanted limb stretch and interpolate hand orientation with quaternions to avoid wrist flips.

Delay hair movement behind the main action and let it decay. This case uses deterministic analytic follow-through, not a physics simulation. Its earlier body calibration samples 61 times and records seek consistency, foot-matrix drift and hand-target distance; the saved-bake audit separately samples 115 frames of the final controls. Those checks do not establish skin contact, eliminate every intersection or determine whether the acting feels cute. Inspect the moving silhouette, hands, joints and expression together. [Evidence: `blender/body.py`; `blender/body-preview/body-validation.json`.]

## 5. Derive mouth timing from the selected audio

Align the actual selected Chinese WAV files and transcript with MFA and a Mandarin pronunciation dictionary. Provider word text supplies segmentation; provider timestamps do not constrain acoustic boundaries. Record context-specific pronunciations such as 发 = *fā* in “不许发” and the authored lexical entry for 阿嚏. These are pronunciation choices, not invented time boundaries.

The current alignment report records four aligned utterances and 48 phone intervals. Preserve the selected WAV hashes when reusing these curves; new TTS audio requires fresh alignment and coordinated timeline changes. Map those intervals into authored `mouthOpen`, `lipRound`, `lipSpread`, `lipClose` and `lowerLipUp` controls, sampled at 60 Hz and interpolated on the film clock. Preserve a complete closed-lip interval for bilabials; distinguish rounding, spreading and the lower-lip/upper-incisor contact for /f/. Bound transitions so smoothing does not erase closures. This is an articulatory approximation, not captured facial motion or a claim of zero alignment error. [Evidence: `lipsync/prepare_corpus.py`; `lipsync/pronunciation-overrides.json`; `lipsync/make_visemes.py`; `lipsync/qa.json`.]

Apply `lipClose` before opening and rounding, and keep a smile from breaking the closure. Reset controls for every sample. Drive speech only for the visible speaker: the off-camera countdown has `on_screen: false`, so Rain does not mouth that line; listening expressions can continue. Calibrate REST, A, U, B, F, I, closed smile and blink with the complete rig, then inspect phonetic transitions with the final materials and camera. The case records selected final encoded mouth poses for closure, u, ü, f and a; actual listening remains outstanding. [Evidence: `blender/face.py`; `blender/film.py`; `blender/face-preview/qa.json`.]

## 6. Render the evolving scene and retain provenance

Bake body, face, eye target and camera channels for every output frame, then render the evaluated mesh and lighting to a numbered image sequence. The current baker uses linear interpolation between dense samples to avoid unintended curve overshoot. `blender/render_baked.py` renders the packed scene without regenerating its pose or audio. Use a fresh frame directory after changing the scene because that script skips existing frames. The render audit records 360 frame files, and `verification.json` records 360 distinct decoded frames. These checks remain separate from the saved-bake audit and perceptual review. [Evidence: `blender/film.py`.]

Keep third-party attribution with the film and editable delivery: **Rain Rig (CC) Blender Foundation | studio.blender.org — CC BY 4.0**, source `https://studio.blender.org/characters/rain/v3/`. The official archive is named Rain v3.3 and contains `rain_v3.2.blend`. Record the authored acting, face adapter, stage and shader adaptation separately. Preserve the MFA model authors, versions, license and download hashes as well. [Evidence: `assets/rain-provenance.json`; `assets/rain/LICENSE-ATTRIBUTION.txt`; `lipsync/model-sources.json`.]

The current mix report describes selected stock synthetic voices, original procedural music and effects, and a music gap around the sneeze. Its WAV measurement reports −16.50 LUFS and −2.36 dBTP. These are intermediate signal measurements; the report explicitly records no listening review or real-time audiovisual playback. Do not describe the voice, mix or synchronization as perceptually approved. [Evidence: `audio/mix-report.json`.]

## 7. Review the actual final film

Use `in_production` while building. This case now records `render_verified`, `user_acceptance: pending` and `recommendation_eligible: false`. `review.json` identifies the final file hash, complete decode, selected story and mouth-pose sequences, and final caption/credit readability. `verification.json` records nine technical checks, zero measured audio lag and an AAC true peak of −2.35 dBTP. Actual listening and complete real-time audiovisual playback remain unperformed. Keep those scopes visible, and reserve aesthetic acceptance for explicit user feedback.
