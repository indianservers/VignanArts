# Weather and Music Studio · Next 50 concepts

The design pass uses the first 50 entries marked **Upcoming** in the checked-in experiment catalogue when work began. In catalogue order, this covers eight Weather Studio concepts and 42 Music Studio concepts, from **9.53 Cold pool gust fronts** through **10.54 Tuplet alignment**. The sequence skips existing live routes. [Experiment catalogue](../../catalogue/experiments.json)

| Positions | Design briefs |
| --- | --- |
| 1–13 | [Weather systems, Room Reverberation, Raga Phrases, and sound fundamentals](01-13.md) |
| 14–26 | [Rhythm distribution, tuning, harmony, signal analysis, and room modes](14-26.md) |
| 27–38 | [Pulse synthesis, groove, dynamics, reflections, and pitch class](27-38.md) |
| 39–50 | [Triplets, chord scales, spatial sound, sampling, piano stretch, and tuplets](39-50.md) |

Each brief includes a short explanation suitable for the demo, the action a learner takes, what the scene and audio reveal, the scientific model, and a measurable acceptance case.

## Build sequence

1. **Prototype one of each interaction type.** Use Cold pool gust fronts for editable stations and linked weather traces, Room modal frequencies for a spatial probe, Short-time Fourier spectrogram for a time-frequency inspection tool, and Tuplet alignment for clock-synchronized audio and graphics. Exercise the main gesture and its keyboard equivalent at phone widths before reusing the primitives.
2. **Build Weather views around observations.** Keep analyzed, simulated, and interpolated quantities visually distinct. Use shared units for temperature, height and pressure. For spatial scenes, pair rotatable geometry with a section that preserves the key measurement. Label synthetic profiles, model limits and exaggerated scales where they appear.
3. **Build Music views from one signal or event stream per demo.** Draw spectrum stems, envelopes and onset markers from the samples or events that are actually auditioned. Reuse the shared audio preview and start sound after an explicit play action. Keep listening gain conservative. Level-match timbre comparisons while retaining meaningful level differences in directivity and dynamics demos. Keep source clips generated or bundled for offline use. [Music audio preview](../../packages/experiment-framework/late/music-preview.ts)
4. **Compare neighboring lessons in review.** Gust-front arrival follows a moving boundary at stations, while the squall-line lesson compares opposing circulations and updraft tilt. Room reverberation measures the decay tail, room modes map standing-wave nodes, and early reflections resolve individual paths. Triplet subdivision fits three hits into one beat, tuplet alignment compares coincident onsets across two grids, and metric modulation uses a shared rhythmic unit to change tempo.
5. **Verify through each experiment route.** Run the brief’s acceptance case, exercise its main interaction using a pointer and keyboard, and verify the concept explanation and numerical readout in the workspace. For Music, compare scheduled playback with the visual cursor and check that silent mode still communicates the result. For 3D, check the alternate view and recovery when WebGL is unavailable. Verify a narrow layout and offline reopening before promotion.

Use the existing studio shell. Give the manipulated quantity and measured response the clearest visual weight. Put the comparison on the same scale and clock where that helps learners see a change, and pair color with labels, shapes, or line patterns. [Project design system](../DESIGN-SYSTEM.md)

## Implementation and verification

The 50 routes are registered as Beta under their original catalogue IDs. The eight Weather demos connect controls to observations such as station arrival times, snow depth, updraft tilt and the reconstructed inversion. All 42 Music demos can play generated, concept-specific audio. Their graphs and numerical readouts remain available in silence.

Squall line cold pool, Room Reverberation, Room modal frequencies, Early reflections by image sources, and Directivity of a loudspeaker include rotatable WebGL views and retain their 2D measurement views.

From the workspace root, regenerate the catalogue, build the two studios, and run the browser suite.

```powershell
npm run catalogue:generate
npm run build:studio -- weather music
node tests/weather-music-next-50-browser.mjs
```

The suite checks visible explanations, mobile layout, direct dragging, corresponding keyboard controls, CSV data and offline reopening. The audio checks inspect the buffers started by Web Audio and verify playback progress. The 3D checks orbit each scene and simulate unavailable WebGL to exercise its 2D fallback. [Route-by-route browser results](../../artifacts/weather-music-next-50/browser-report.json)

The physical models use educational idealizations. Squall-line tilt illustrates the sign of the circulation imbalance, room models use idealized geometry and boundary conditions, and the Yaman lesson uses a synthesized teaching phrase over a drone. The workspace explains these assumptions.
