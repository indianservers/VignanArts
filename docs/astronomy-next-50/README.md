# Cosmic Studio · Next 50 concepts

This plan follows the first 50 entries marked **Upcoming** in the checked-in [experiment catalogue](../../catalogue/experiments.json), in file order at the start of this design pass. During the pass, the generated catalogue was refreshed and the 18 entries with source models moved to Beta. The original selection is kept here so those demos receive the same interaction and visual review as the rest of the batch. The batch starts at **6.4 Stellar Color–Magnitude Diagram** and ends at **6.58 Obliquity and sunlight**. IDs are nonconsecutive because the selection skips existing Beta entries.

| Catalogue positions | Design briefs |
| --- | --- |
| 1–13 | [Stellar Color–Magnitude Diagram through Orbital eccentricity seasons](01-13.md) |
| 14–26 | [Spectral absorption lines through Planetary ring gaps](14-26.md) |
| 27–38 | [Parallax triangulation through Mercury orbital resonance](27-38.md) |
| 39–50 | [Cepheid period–luminosity through Obliquity and sunlight](39-50.md) |

Each brief describes what the learner should understand, what they manipulate or measure, what the main visual shows, and a scientific result to verify in the finished demo.

## Build sequence

1. **Reuse the existing Cosmic models where they agree with the brief.** The motion and observation batches already define 18 of these topics. Treat those definitions as the numerical starting point and audit the planned interactions against the existing implementation. The catalogue generator can promote a matched definition to Beta, so review its output against the verified routes before taking a release snapshot. [Motion models](../../packages/experiment-framework/combined/cosmic-motion-batch.ts) · [Observation models](../../packages/experiment-framework/combined/cosmic-observation-batch.ts) · [Catalogue generator](../../scripts/catalogue.mjs)
2. **Build a first pass across the different visual techniques.** Start with the color–magnitude plot for linked selection, lunar phases for synchronized 3D and observer views, occultation timing for a multi-station measurement, and aperture synthesis for interactive image reconstruction. Confirm those interactions on desktop and phone before extending the same rendering and input primitives across the batch.
3. **Share calculations across related demos.** Use the same flat ΛCDM background for angular-diameter distance, luminosity distance and lookback time. Keep each observable and its units visible. Reuse projected sky and orbit geometry across applicable demos while keeping the learner tasks distinct.
4. **Review neighbouring concepts together.** Eccentricity isolates distance and orbital speed, while obliquity isolates tilt, sun angle and day length. One radio baseline samples a visibility, while aperture synthesis combines many visibility samples into a sky image. Equatorial mount alignment sets the axis from sky geometry, while polar alignment error diagnoses drift in timed exposures.
5. **Verify through the actual experiment routes.** Run each brief’s numerical check, exercise its main interaction with touch and keyboard, and check narrow layout, reduced motion and offline reopening. For a 3D scene, confirm that an orthographic view or an equivalent 2D readout preserves the measurement when WebGL is unavailable. Include the visible computed quantity in exports where the workspace provides them.

## Visual and interaction direction

Use the existing Cosmic Studio shell and give the measurement visual the strongest contrast. Reserve accent colors for data roles such as the active trial, pinned comparison and measured feature. Use labels, patterns or markers alongside color. Keep background stars subdued in instrument views where they could be mistaken for signal. Arrange the controls beside the principal scene on desktop and keep the manipulated feature and its readout adjacent on mobile. Every direct manipulation needs a labeled keyboard equivalent and a reset to its teaching preset. [Project design system](../DESIGN-SYSTEM.md)

## Implementation and verification

All 50 routes are registered in Cosmic Studio with their original IDs. The four model modules are loaded after the earlier astronomy definitions, so the versions covered by this plan are the ones learners see. The 2D scenes have draggable controls with named parameter equivalents. Binary Star Orbits, Lunar Phases, Near-Earth encounter geometry and Obliquity and sunlight also have orbitable WebGL scenes.

From the workspace root, run:

```powershell
npm run catalogue:generate
npm run build:studio -- cosmic
node tests/cosmic-next-50-browser.mjs
```

The browser sweep checks each route’s explanation, mobile width, direct manipulation, input response, single stepping, CSV download and offline reopening. It also verifies that the 50 default scenes render distinct images and opens all four WebGL views. [Route-by-route results](../../artifacts/cosmic-next-50/browser-report.json)

Some labs use deliberately reduced models. For example, the meteoroid lab follows a single ablation body, the galaxy flyby uses tracer particles, and the primordial-abundance lab uses an analytical deuterium fit and approximate trends for the other isotopes. The demos describe these assumptions in the workspace. [Primordial abundance review](https://pdg.lbl.gov/2024/reviews/rpp2024-rev-bbang-nucleosynthesis.pdf) · [Deuterium fit](https://arxiv.org/abs/astro-ph/0511534)
