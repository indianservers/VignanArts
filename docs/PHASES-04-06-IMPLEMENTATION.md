# AIMER Discovery Studios — Phases 4–6 checkpoint

The catalogue now contains 100 working experiments across the nine studios, including 18 earlier demonstrations. The 11 builder routes are additional. The remaining 520 catalogue entries retain their original IDs and URLs and appear as Upcoming. The overall catalogue still contains 1,400 records.

| Studio | Working | Target | Additional builders | Flagship capability |
| --- | ---: | ---: | ---: | --- |
| Mechanical | 22 | 100 | 2 | External gear pair with optional idler, ideal torque and speed measurements, and a radial cam gripper |
| Robotics | 20 | 80 | 2 | Planar robot with two to four links and constrained inverse kinematics, plus a separate chess gantry |
| Architecture | 9 | 60 | 1 | Parametric shell and dome, projected wireframe, orbitable WebGL preview and OBJ mesh |
| Fluid | 9 | 60 | 1 | Analytical cylinder streamlines, heading and speed controls |
| Ocean | 8 | 60 | 1 | Two finite-depth wave components with animated 3D surface, cross-section and dispersion measurements |
| Weather | 8 | 60 | 1 | Lifted-parcel and environmental temperature profiles with approximate condensation altitude |
| Cosmic | 8 | 80 | 1 | Twenty selectable educational views, including orbit frames, planetary patterns, worldlines and toy three-body integration |
| Earth | 8 | 60 | 1 | Three idealized boundary types and a rotating layer cutaway |
| Ecosystem | 8 | 60 | 1 | Adjustable continuous predator–prey system with population curves |

## Scope still open

- Align the studio category taxonomy and dashboard layouts with the supplied mockups. The current dashboards use the shared shell with studio-specific illustrations and featured workspaces. The reference review shows larger gaps in hero artwork, category illustrations, and multi-panel studio layouts.
- Expand assembly and robot construction to a component palette with attachment constraints, collision handling and reusable assemblies. Add architecture tooling for bridge construction, load cases and the rest of the requested geometry families.
- Add tunnel obstacles, viscous and vorticity solvers, coupled ocean current and stratification views, and the full atmospheric terrain, pressure, wind and precipitation sandbox.
- Add Cosmic’s four-pane comparison, independently switchable motions, named connection cadences, editable orbital elements, and a true spatial trajectory view. The 3D trajectory option currently tilts a planar orbit projection. The existing shared comparison pins two parameter states.
- Add terrain evolution, seismic playback and mantle convection to Dynamic Earth. Extend the ecology workspace to seeded agents, habitats and multi-level food webs.
- Extend educational sequences and export coverage where requested and scientifically applicable. Keep unsupported output formats hidden.

## Scientific boundaries

The mechanical torque model is lossless and tooth profiles are schematic. Robot reach is subject to joint limits and the inverse solver may converge to a local solution. Architecture outputs describe ideal geometry and introductory calculations. Fluid streamlines are inviscid potential flow with display tracers. Ocean dispersion assumes constant depth and small-amplitude waves. Tidal examples use hypothetical phases and amplitudes. Weather parcel cooling uses constant lapse rates and an approximate dew-point relation.

Cosmic uses fixed coplanar Kepler elements, illustrative galactic drift and an idealized expansion scenario. Its experimental three-body view uses softened gravity and fixed-step integration. Observational ephemerides require time-dependent orbital elements or an ephemeris service. [JPL approximate planetary positions](https://ssd.jpl.nasa.gov/planets/approx_pos.html)

Earth boundaries are schematic geometric cases. The ecosystem model uses continuous expected population counts with fixed interaction coefficients. Both are educational demonstrations.

## Resume

The experiment registry is generated with `npm run catalogue:generate`. Model sources live in `packages/experiment-framework/combined/`. The verification record and per-studio checkpoint are in [phases-04-06-progress.json](../catalogue/phases-04-06-progress.json). Browser screenshots and checks are in `artifacts/phases-04-06/`.

Run `npm run lint`, `npm run validate`, `npm test` and `npm run build` before `npm run test:phases-04-06`. The browser suite reopens every working experiment and builder offline, checks flagship exports and mobile widths, and exercises the three newly connected WebGL views and Cosmic’s twenty view choices.
