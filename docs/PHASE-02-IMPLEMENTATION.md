# Phase 2 implementation report

## Catalogue and status

| Studio | Target | Available | Beta | Experimental | Upcoming within target | Extra builder routes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Physics | 100 | 0 | 100 | 0 | 0 | 4 |
| Light | 60 | 0 | 60 | 0 | 0 | 1 |
| Spacetime | 50 | 0 | 50 | 0 | 0 | 2 |
| Total | 210 | 0 | 210 | 0 | 0 | 7 |

The Phase 2 targets include six Phase 1 demos. Their IDs, slugs and parameter schemas are unchanged, so saved configurations still resolve. Canonical plan codes identify the 210 requested entries. Existing upcoming records that match the requested names retain their IDs. Superseded planning entries were reconciled to the new plan. The 1,400-entry umbrella catalogue still includes the 20 separate Phase 9 cross-studio entries. The other 16 studios retain their experiment sets.

Beta identifies working educational implementations undergoing scientific and instructional review. Several related exercises use the same model family with a different emphasis. The numbers above are route and implementation counts, not certification.

## Baseline audit and infrastructure changes

- Phase 1 used a two-live-experiments validator, an all-model lookup, and dashboard category lists that could not represent the new plan. The validator now checks the requested code sequences and still checks Phase 1 coverage in the other studios. The workspace loads Phase 2 model families on demand.
- Phase 1 baseline builds were rerun for the portal and all 19 studios. The three original reference mockups were inspected and left unchanged. Flagship dashboards gained domain cards, procedural hero motifs and model-driven workspace previews for magnetic particle motion, optical bench work and lensing.
- The parameter editor now snaps values within valid bounds. Project data remains schema version 1 with an optional normalized placement array for Phase 2. Lens and charge placements can be dragged and restored. Offscreen playback pauses. Heavier models use module workers and retain a main-thread fallback.
- The workspaces have shared playback and split-screen comparison, KaTeX, inspector views, generated low/high parameter presets, locally checked prediction tasks, a classroom layout and image, vector, configuration and computed-series export. Canvas WebM is offered when the browser supports recording. Selected rotating objects, lenses and embedding diagrams support procedural Three.js rendering with orbit controls and optional bloom.

## Scientific implementation

Physics covers analytic motion, restitution impulses, energy and momentum, coupled oscillators, RK4, velocity Verlet, Kepler trajectories, softened source fields, analytic gyro-orbits, ideal circuit responses, ideal gases, Planck curves, statistical decay and barrier transmission. Benchmark cases include momentum, inelastic energy loss, gyro-radius, Ohm’s law and ideal-gas pressure. [OpenStax momentum and collisions](https://openstax.org/books/university-physics-volume-1/pages/9-key-equations)

Light uses segment intersections, surface normals, reflection, vector Snell refraction and total internal reflection. Lens diagrams use paraxial propagation. Wave optics uses coherent scalar field summation, a far-field slit envelope, finite-aperture Fresnel quadrature and normalized polarization components. [OpenStax geometrical optics](https://openstax.org/books/university-physics-volume-3/pages/1-key-equations) · [OpenStax diffraction](https://openstax.org/books/university-physics-volume-3/pages/4-key-equations)

Spacetime uses Lorentz boosts and invariants, proper-time and energy–momentum relations, accelerated worldlines, exterior Schwarzschild scales and stationary clocks, weak-field point-mass lensing, and finite-domain null geodesics. The horizon, photon orbit, and shadow use separate quantities. [OpenStax relativity](https://openstax.org/books/university-physics-volume-3/pages/5-key-equations) · [Einstein Online on light deflection](https://www.einstein-online.info/en/spotlight/light_deflection/) · [Einstein Online on the black-hole shadow](https://www.einstein-online.info/en/spotlight/eht/)

## Builders

- Force and Motion Playground configures two objects on a level track and an instantaneous collision.
- Electric Field Builder permits up to four placed charges. Magnetic Field Builder adjusts a single dipole and probe.
- Circuit Playground switches a two-resistor network between series and parallel and controls the source switch.
- Optical Bench Builder traces monochromatic or white light through up to three draggable components. It supports converging and diverging thin lenses, plane and spherical mirrors, glass slabs, prisms, apertures and a movable screen with numerical ray readouts.
- Relativity Scenario Builder compares moving events and clock paths in moving-observer, twin, light-clock, accelerating and signal-exchange configurations. Gravitational Lensing Laboratory computes point-mass image angles and alignment.

## Verification and evidence

- Lint, the catalogue validator, and 252 model and data tests passed. The final production build passed for all 20 apps.
- Edge verified all 210 experiments and seven extra builders online, and reached every model inspector again following a network-disabled reload. The suite also checked optical component selection and dragging, saved placements, comparison, classroom controls, presets, a learning exercise, WebGL and a nonempty WebM export. No page or error-level console messages were recorded on the final run.
- The separate Phase 1 regression passed across the portal, all 19 studios and all 38 Phase 1 experiments. An earlier dashboard assertion expected an offscreen canvas to mount at the original viewport height. The regression now scrolls the lazy preview into view before checking it.
- Median model route readiness measured 33 ms for Physics, 24 ms for Light and 29 ms for Spacetime in the local Edge run. The 95th percentiles were 71, 38 and 54 ms. These are browser timings to a visible inspector. Mobile frame rates remain unmeasured. Vite still reports size warnings for the registry and optional Three.js bundle.

See the [machine-readable checkpoint](../catalogue/phase2-progress.json), [mathematical test output](../artifacts/phase2-model-tests.log), [production build log](../artifacts/phase2-production-build.log), [flagship browser log](../artifacts/phase2-browser.log), [Phase 1 regression log](../artifacts/phase2-phase1-regression.log), and [reference comparison](../artifacts/phase2-screenshots/reference-comparison.jpg).

## Remaining acceptance work

- Expand the bench from three slots into a free-layout component editor. Add arbitrary circuit wiring, ramp and spring construction, magnetic multisource arrangements and arbitrary multi-object worldline editing.
- Expand model-specific presets, full authored beginner and advanced lessons, real-world examples, misconception guidance and challenge coverage. The current lesson materials center on equations, assumptions, observed measurements and prediction prompts.
- Add model-specific chart/axis annotations, broader unit switching, measurement tools and richer scientific artwork export. Three-dimensional views have gesture orbit controls. General 2D pinch-and-pan, classroom annotations and full custom export composition remain open.
- Continue visual refinement toward the mockups and extend the render profiles to more 3D models. Illustration geometry and plot projections simplify the underlying model. Lens results rely on small-angle approximations where labeled. The black-hole shadow is an analytic impact parameter, and the Penrose diagram compactifies flat spacetime. The wormhole view is hypothetical. Thermal convection is a buoyant parcel model.
- Validate model assumptions and teaching quality per experiment before promotion. Runtime metadata updates the document title, description and search visibility. Per-experiment HTML prerenders, canonical paths and social preview artwork remain open on this hash-routed static platform.
