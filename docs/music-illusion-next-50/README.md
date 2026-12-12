# Music and Illusion Studio · Next 50 concepts

This batch follows the first 50 entries marked **Upcoming** in the experiment catalogue when the design pass began. It covers 25 Music Studio and 25 Illusion Studio concepts, from **10.55 Tritone substitution** through **11.32 Common fate grouping**. [Experiment catalogue](../../catalogue/experiments.json)

| Positions | Design briefs |
| --- | --- |
| 1–13 | [Harmony, acoustics, envelopes, tuning, rhythm, and measurement](01-13.md) |
| 14–25 | [Loudness, physical sound, timing, pitch, and sampling](14-25.md) |
| 26–38 | [Lightness, depth, perspective, motion, and grouping](26-38.md) |
| 39–50 | [Parallax, ambiguous contours, impossible geometry, and visual organization](39-50.md) |

Every brief explains the concept, specifies the learner's action and its feedback, and states the model and a measurable acceptance case.

## Build and review sequence

1. **Prototype the different interactions.** Start with Tritone substitution for comparative listening, Equal-loudness contours for measured versus judged response, Checker Shadow for pixel sampling, Ames Room for a calibrated viewpoint and spatial reveal, and Beta movement for frame-accurate exposure. Verify that each remains legible on a phone before reusing its components.
2. **Let the sound demonstrate the Music concept.** Derive playback and displays from the same samples or scheduled note events. Provide an explicit play control and preserve signal-level differences when they are the lesson. For a level-matched comparison, show what was matched. Present dB SPL reference curves separately from uncalibrated playback settings. Put the outcome beside the active control so the demo works with sound muted. [Audio infrastructure](../../packages/experiment-framework/late/music-preview.ts)
3. **Keep Illusion stimuli clean.** Give the stimulus a neutral surround, and put labels and guides in a reveal layer that can be hidden. Avoid gradients, glow and smoothing where they could change the test pixels. Invite learners to record their perceptions before showing geometric or pixel evidence. Accept multiple interpretations and reports of no effect.
4. **Use 3D to reveal spatial relationships.** Preserve the calibrated view, then let learners move the camera, inspect occlusion or measure the scene in a cutaway. Provide a 2D plan or section with the same evidence when WebGL is unavailable. Use 2D for precise line alignment, contrast, grouping and timed exposures.
5. **Review related lessons together.** Equal-loudness contours compare loudness across frequency, while pan law changes stereo gain as a source moves. Phi presents perceived movement without a traveling object, while beta presents apparent object motion. Rubin's vase demonstrates changing border ownership. The duck–rabbit reinterprets the same foreground figure. White's effect places equal-gray tabs in a grating. The Bezold demo changes the appearance of a weave by swapping its accent threads.
6. **Verify through the experiment routes.** Run each brief's acceptance case. Exercise the main gesture with pointer, touch and keyboard, check narrow layout and offline reopening, and confirm that timing labels match playback or frame events. Offer step-through controls for motion demos. For 3D, test the calibrated view, the reveal and the fallback. [Project design system](../DESIGN-SYSTEM.md)
