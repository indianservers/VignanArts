# Scientific models and validation

The catalogue records the model description, equation, parameter declarations, dependencies and applicable exports for each working experiment. Upcoming entries are planning records. Several older laboratories expose specialized controls through their own workspaces.

| Phase 9 experiment | Scientific basis | Limits |
| --- | --- | --- |
| Measure Oscillator Drift | Harmonic oscillator, computed energy and wrapped phase error | Finite 120-step comparison. Forward Euler grows energy for this oscillator. An integration step can obscure phase by aliasing. |
| Compare Auditorium Sound Fields | Rectangular rigid-wall modes and Sabine reverberation estimate | Limited mode indices and uniform absorption. Sabine assumes diffuse sound. |
| Polarization as a Quantum Measurement | Malus's law and binomial mean and dispersion | Student-facing photon counts are expectations, with independent identical preparations. |
| Daylight and Indoor Heat Tradeoffs | Geometric overhang and direct solar heat gain | Fixed direct irradiance and solar azimuth normal to the façade. Sky diffuse light and heat transport are excluded. |

The Workbench calls the same domain models used by the original routes. Its scene layers have independent mathematics and shared display time and zoom. Changing a control interpolates an allowed scalar over the timeline. Adding bodies in the gravity sandbox invokes its softened Newtonian solver. Layer composition applies graphical operations to computed curves and points.

Earlier numerical regression tests cover oscillator and projectile motion, refraction and polarization, relativistic invariants, molecular structure and equation balancing, Mendelian and ecological examples, quantum gates and normalized states, mechanical kinematics, robotic IK, orbital periods and dispersion, audio relations, training loss, attention and Q-learning.

Interface measurements describe the implemented model. The assumptions are educational and virtual experiments do not furnish engineering certification, diagnosis or forecasts.
