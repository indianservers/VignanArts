# Catalogue continuation

The local release candidate began with 638 Beta entries and 762 Upcoming entries. The continuation keeps the same experiment IDs and routes. Existing entries retain their status unless a computed model passes verification.

| Batch | Scope |
| --- | --- |
| Chemistry | Molecular Motion and Temperature compares Maxwell speed distributions and molar mean translational energy. This was Chemistry's only Upcoming entry. |
| Mechanical 1 | Bearing reactions, stress-life fatigue, joint preload, shaft runout and critical speed, true stress conversion, ideal Diesel and Otto cycles, and gear backlash. |
| Mechanical 2 | Worm drive backdriving, hole stress concentration, drill point geometry, ideal gas compressor temperature, belt pitch, tool roughness, reversible cooling, thermal stress and growth, key shear and cylinder force. |

The batch browser test checks mobile layout, parameter response, CSV downloads and reopening offline. `catalogue/release-progress.json` records verified experiment IDs and the latest audited release counts. The models use educational idealizations, including lossless or steady-state behavior where stated. The release package remains local.

Those batches promoted 21 entries and completed Chemistry. At that checkpoint, Mechanical had 58 studio entries and one cross-studio entry remaining. The overall catalogue stood at 659 Beta and 741 Upcoming entries.

## Mechanical completion

The next batch implements 31 statics, contact, materials, metrology, and thermal-system models. Its local release checkpoint is retained at `artifacts/mechanical-statics-release-progress.json`. The first broad audit timed out on three existing studios while waiting for their offline status. All three passed isolated offline reruns.

The final Mechanical batch implements the other 27 studio experiments and the feedback-controlled transmission cross-studio experiment. The mechanism experiments include ideal kinematics and approximate clearance, surge, and contact models. The transmission demo integrates a torque-limited speed controller with a load step. [Peaucellier linkage geometry](https://en.wikipedia.org/wiki/Peaucellier%E2%80%93Lipkin_linkage) · [Elliptical gear velocity ratio](https://www.jstage.jst.go.jp/article/jamdsm/6/4/6_498/_pdf) · [Helical spring surge derivation](https://www.roymech.co.uk/Useful_Tables/Springs/Springs_Surge.html)

Mechanical now has 100 studio experiments and its cross-studio experiment at Beta. Its two additional builder routes retain their prior status. All 59 promotions passed targeted browser checks for the parameter controls, stepping, CSV files, mobile width, and reopening offline. Both batches are recorded in the release checkpoint. Fluid’s catalogue was held at the previous checkpoint throughout this work.

## Fluid completion

The hydraulics batch promotes 27 experiments covering pipe networks, pumps, free-surface jumps, capillarity, similarity, and compressible-flow relations. Its batch evidence records parameter interaction, stepping, CSV export, mobile layout, and offline reopening. The compressible-flow calculations assume a calorically perfect gas. [NASA reference for compressible-flow relations](https://www.nasa.gov/wp-content/uploads/2023/03/equations-tables-charts-compressibleflow-report-1135.pdf)

The dynamics batch covers the other 24 studio experiments and the cross-studio watershed tracer. Numerical examples include regularized vortex-sheet evolution, image-pair cross-correlation, Blasius integration, double-gyre advection, and source-panel collocation on an ellipse. The watershed visualization uses an inert unit pulse in a synthetic channel. It illustrates advection and dispersion without site data. Models identify their idealizations in the workspace. [Blasius similarity derivation](https://www.havalab.org/teaching/F26-LectureNotes/MANE2720_LectureNotes_Chapter7.pdf) · [Constant-strength source panels](https://flow.byu.edu/FLOWPanel.jl/v1.2/elements/constantsource/)

Fluid now has 60 studio experiments and its cross-studio experiment at Beta, plus its existing builder. All 52 promotions passed targeted browser interaction, timeline stepping, mobile width, CSV, and offline checks. The hydraulics checkpoint is preserved at `artifacts/fluid-hydraulics-release-progress.json`.

## Astronomy

This batch follows the catalogue's Upcoming order at the start of the Astronomy continuation, from **Lagrange Points** through **Tidal streams**. Each lab explains what its model shows, provides a concept-specific control and reports the result with measurements and downloadable data. The [experiment catalogue](EXPERIMENT-CATALOGUE.md) lists all 50 models and their assumptions.

| Lab | What to try |
| --- | --- |
| Lagrange Points | Move the test particle from one equilibrium neighborhood to another and compare its path in the rotating frame. |
| Transit timing variations | Select a transit and read its timing residual against a constant-period prediction. |
| Spiral density waves | Move the tracer through corotation and see it switch from overtaking to falling behind the spiral pattern. |
| Radio interferometer baseline | Change the baseline and source separation to see how the fringe response distinguishes the sources. |
| Aperture synthesis | Change the sampling coverage and compare the resulting reconstruction with the source. |
| Occultation timing | Drag the middle station across the shadow and compare its blackout with the two neighboring stations. |
| Near-Earth encounter geometry | Rotate the flyby in 3D and compare its apparent position with its perpendicular miss distance. |
| Cosmic lookback time | Increase redshift and see the emission marker move to an earlier, more compact universe. |
| Signal stacking | Compare noisy exposures with the stack and track how the signal-to-noise ratio changes. |
| Tidal streams | Wind up the leading and trailing debris arms, then orbit the 3D view to inspect how they overlap. |

The models use synthetic observations and simplified physical assumptions. Reference notes for selected models include [galactic dynamics and dynamical friction](https://www.astro.yale.edu/vdbosch/GalDyn.pdf#page=250), [the Particle Data Group review of primordial abundances](https://pdg.lbl.gov/2025/reviews/rpp2025-rev-bbang-nucleosynthesis.pdf), [single-body meteor physics](https://adsabs.harvard.edu/pdf/2005M%26PS...40...35C), and [UCLA's cosmology tutorial](https://www.astro.ucla.edu/~wright/cosmoall.htm).

Build with `npm run build:studio -- cosmic` and run `node tests/astronomy-batch-browser.mjs` for a route-by-route browser check. The batch passed mobile control, CSV, timeline stepping and offline checks for all 50 routes. The browser check also dragged the Jeans instability timeline directly on the canvas, rotated the tidal-stream scene and captured the four WebGL views. Set `PLAYWRIGHT_CHANNEL=msedge` to use installed Edge.

## Cosmic Studio design batch

The [next 50 Cosmic Studio concepts](astronomy-next-50/README.md) define the model, learner interaction, visualization, and acceptance check for each entry in catalogue order.

## Cosmic Studio observation and motion

The 20-demo batch connects controls to visible effects. Compare the orbit and illuminated disk for lunar phases, watch an eclipse disappear as the orbital inclination changes, and switch observing positions to measure stellar parallax. Binary Star Orbits and Pulsar lighthouse include rotatable WebGL scenes and corresponding 2D views. The models state their educational assumptions alongside the equations and measurements. [NASA tidal locking](https://science.nasa.gov/moon/tidal-locking/) · [OpenStax Doppler and transit observations](https://openstax.org/books/astronomy-2e/pages/21-4-planets-beyond-the-solar-system-search-and-discovery) · [OpenStax parallax](https://openstax.org/books/astronomy-2e/pages/19-2-surveying-the-stars)

At this batch checkpoint, the catalogue contained 790 Beta and 610 Upcoming entries. The saved full-release checkpoint records its original audited build.

## Cosmic and Earth Studio

This batch advanced 50 entries from Upcoming to Beta in catalogue order. It covers the two Cosmic labs on barycentric velocity and encounter probability and 48 Earth labs through Groundwater recharge balance. The design brief lists the learner task and visible evidence for each demo. [The 50-demo design brief](EARTH-STUDIO-CONCEPT-BATCH.md)

The source catalogue has 890 Beta and 510 Upcoming entries at this checkpoint. The Cosmic and Earth Studio builds can be verified with `npm run build:studio -- cosmic earth` and `node tests/earth-concept-batch-browser.mjs`.

## Earth history and Ecosystem Studio

The next 50 experiments complete the four remaining Earth Studio topics and add 46 Ecosystem Studio demos through Wetland hydroperiod. The visualizations include sampling instruments, field maps, population trajectories, and three rotatable 3D scenes. The design brief records the learner action and what it demonstrates for each route. [Earth history and ecosystem design brief](ECOSYSTEM-CONCEPT-BATCH.md)

At this checkpoint the source catalogue has 940 Beta and 460 Upcoming entries. The targeted browser check is `node tests/ecosystem-concept-batch-browser.mjs`.

## Ecosystem fieldwork and Weather Studio

This batch completes Ecosystem Studio’s six remaining studio-specific entries and adds 44 Weather Studio experiments through Dry parcel buoyancy. The labs include field sampling, atmospheric profiles, weather instruments, and rotatable 3D views of a canopy gap, an idealized vortex, and a radar beam. [The 50 concept explanations and learner tasks](WEATHER-CONCEPT-BATCH.md)

The source catalogue has 990 Beta and 410 Upcoming entries at this checkpoint. The browser check for both studios is `node tests/weather-concept-batch-browser.mjs`.

## Weather and Music design batch

The [next 50 Weather and Music concepts](weather-music-next-50/README.md) cover the eight remaining Weather entries and the first 42 Music entries in the Upcoming catalogue snapshot at the start of the design pass. Each brief defines a learner interaction, view, explanation and measurable acceptance case.

## Weather and Music Studio

This batch moves the last eight studio-specific Weather experiments and the next 42 Music experiments to Beta, from Cold pool gust fronts through Tuplet alignment. The labs pair model-specific canvas controls with measurements and CSV. Music previews use each lab's signal or score. Five labs add rotatable 3D views for the squall line, room reverberation, room modes, early reflections, and speaker directivity. [Concept explanations and learner tasks](weather-music/README.md)

Build both studios with `npm run build:studio -- weather music`. Run `node tests/weather-music-next-50-browser.mjs` after the build to verify the complete batch.

## Music and Illusion design batch

The [next 50 Music and Illusion concepts](music-illusion-next-50/README.md) cover 25 entries in each studio from the Upcoming catalogue snapshot at the start of the design pass. Each brief specifies the learner interaction, visuals or audio, and an acceptance case.

## Music and Illusion Studio

This batch moves 50 entries to Beta, from Tritone substitution through Common fate grouping, in the catalogue order at the start of the work. The 25 Music labs pair a measured visual with synthesized audio. The 25 Illusion labs pair a stimulus with a control, a comparison or a reveal. Six scenes also show rotatable 3D geometry. [Concept explanations and learner tasks](music-illusion/README.md)

The catalogue checkpoint has 1,090 Beta and 310 Upcoming entries. Build with `npm run build:studio -- music illusion` and use `node tests/music-illusion-concept-batch-browser.mjs` to verify the batch.

## Illusion Studio continuation

The next 50 experiments cover Impossible cube alignment through Binocular rivalry concept. Learners can compare matched stimuli, reveal source geometry, or try an observation task. Six spatial scenes share geometry with the 2D views. [Activities and verification cases for all 50 concepts](illusion-next-50/README.md)

At this checkpoint the catalogue has 1,140 Beta and 260 Upcoming entries. Build with `npm run build:studio -- illusion` and verify with `node tests/illusion-next-concept-batch-browser.mjs`.

## Illusion and Robotics Studio continuation

The next 50 Upcoming entries run from Visual search set size through Waypoint following with pure pursuit. They complete the remaining studio-specific Illusion entries and add 39 Robotics labs. Nine demos include a rotatable spatial view that uses the same geometry as the 2D model. [Activity and verification guide](illusion-robotics-next-50/README.md)

At this checkpoint the catalogue has 1,212 Beta and 188 Upcoming entries. Build with `npm run build:studio -- illusion robotics portal` and verify with `node tests/illusion-robotics-concept-batch-browser.mjs`.

## Robotics and AI Studio continuation

The next 50 Upcoming entries run from Velocity obstacles through Value iteration, completing the studio-specific Robotics list and adding 33 AI demos. Three Robotics demos use the same model for a 2D diagram and a rotatable mechanism. [Per-concept activities and verification cases](robotics-ai-next-50/README.md)

At this checkpoint the catalogue has 1,262 Beta and 138 Upcoming entries. Build with `npm run build:studio -- robotics ai portal` and verify with `node tests/robotics-ai-concept-batch-browser.mjs`.

## AI and Ocean Studio continuation

The next 50 Upcoming entries run from K-fold cross-validation through Coral bleaching degree heating weeks. They complete the studio-specific AI list and add 19 Ocean demos. Five use a rotatable 3D view to reveal the landscape, depth structure or rotating surface. [Per-concept activities and verification cases](ai-ocean-next-50/README.md)

At this checkpoint the catalogue has 1,312 Beta and 88 Upcoming entries. Build with `npm run build:studio -- ai ocean portal` and verify with `node tests/ai-ocean-concept-batch-browser.mjs`.

## Ocean and Architecture Studio continuation

The next 50 Upcoming entries run from Estuary salt wedge through Concrete curing temperature profile. They complete the studio-specific Ocean list and add 21 Architecture demos. Eleven spatial scenes expose model geometry behind their 2D measurements. [Per-concept activities and verification cases](ocean-architecture-next-50/README.md)

At this checkpoint the catalogue has 1,362 Beta and 38 Upcoming entries. Build with `npm run build:studio -- ocean architecture portal` and verify with `node tests/ocean-architecture-concept-batch-browser.mjs`.

## Final Upcoming catalogue batch

The remaining 38 entries include 26 Architecture experiments and 12 cross-studio labs. Twelve include rotatable 3D views. The catalogue now lists 1,400 Beta experiments and zero Upcoming entries. [Activities and verification cases](final-catalogue/README.md)

Build with `npm run build` and verify the last batch with `node tests/final-catalogue-browser.mjs`.

## Full Upcoming catalogue and implementation checkpoint

The [Upcoming lab design catalogue](upcoming-labs/README.md) covers the frozen set of 310 entries, including 13 cross-studio projects, with a separate learner action, visual treatment and measurable acceptance check for each.

At the end of this pass, 72 of those entries were at Beta. The coordinated Illusion continuation added 50, and the additional batch added 22 across Illusion, Robotics, AI, Ocean, Architecture and Light. The catalogue now contains 1,162 Beta and 238 Upcoming entries. The [22-demo browser run](../artifacts/upcoming-starter-browser.log) records mobile interaction, CSV and offline reopening, as well as rotating the pinhole camera scene and returning to the 2D view.

## 50-concept studio expansion

After the original catalogue reached 1,400 Beta experiments, Phase 11 added 50 original interactive demos across all 19 studios. The catalogue has 1,450 Beta experiments. [Activities and verification checks](catalogue-expansion/README.md)

## Second 50-concept studio expansion

Phase 12 adds another 50 original demos across all 19 studios, for 1,500 Beta experiments. Five of the new entries have rotatable 3D views. [Activities and verification checks](catalogue-expansion-two/README.md)

## Third 50-concept studio expansion

Phase 13 adds 50 original demos across all 19 studios, for 1,550 Beta experiments. [Activities and learning checks](catalogue-expansion-three/README.md)
