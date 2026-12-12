# Cross-studio · Upcoming lab briefs

These projects combine two scientific views around one task and one common set of numerical inputs. Cross-studio entries owned by their host-studio plans are linked from the batch index.

## cross.5 · Design a Spectroscope for Stellar Light

- **Concept** — A diffraction grating separates spectral lines according to wavelength and ruling density, while slit width affects how clearly neighboring lines resolve.
- **Interaction and view** — Build the slit, grating and detector on an optical bench combining side-view rays with a rendered spectrum. Switch between two synthetic stellar spectra and try to separate a labeled close line pair.
- **Acceptance check** — For normal incidence and fixed order, check sin θ = mλ/d. An order cannot propagate if the absolute value of mλ/d exceeds one.

## cross.6 · Orbit Transfer and Propellant Budget

- **Concept** — A simple coplanar transfer links two circular orbits with burns at the ends of an ellipse. Required propellant depends on total velocity change and specific impulse.
- **Interaction and view** — Drag the target orbit radius in a rotatable diagram, then move time along the transfer and inspect the two speed changes beside a propellant budget.
- **Acceptance check** — Equal orbital radii give zero transfer burn in this idealization. Keep mass ratio dimensionless, use a named gravitational parameter, and omit atmosphere, inclination changes and gravity losses.

## cross.7 · Seismic Response of a Building

- **Concept** — Ground motion excites different structural periods and damping changes the response.
- **Interaction and view** — Send the same synthetic base acceleration through a flexible and a stiff building. Brush the frequency band dominating each response and compare floor traces with a mode-shape overlay.
- **Acceptance check** — With zero ground input and zero initial conditions, all response traces remain zero. Use dimensioned linear oscillators and no claims about a real building’s safety.

## cross.8 · Habitat Restoration and Flood Storage

- **Concept** — Restored floodplain storage and habitat connectivity can change together, while routing determines how storage affects downstream peak flow.
- **Interaction and view** — Place an opening through a synthetic floodplain berm. Compare inundation polygons, a habitat connection graph and downstream hydrographs over the same rainfall pulse.
- **Acceptance check** — For equal model inflow, verify water-volume conservation across floodplain storage and outlet flow. Keep ecological utilization distinct from geometric connectivity.

## cross.9 · Wind Loads on an Urban Block

- **Concept** — Wind orientation influences the distribution of pressure and net load around buildings.
- **Interaction and view** — Rotate a wind direction around a synthetic street block and choose one surface pressure tap. Link a 3D surface pressure field to force arrows and a balance plot for the block.
- **Acceptance check** — For a symmetric simplified block and head-on flow, paired transverse forces should cancel. Label preset aerodynamic coefficients as illustrative and avoid real-building load estimates.

## cross.12 · Synchronize Relativistic Navigation Clocks

- **Concept** — Relative motion and gravitational potential can make idealized navigation clocks accumulate different elapsed proper times.
- **Interaction and view** — Synchronize two displayed clocks at a common epoch, then scrub an orbit and toggle the weak-field gravity and velocity corrections. Show how each correction accumulates in a separate signed strip.
- **Acceptance check** — For identical potentials and speeds, differential drift is zero. Separate clock-rate contributions from signal travel time and declare the reference frame and approximations.

## cross.13 · Map Geodesics Across Curved Surfaces

- **Concept** — A geodesic is locally extremal length on a surface and can appear curved in a flat map projection.
- **Interaction and view** — Place two markers on a globe and torus, trace a candidate surface path and compare it against a computed path in linked 3D and flat parameter space.
- **Acceptance check** — Recover the great-circle distance on a sphere away from antipodal degeneracy. For a mesh path report refinement error or dependence on discretization.

## cross.14 · Oxygen Delivery During Exercise

- **Concept** — Oxygen delivery in a simple circulation model is arterial oxygen content times blood flow, while uptake also depends on the arterial–venous difference.
- **Interaction and view** — Scrub a synthetic exercise-workload axis and follow oxygen capacity through a schematic heart, circulation loop and exercising tissue. Compare two matched oxygen-content presets with different modeled flow.
- **Acceptance check** — At fixed arterial content, doubling modeled flow doubles delivery. At equal arterial and venous content, modeled extraction is zero. Use synthetic values and no individualized exercise or health interpretation.

## cross.20 · Fit Scientific Models to Synthetic Observations

- **Concept** — Parameter estimation fits model predictions to measurements, and noisy or sparse observations can favor different parameters without identifying the true mechanism.
- **Interaction and view** — Select a candidate experimental curve, brush one observation window, and compare the residual field and parameter contour with a held-out interval.
- **Acceptance check** — Recover known parameters on noiseless identifiable data. Show any flat direction as non-identifiability, and score model comparison on held-out data with units and residual definitions.
