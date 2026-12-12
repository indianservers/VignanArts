# Architecture Studio · Upcoming lab briefs

Show the plan, section or force diagram next to the geometry it measures. Use one stable camera for before/after cases. Distinguish exaggeration, synthetic assumptions and solver residuals on-screen. [MIT basic structural theory](https://dspace.mit.edu/entities/publication/7cc750a0-0aa5-4b41-878b-438135ec86c7) · [MIT building technology](https://architecture.mit.edu/building-technology)

## 19.4 · Truss Force Diagram

- **Concept** — Pin-jointed trusses resolve joint loads into member tension and compression.
- **Interaction and view** — Move a point load from joint to joint in a bridge elevation. Pull out a free-body diagram for one joint and display signed force bars on its members.
- **Acceptance check** — For the symmetric load preset, left and right vertical reactions match and joint residuals approach zero.

## 19.5 · Shell Buckling

- **Concept** — A thin shell can lose stability under compression, with strong sensitivity to imperfections.
- **Interaction and view** — Dent an ideal cylindrical shell with a single mode-shape brush and compare two imperfection levels. Rotate the undeformed shell and overlay the first elastic mode and simplified load–deflection curve.
- **Acceptance check** — For the perfect symmetric preset, repeating a symmetric disturbance gives the same modeled response. Label the reduced stability model and avoid capacity claims.

## 19.6 · Daylight Analysis

- **Concept** — Direct sun and sky illumination create different patterns inside a room.
- **Interaction and view** — Aim a sun clock and move a desk probe in a 3D cutaway. Link its visible illuminated patch to a plan showing direct and diffuse contributions separately.
- **Acceptance check** — With an opaque window cover, the direct contribution disappears. Under an unoccluded beam, projected illuminance follows Lambert’s cosine factor.

## 19.7 · Acoustic Diffusion

- **Concept** — Shallow relief can redirect reflected sound over a range of directions.
- **Interaction and view** — Swap a flat reflecting strip for a stepped diffuser and steer an incident pulse. Show outgoing angle bins with the phase delays from individual wells.
- **Acceptance check** — Equal well depths in the declared normal-incidence symmetric model yield a symmetric specular main response. Keep absorption and diffusion separate.

## 19.8 · Tensile Canopy

- **Concept** — A tension-only canopy finds a membrane equilibrium under support and prestress constraints.
- **Interaction and view** — Raise one support of a four-corner fabric and pull on two edge cables. Rotate the surface with tension directions and a low-residual equilibrium meter.
- **Acceptance check** — With symmetric support and prestress, recover a symmetric mesh. Mark tension-only violations and report solver residuals on release.

## 19.10 · Folded plate canopy

- **Concept** — Folding a thin plate changes its section geometry and directional bending stiffness.
- **Interaction and view** — Fold a flat strip along prepared creases and drag a transverse load across it. Compare a 3D profile and same-span beam-section proxy with a flat baseline.
- **Acceptance check** — At zero fold angle, both presets recover the same second moment. Make fold-joint continuity and the beam approximation explicit.

## 19.12 · Solar exposure over seasons

- **Concept** — Solar altitude and azimuth change with season and latitude.
- **Interaction and view** — Move a roof collector around a date spiral, then select a specific hour. Compare solstice footprints on an axonometric building and a sun-path plot.
- **Acceptance check** — At zero latitude with zero declination, sun altitude is 90 degrees at local solar noon in the ideal geometry.

## 19.15 · Contour-based grading

- **Concept** — Contour-constrained grading balances slope and drainage direction.
- **Interaction and view** — Draw a proposed ridge between contour bands and roll markers downhill from three starts. Show contour bends and highlight a drain trap when a marker cannot exit.
- **Acceptance check** — In a strictly planar downhill preset, all tracers move to the expected low boundary and no interior sink is marked.

## 19.16 · Reciprocal frame geometry

- **Concept** — Reciprocal diagrams represent equilibrated forces with matching polygon directions and lengths.
- **Interaction and view** — Move an apex in a form diagram and drag the applied force on its reciprocal diagram. Highlight corresponding members and show the closing polygon for the selected joint.
- **Acceptance check** — With closed force polygons, verify vector force residuals at each interior joint are near zero.

## 19.17 · Influence line for a moving load

- **Concept** — An influence line gives a response at one location as a load moves along the structure.
- **Interaction and view** — Roll a point load over marked stations and stamp its selected support reaction or section moment on graph paper.
- **Acceptance check** — For a unit load directly on the left pin of a simply supported beam, its vertical reaction is one and the right reaction zero.

## 19.18 · Daylight factor in a simplified room

- **Concept** — Daylight factor compares indoor illuminance with simultaneous unobstructed outdoor illuminance under a specified overcast sky.
- **Interaction and view** — Slide a desk deeper into a room and open a view of the window’s apparent solid angle, sky contribution and interreflection proxy.
- **Acceptance check** — At an opaque aperture and without internal electric sources, the modeled daylight factor is zero. State the prescribed sky and surface reflectance assumptions.

## 19.19 · Thermal bridge at a slab edge

- **Concept** — A conductive slab edge creates a localized path for heat flow around insulation.
- **Interaction and view** — Slide an insulation wrap around the exposed edge and track a probe along interior isotherms. Compare edge and center heat flow in a matched cross-section.
- **Acceptance check** — If both sides have the same prescribed temperature, the finite-difference solution gives zero heat flux.

## 19.20 · View corridor isovist

- **Concept** — An isovist is the region visible from a point in a plan with occluding boundaries.
- **Interaction and view** — Walk a point around a wall corner. Reveal its swept ray fan and record area and blind sectors, with a separate path trace of past viewpoints.
- **Acceptance check** — In an empty rectangle for an interior observer and full 360-degree sweep, the isovist equals the room polygon and area.

## 19.21 · Cut and fill earthworks

- **Concept** — Cut and fill compare existing terrain and a proposed grade surface.
- **Interaction and view** — Tilt a proposed platform or shift its elevation over a synthetic digital terrain. Show red/blue signed depth in plan, extruded volumes in 3D and a cut–fill ledger.
- **Acceptance check** — Identical surfaces give zero cut and fill. Between two equal-area parallel planes, volume equals area times elevation difference.

## 19.22 · Geodesic dome subdivision

- **Concept** — Spherical subdivision refines polygonal dome geometry and produces different strut classes.
- **Interaction and view** — Subdivide a triangle on the base polyhedron and project new vertices to a sphere. Rotate the dome and inspect a selected strut family and deviation from the sphere.
- **Acceptance check** — At frequency one, recover the base triangular faces. Surface nodes after projection have the specified radius.

## 19.23 · Continuous beam support settlement

- **Concept** — Settling one support can redistribute forces in a continuous beam even before loads change.
- **Interaction and view** — Lower the center support and compare deflected shapes, moments and reactions with the no-settlement preset. Show a magnified support displacement glyph.
- **Acceptance check** — Zero prescribed settlement recovers the baseline, and vertical reactions sum to the external vertical load for each case.

## 19.25 · Condensation dew point in a wall

- **Concept** — Condensation risk is indicated where modeled vapor pressure exceeds saturation pressure at the local temperature.
- **Interaction and view** — Move insulation and a vapor-control layer between two wall sections, then drag a moisture probe through the depth. Highlight crossings of vapor and saturation curves.
- **Acceptance check** — In the stated steady diffusion model, if vapor pressure stays below saturation throughout there is no flagged layer. Omit air leakage and storage in this exercise.

## 19.26 · Path network accessibility

- **Concept** — Accessible route quality depends on network topology and restrictions along edges.
- **Interaction and view** — Close a stair path and install a ramp on a simplified campus map, then compare two origin-to-destination traces and total climb and distance.
- **Acceptance check** — For a network where all admissible edges are removed from the origin, the target is unreachable. Use declared educational slope thresholds.

## 19.27 · Roof drainage catchments

- **Concept** — Roof ridges, valleys and outlets direct flow to separate catchments.
- **Interaction and view** — Tilt one roof panel and move two outlets in a roof axonometric. Trace colored paths from rainfall dots and roll their areas into outlet bins.
- **Acceptance check** — The sum of modeled outlet catchments plus any trapped area equals the projected roof area.

## 19.28 · Gridshell relaxed geometry

- **Concept** — A relaxed grid changes shape as forces and restraints seek equilibrium.
- **Interaction and view** — Pin two boundary nodes of a 3D grid and push one interior node. Compare the starting net with its relaxed geometry and show residual force vectors.
- **Acceptance check** — Disconnect the applied load in a flat symmetric case and verify that the unconstrained central node remains at its symmetry position.

## 19.29 · Portal frame sway

- **Concept** — A portal frame’s lateral drift depends on joint restraint and member stiffness.
- **Interaction and view** — Push the eave sideways and switch between rigid and released joints. Show deformed geometry and end moments simultaneously.
- **Acceptance check** — For fixed geometry in the linear-elastic stable preset, doubling lateral load doubles drift. Clearly flag mechanisms when restraints are released.

## 19.31 · Concrete curing temperature profile

- **Concept** — Hydration heat and surface cooling can create strong temperature differences in curing concrete.
- **Interaction and view** — Embed virtual thermocouples at the cover, quarter-depth and core. Adjust insulation and compare the three recorded temperature curves against a curing section.
- **Acceptance check** — With zero heat source and equal initial and boundary temperatures, the heat model holds a uniform temperature.

## 19.32 · Space syntax connectivity

- **Concept** — Space syntax measures how many graph steps separate rooms or axial lines.
- **Interaction and view** — Punch an opening in a plan and pick a starting space. Color the resulting step-depth layers and place a before/after histogram beside the plan.
- **Acceptance check** — Adding a connection cannot increase the shortest topological distance between any previously connected pair.

## 19.33 · Facade shadow mask

- **Concept** — Obstructions block a set of azimuth–altitude directions at a facade point.
- **Interaction and view** — Grow a neighboring obstruction and drag a viewing probe on the facade. Link a 3D skyline to its angular shadow mask and a selected solar trajectory.
- **Acceptance check** — An obstruction below the horizon at the chosen point blocks no above-horizon directions. Compare projected skyline intersections at fixed eye height.

## 19.34 · Origami crease pattern

- **Concept** — Crease type and fold angle determine how an origami sheet can move without stretching its faces.
- **Interaction and view** — Assign mountain and valley folds on a selected crease pattern, then animate a one-degree-of-freedom pattern in 3D and crease view.
- **Acceptance check** — Check that tracked rigid-face edge lengths are invariant. Restrict motion to the declared pattern and flag unsupported crease assignments.

## 19.35 · Seismic base isolation

- **Concept** — Isolation lengthens structural period and changes the tradeoff between floor acceleration and base displacement.
- **Interaction and view** — Apply the same idealized ground acceleration to paired buildings, one with adjustable isolation. Show synchronized floor traces and an exaggerated base movement.
- **Acceptance check** — In the rigid base limit with otherwise matched spring and mass, both simulations converge. Report synthetic comparison, not structural advice.

## 19.36 · Stack ventilation

- **Concept** — Buoyancy can drive flow between openings at different heights.
- **Interaction and view** — Open a low inlet and a high outlet in a section, then move one opening while following pressure markings and an inlet/outlet flow balance.
- **Acceptance check** — With zero indoor–outdoor temperature difference and no wind, the buoyancy-only model gives zero flow.

## 19.37 · Timber beam orientation and stiffness

- **Concept** — A rectangular timber section’s bending stiffness changes greatly with orientation.
- **Interaction and view** — Rotate a rectangular section and load two otherwise identical simply supported beams. Link fiber stress shading to exaggerated deflection and section inertia.
- **Acceptance check** — A square isotropic section gives the same inertia after a 90-degree rotation. For rectangles compare measured response with bh³/12.

## 19.38 · Circulation area allocation

- **Concept** — Circulation and program allocations compete for finite floor area.
- **Interaction and view** — Drag a corridor boundary across a block plan and route a walker between room doors. Show net program, circulation and unallocated area together.
- **Acceptance check** — Areas must sum to the gross plan area. Routes may only cross openings, and a blocked corridor must change or remove affected paths.

## 19.39 · Building orientation on a slope

- **Concept** — Rotating a building on a slope changes its footprint’s elevation range and site relationship.
- **Interaction and view** — Rotate a fixed building footprint between terrain contours, then lock orientation and compare corner cut depths and entry levels in 3D.
- **Acceptance check** — On flat terrain, rotating the footprint leaves elevation differences and total leveling wedge volume unchanged.

## 19.40 · Voronoi facade panelization

- **Concept** — Voronoi panels partition a facade by nearest seed.
- **Interaction and view** — Drag a high-interest cluster of seeds across a facade diagram and click two cells to compare edge counts, area and distance to each seed.
- **Acceptance check** — Every boundary sample on an interior bisector is equidistant from its two seeds. The clipped cells span the full facade without gaps.

## 19.41 · Suspension cable sag

- **Concept** — Distributed weight produces sag in a flexible suspension cable.
- **Interaction and view** — Raise an anchor and move a sag probe, comparing equal-height and unequal-height presets with cable tension arrows.
- **Acceptance check** — For a level-span symmetric uniform-load approximation, the low point is at midspan and matching support reactions are equal.

## 19.42 · Cross ventilation openings

- **Concept** — Wind pressure can drive air between two facade openings.
- **Interaction and view** — Rotate a wind vane toward a pair of openings and resize one. Show their pressure difference, flow direction and the effective area of the series openings.
- **Acceptance check** — Equal facade pressures give zero wind-driven exchange. Closing either opening in the paired-only model gives zero through-flow.

## 19.43 · Panel expansion joints

- **Concept** — Thermal expansion can consume the available width of a cladding joint.
- **Interaction and view** — Heat two adjacent panels and scrub along a joint section. Track panel-edge approach, remaining gap and movement at the fixed anchors.
- **Acceptance check** — At zero temperature change modeled joint width remains at its initial value. Free thermal expansion scales linearly with length in the given range.

## 19.44 · Core-to-perimeter distance

- **Concept** — The location and shape of a building core affect route distances to the perimeter.
- **Interaction and view** — Drag a rectangular core within a plan and select perimeter desks for linked straight-line and constrained walking-distance paths.
- **Acceptance check** — A centered core in a symmetric route preset has mirrored distances. Compare results under identical obstructions.

## 19.45 · Perspective section projection

- **Concept** — Perspective projection foreshortens geometry with depth while a section establishes an explicit cut plane.
- **Interaction and view** — Move a camera and then slide a separate section blade through an atrium. Show clipped surfaces in 3D and the exact resulting section edges in 2D.
- **Acceptance check** — With an orthographic camera along the section normal, equal independent dimensions at different depths have equal projected lengths.

## 19.46 · Ruled surface cladding

- **Concept** — A ruled surface contains straight generators even when the surface itself twists.
- **Interaction and view** — Drag one guide curve and isolate a selected generator across a 3D facade. Turn generators into strip cutting diagrams and show their lengths.
- **Acceptance check** — For each sampled generator, its midpoint is the arithmetic mean of its endpoints in 3D.

## 19.47 · Prestressed member stress distribution

- **Concept** — Prestressing force and eccentricity combine axial compression with bending.
- **Interaction and view** — Slide a tendon path vertically in a beam section and inspect top and bottom stress through an overlay on a stress diagram.
- **Acceptance check** — For zero tendon eccentricity and no external bending, axial stress is uniform across the section. Identify sign conventions for compression.

## 19.48 · Thermal mass temperature swing

- **Concept** — Thermal mass delays and attenuates indoor temperature response to a periodic forcing.
- **Interaction and view** — Apply the same outdoor temperature cycle to two wall or room models. Drag an indoor sensor along synchronized curves and compare amplitude and phase lag.
- **Acceptance check** — In a fixed-resistance lumped model, increasing heat capacity increases lag and reduces response amplitude for a nonzero forcing frequency.

## 19.49 · Rain screen pressure equalization

- **Concept** — Vented rainscreen cavities can partly track exterior pressure and reduce pressure across cladding.
- **Interaction and view** — Apply a gust to a facade section, adjust cavity vent area and compare exterior, cavity and interior pressure traces as the cavity responds.
- **Acceptance check** — With exterior and cavity pressure equal, modeled pressure difference across the outer cladding is zero. Explicitly separate air and water behavior.

## 19.50 · Room adjacency graph

- **Concept** — Adjacency requirements can be tested separately from geometric proximity.
- **Interaction and view** — Assign preferred room pairs to a graph, then drag blocks until doors and shared walls create the desired contacts. Compare satisfied and unmet adjacency edges.
- **Acceptance check** — Geometric adjacency alone does not mark a door-constrained connection. Check the graph against a known floor-plan fixture.

## 19.51 · Modular cladding quantity takeoff

- **Concept** — Cladding quantities depend on module pitch, opening layout and which offcuts can be reused.
- **Interaction and view** — Slide a module grid over facade openings and sort cells into whole panels, cuts and remainders. Mark overlapping reusable offcuts and compare purchasing counts.
- **Acceptance check** — Without openings or edge cuts on an integer grid, panel count equals rows times columns and modeled waste is zero.

## 19.52 · Twisted tower massing

- **Concept** — A floor-by-floor rotation forms a twisted tower while changing edge alignments and cladding geometry.
- **Interaction and view** — Rotate one floor against the next and inspect riser displacement and facade ribbon lengths. Scrub a selected story in 3D and linked plan overlays.
- **Acceptance check** — At zero story rotation, corner projections align vertically and interchangeable floor plans retain the same plate area.

## 19.53 · Cantilever vibration

- **Concept** — A cantilever’s natural frequency depends on stiffness, effective mass and span.
- **Interaction and view** — Attach a model tip mass, release the beam and compare the vibration cadence with a no-tip-mass baseline. Mark the fundamental mode along the beam.
- **Acceptance check** — Under the declared linear first-mode approximation, increasing tip mass decreases the first frequency.

## 19.54 · Urban heat island section

- **Concept** — Urban surfaces can store and release heat differently from vegetated surroundings.
- **Interaction and view** — Toggle dark pavement, shade and a vegetated strip in a street section. Compare surface energy-budget bars and delayed night cooling sensor traces.
- **Acceptance check** — With identical materials and identical forcing and exchange, the synthetic urban and comparison surfaces have identical temperatures.

## 19.55 · Sound transmission mass law

- **Concept** — An ideal panel’s airborne transmission loss rises with surface mass and frequency in the mass-law region.
- **Interaction and view** — Swap two material thicknesses at a fixed doorway panel and sweep test frequency to compare ideal incident and transmitted energy bars.
- **Acceptance check** — In the stated high-frequency, limp-panel mass-law region, doubling mass per area increases transmission loss by approximately 6 dB. Exclude resonances and flanking.

## 19.56 · Courtyard aspect ratio

- **Concept** — The ratio of courtyard height to width changes sky exposure and the daily moving shadow.
- **Interaction and view** — Raise the walls and move a point at courtyard center. Show a sky-view slice beside a 3D sun shadow and time of first direct light.
- **Acceptance check** — At zero wall height in the clear planar limit, there is no wall shadow and the geometric center sky exposure is unobstructed.

## 19.57 · Site stormwater runoff

- **Concept** — Impervious area and storage alter the runoff hydrograph.
- **Interaction and view** — Paint pervious and impervious parcels under one storm, and compare discharge from pipes and a detention basin. Use rain, stored water and outlet flow counters.
- **Acceptance check** — Close the mass balance as rainfall equals infiltration, outlet volume and storage change. Apply to the synthetic site only.

## 19.58 · Double curvature and panel distortion

- **Concept** — Double curvature can prevent a rigid flat panel from matching four prescribed corners.
- **Interaction and view** — Drag one corner on a facade patch and fit a planar panel to three anchors. See the fourth-corner mismatch in a 3D gap view.
- **Acceptance check** — Coplanar anchors have zero fourth-corner mismatch. A deliberately warped preset produces a nonzero signed deviation.

## 19.59 · Masonry arch thrust line

- **Concept** — A masonry arch carries compression when an admissible thrust line lies within its ring.
- **Interaction and view** — Move an asymmetric surcharge and shift a trial horizontal reaction. Draw the thrust path inside the arch section and flag any crossing of the masonry boundary.
- **Acceptance check** — For the symmetric load preset, mirror the trial thrust path. State pinned/no-tension teaching assumptions, without claiming structural certification.

## 19.60 · Green roof rainwater retention

- **Concept** — A storage layer on a green roof can retain part of a storm and delay runoff.
- **Interaction and view** — Switch initial soil moisture after a dry period or a previous storm. Apply the same rain to paired roof sections and compare overflow, storage and discharge traces.
- **Acceptance check** — An initially saturated zero-drainage store has no available retention capacity. Check that cumulative input closes against output plus storage increase.
