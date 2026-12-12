# Studio expansion III

Phase 13 adds 50 original interactive experiments. Studios 1–12 each gain three and studios 13–19 each gain two, bringing the catalogue to 1,550 experiments.

| Demos | Interaction, visualization, and learning checks |
| --- | --- |
| 15 across Physics, Chemistry, Mechanical, Fluid, and Light | [Fundamentals](fundamentals.md) |
| 12 across Cosmic, Earth, Ecosystem, and Weather | [Planet and atmosphere](planet-sound.md) |
| 3 in Music | [Sound and listening](music.md) |
| 12 across Illusion, Spacetime, Mathematics, Biology, and Quantum | [Perception and mathematics](perception-math.md) |
| 8 across Robotics, AI, Ocean, and Architecture | [Applied models](applied.md) |

The demo pages link changes in the scene to live measurements and a model explanation. Each includes a direct scene control, keyboard-operable parameters, and CSV export.

Bessel beam self-healing, the Laplace plane of a satellite, and stagger-tuned acoustic ceiling cavities also offer rotatable 3D views. The three Music experiments generate audio from their current settings.

After building the portal and studios, set `CATALOGUE_EXPANSION_PHASE=13` in the test environment and run `node tests/catalogue-expansion-browser.mjs` to check the batch.
