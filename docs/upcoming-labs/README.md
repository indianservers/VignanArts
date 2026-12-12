# Upcoming labs · Complete design catalogue

This design catalogue covers all **310 entries** marked Upcoming at the start of the work. The [frozen catalogue snapshot](snapshot.json) records their original order, IDs, names and route slugs. The live catalogue may advance as individual labs are built and verified.

| Brief | Standalone labs | Cross-studio labs |
| --- | ---: | ---: |
| [Illusion Studio](illusion.md) | 65 | 1 |
| [Robotics Studio](robotics.md) | 60 | 1 |
| [AI Studio](ai.md) | 69 | 1 |
| [Ocean Studio](ocean.md) | 52 | 1 |
| [Architecture Studio](architecture.md) | 51 | 0 |
| [Additional cross-studio projects](cross-studio.md) | 0 | 9 |
| **Total** | **297** | **13** |

Each brief identifies what the learner changes, the view that exposes the result, and a measurable check that can distinguish a correct implementation from a convincing-looking animation. Equations and limits specify the intended teaching model. Numeric acceptance criteria can be exercised independently of the browser.

## Implementation order

1. **Build the visual evidence around the concept.** Use locked before/after stimuli for perception studies, geometry overlays for robotics, fixed cohorts for classifier comparisons, paired depth and plan views for ocean processes, and aligned plan/section or force diagrams for architecture.
2. **Share the science where experiments use the same quantities.** Reuse projection and pose operations across Robotics, seeded datasets across AI, group velocity and tracer utilities across Ocean, and structural or environmental primitives across Architecture. Each lab retains its own manipulation and measured outcome.
3. **Add 3D where it reveals evidence that a fixed view hides.** Use it for camera frusta and occlusion, surface curvature, physical stratification, and building volumes where relevant. Keep measurements readable in 2D, with keyboard-accessible equivalents for scene handles.
4. **Verify before promotion.** Check the stated numerical limit, then open the actual route and test mobile layout, input response, data export, and offline reopening. For perception trials, keep measured stimulus properties separate from a learner’s subjective response. For cross-studio labs, also check that both views use the same units and underlying inputs.

Use the [live catalogue](../EXPERIMENT-CATALOGUE.md) for current Beta and Upcoming status. The briefs cover the entire snapshot, including entries whose implementation is still pending.

## Implementation progress

| Work in this pass | Demos |
| --- | ---: |
| Coordinated Illusion continuation | 50 |
| Additional perception and motion trials | 4 |
| Robotics geometry and projection | 4 |
| AI threshold and calibration workbench | 5 |
| Ocean wave, heat, and light instruments | 4 |
| Architecture force, facade, and movement studies | 4 |
| Cross-studio stellar spectroscope | 1 |
| **Implemented from the snapshot** | **72** |
| **Planned and still Upcoming** | **238** |

The 22 additional demos can be verified together using [the starter browser check](../../tests/upcoming-starter-browser.mjs). It checks distinct default views, mobile controls, explanations, CSV data, selected scene handles, the camera’s 3D view, and offline reopening.
