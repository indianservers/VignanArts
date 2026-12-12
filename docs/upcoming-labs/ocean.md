# Ocean Studio · Upcoming lab briefs

Use section views for depth processes, plan views for alongshore transport and 3D only when the vertical geometry is the evidence. Keep depth, velocity and flux on separate labeled scales. [NOAA currents tutorial](https://cdn.oceanservice.noaa.gov/oceanserviceprod/education/tutorial_currents/lessons/currents_tutorial.pdf) · [TEOS-10](https://www.teos-10.org/) · [USACE coastal process models](https://modcat.erdc.dren.mil/node/35)

## 18.4 · Surface Upwelling

- **Concept** — Alongshore wind can transport the surface layer offshore, drawing deeper water up at a coast.
- **Interaction and view** — Rotate the wind vane over a coastal map and release two depth-tagged dye patches. A linked side section shows the offshore surface flux and the replacement flow.
- **Acceptance check** — In a Northern Hemisphere idealization, reverse alongshore wind and verify that the signed offshore transport reverses.

## 18.5 · Thermohaline Circulation

- **Concept** — Temperature and salinity affect buoyancy and can drive overturning.
- **Interaction and view** — Heat one end of a transparent two-reservoir tank and add salt to the other. Compare density-coded parcels and the vertical exchange arrows as the denser source changes sides.
- **Acceptance check** — In a buoyancy-driven box model, equal reservoir densities give zero overturning. Use synthetic reservoirs and omit winds.

## 18.6 · Wave Shoaling

- **Concept** — A wave group changes speed and height as it enters shallower water.
- **Interaction and view** — March a packet across depth stations on a side-on beach. Stamp speed, wavelength and height on a common chart and compare the energy flux before breaking.
- **Acceptance check** — In the lossless, one-dimensional limit, conserve group-speed times squared height. Keep the period fixed and stop the comparison at the breaking threshold.

## 18.7 · Salinity Stratification

- **Concept** — A vertical salt gradient can oppose vertical mixing through a stable density gradient.
- **Interaction and view** — Pour an upper and lower water layer in an aquarium cross-section. Place a small probe at the interface and release it above or below its neutral density level.
- **Acceptance check** — With fixed temperature, higher salinity increases density. Swapping the two layers flips the sign of the modeled density gradient.

## 18.8 · Ekman Spiral

- **Concept** — Rotation and vertical stress transfer create a depth-dependent turn in current direction.
- **Interaction and view** — Lower a current meter through a 3D hodograph arranged in stacked depth rings. Flip the hemisphere and compare the surface vector with the integrated transport vector.
- **Acceptance check** — In the constant-viscosity model the vector decays with depth, and changing hemisphere mirrors its turning.

## 18.9 · Ocean Sound Channels

- **Concept** — Sound rays can refract back toward a sound-speed minimum and travel in a channel.
- **Interaction and view** — Aim separate rays into a vertical sound-speed section. Drag a hydrophone along the channel axis and compare trapped rays with launches that leave the channel.
- **Acceptance check** — In the prescribed stratification, a horizontal ray launched on the minimum stays on the axis. Show rays only under a geometric-acoustics approximation.

## 18.10 · Wind fetch and wave growth

- **Concept** — Waves grow as wind acts over a longer uninterrupted fetch.
- **Interaction and view** — Drag an upwind shoreline to shorten fetch and place two buoys along the wind line. Show the approaching wave trains with separate spectra at each buoy.
- **Acceptance check** — At fixed wind speed use a bounded fetch-growth relation. Height rises with fetch toward the chosen saturation limit.

## 18.11 · Longshore transport

- **Concept** — Oblique breaking waves can carry sediment along the shore.
- **Interaction and view** — Rotate a wave crest in a shoreline plan and release a neutral color-coded sand tracer. Overlay the signed flux and show which side of a marked pier receives material in a simple transport model.
- **Acceptance check** — With normal incidence the alongshore flux vanishes, and changing the sign of incidence reverses it.

## 18.13 · Seawater equation-of-state concept

- **Concept** — Seawater density depends nonlinearly on temperature, salinity and pressure.
- **Interaction and view** — Move a parcel on a temperature–salinity density map, pin a baseline, then vary pressure in a depth column. Use density contours to show tradeoffs between freshening and cooling.
- **Acceptance check** — Compare the computation with published TEOS-10 reference cases at declared input units. Hold other variables fixed for each comparison.

## 18.15 · Plankton light and nutrient limitation

- **Concept** — Phytoplankton growth can be constrained by light, nutrients or both.
- **Interaction and view** — Place a virtual bottle at one depth in a sunlit, nutrient-depleted water column. Turn on a nutrient addition or supplemental light and compare local growth bars with the limiting-factor bands.
- **Acceptance check** — At zero light or zero available nutrient, the selected simple growth law returns zero. Label the resource-response curves as idealized.

## 18.16 · Wave spectrum and significant height

- **Concept** — Significant wave height can be estimated from the integrated variance of a wave spectrum.
- **Interaction and view** — Brush a frequency band on a spectrum and listen visually to its contribution in a synthesized surface trace. Pin a wind sea and a separate swell peak to show their variance shares.
- **Acceptance check** — Check that significant height is four times the square root of spectral variance. Doubling all component amplitudes doubles the estimated height.

## 18.17 · Rip current cells

- **Concept** — Uneven breaking can drive a narrow seaward jet where return flow converges.
- **Interaction and view** — Move a gap between two sandbars on a coastal plan. Seed float trajectories at preset positions and show the jet with a linked cross-shore flux strip.
- **Acceptance check** — In the synthetic, closed circulation field, verify that seaward jet flux balances the flanking return flows to numerical tolerance.

## 18.18 · Rossby wave propagation

- **Concept** — Planetary variation in rotation supports westward-propagating long Rossby waves.
- **Interaction and view** — Paint one isolated surface-height anomaly, then compare its displacement at two latitudes on a longitude–time panel. Draw a separate phase marker on the basin map.
- **Acceptance check** — In the stated long-wave beta-plane model, a positive beta gives westward phase propagation. At beta zero the modeled drift stops.

## 18.19 · Sound speed profiles

- **Concept** — Sound speed can vary with depth as temperature, pressure and salinity change.
- **Interaction and view** — Lay a movable probe on a temperature and pressure transect. Compare three counterfactual profiles with one input varied at a time and record travel time to a bottom reflector.
- **Acceptance check** — For a uniform profile, verify the vertical two-way travel time equals twice depth divided by sound speed.

## 18.20 · Tidal constituent interference

- **Concept** — Astronomical tidal constituents can reinforce or cancel according to their phases.
- **Interaction and view** — Rotate two constituent phasors independently and mark spring-like and neap-like periods on a running tide strip.
- **Acceptance check** — Equal amplitudes add to twice the single amplitude when in phase and cancel when their phase difference is pi.

## 18.21 · Diel vertical migration

- **Concept** — Some plankton populations trade food access for lower visual predation risk by migrating vertically.
- **Interaction and view** — Set the dusk boundary and drag a population’s daytime refuge deeper. Compare synthetic depth–time backscatter with light thresholds and travel distance.
- **Acceptance check** — The prescribed transition follows the shifted dusk time, and the integrated population count stays constant under redistribution.

## 18.23 · Tidal inlet exchange

- **Concept** — A tide drives oscillatory exchange through an inlet, with phase lag from storage and resistance.
- **Interaction and view** — Add an inlet restriction to a lagoon plan, then scrub one cycle. Compare sea level, basin level and signed volume through the throat using cumulative counters.
- **Acceptance check** — At periodic steady state the cycle-integrated volume flux is zero in the no-river box model.

## 18.24 · Wind-driven Sverdrup transport

- **Concept** — Wind-stress curl drives depth-integrated meridional flow in idealized ocean interiors.
- **Interaction and view** — Draw a wide wind-stress band and inspect how its north–south change sets interior transport arrows. Move a sampling column across the basin map.
- **Acceptance check** — Zero wind-stress curl gives zero Sverdrup transport, with fixed nonzero beta. Keep western boundary closure outside this experiment.

## 18.25 · Density from temperature and salinity

- **Concept** — A small temperature change and a small salinity change may cancel in their density effects.
- **Interaction and view** — Mix two preset parcels by adjusting temperature and salinity increments on crossed rulers, and balance a virtual buoyancy scale.
- **Acceptance check** — Under the declared local linear approximation, choose increments such that alpha times temperature change equals beta times salinity change. The change in density is then zero.

## 18.26 · Amphidromic tidal phase

- **Concept** — Rotating tidal phase can surround a point where tidal amplitude is very small.
- **Interaction and view** — Move a synthetic tide gauge around a cotidal map and pin its clock phase. Walk a loop to see the phase complete a full turn while the amplitude shrinks toward the center.
- **Acceptance check** — The constructed field has zero amplitude at the center, where phase is undefined. The phase winding is one turn on a loop surrounding it.

## 18.27 · Coral bleaching degree heating weeks

- **Concept** — A degree heating week metric accumulates sustained heat stress above a local baseline.
- **Interaction and view** — Slide a 12-week window over a synthetic temperature record and tag days contributing to a shaded heat budget. Toggle a short heat spike and a lower sustained event.
- **Acceptance check** — Under the stated threshold convention, 14 above-threshold days each contributing 2 °C sum to 4 °C-weeks. Distinguish the index from a bleaching prediction.

## 18.29 · Estuary salt wedge

- **Concept** — Dense seawater can intrude beneath river water in a stratified estuary.
- **Interaction and view** — Increase river discharge and deploy a conductivity probe down the estuary. An animated section separates surface outflow from the near-bed wedge and displays its synthetic toe position.
- **Acceptance check** — Under the chosen hydraulic scaling, increasing freshwater discharge at fixed tide shortens intrusion. Saltier water stays beneath fresher water in the model.

## 18.30 · Western boundary current intensification

- **Concept** — A narrow western boundary current can balance the broad interior circulation of a rotating basin.
- **Interaction and view** — Change lateral drag and move a transect across an idealized gyre. Compare the velocity distribution on both sides and the areas under signed transport curves.
- **Acceptance check** — In the closed steady basin, integrate the cross-basin meridional transport to zero and show western concentration for positive beta.

## 18.32 · Shallow-water tidal asymmetry

- **Concept** — Overtides can make flood and ebb unequal even where their cycle-integrated volume balances.
- **Interaction and view** — Slide a second harmonic in phase relative to the principal tide. Time the rising and falling sides on paired level and velocity strips.
- **Acceptance check** — Remove the overtide and recover equal half-cycle durations and matching positive and negative peak magnitudes for the symmetric preset.

## 18.33 · Marine snow particle settling

- **Concept** — Particle size and excess density affect settling through seawater.
- **Interaction and view** — Release two virtual marine-snow aggregates into a layered water column. Read settling tracks against a fixed-depth collector and show where the low-Reynolds approximation holds.
- **Acceptance check** — In the declared Stokes-regime preset, doubling radius quadruples terminal speed for fixed excess density and viscosity.

## 18.34 · Wave diffraction behind a breakwater

- **Concept** — Waves spread into a breakwater’s geometric shadow through diffraction.
- **Interaction and view** — Slide a wave probe behind a single breakwater tip and vary wavelength. Show curved phase fronts with amplitude contours and a shaded no-diffraction geometric shadow for comparison.
- **Acceptance check** — For the same distance behind the tip, shorter wavelengths produce a narrower angular transition in the chosen linear diffraction model.

## 18.35 · River plume spreading

- **Concept** — Buoyant river outflow can form a shallow lens that spreads and mixes with the sea.
- **Interaction and view** — Open a river source gate in plan and place a salinity transect across the plume. A synchronized vertical section shows the shallow lens and mixed transition.
- **Acceptance check** — Turn off initial tracer and the source to recover zero plume. With the source active verify the conservative tracer budget in the simulated domain.

## 18.36 · Mesoscale eddy tracking

- **Concept** — Altimetric height anomalies and closed contours can mark mesoscale eddies.
- **Interaction and view** — Link eddy centers between consecutive synthetic height maps, then compare your path with a computed nearest-neighbor or overlap association. Let two eddies pass close enough to challenge the linkage.
- **Acceptance check** — Recover the known path for an isolated synthetic translating eddy. Flag ambiguous associations when two candidate features overlap.

## 18.37 · Argo profile interpolation

- **Concept** — Interpolation between observations can smooth an unresolved ocean temperature feature.
- **Interaction and view** — Place float casts above and below a narrow thermocline, compare piecewise linear estimates with a hidden truth, and add one profile sample where it most reduces error.
- **Acceptance check** — All reconstructed profiles pass through sampled values. Sampling the deliberately omitted breakpoints recovers the piecewise-linear reference.

## 18.38 · Storm surge setup

- **Concept** — Onshore wind stress and atmospheric pressure can raise nearshore still water.
- **Interaction and view** — Slide separate wind and pressure belts over a shallow shelf section. Pin the baseline tide and show pressure contribution, wind contribution and their summed surge at a gauge.
- **Acceptance check** — Under the idealized inverse-barometer rule, a pressure fall increases the pressure-only level. Zero wind and anomaly returns the baseline.

## 18.39 · Sea grass exposure to currents

- **Concept** — A seagrass canopy changes exposure to flow and can shelter its interior.
- **Interaction and view** — Move a current meter from open water into a 3D canopy patch and compare above-canopy and near-bed profiles at its leading edge and interior.
- **Acceptance check** — In the simple drag model, zero canopy density recovers the no-canopy flow, and positive drag does not increase within-canopy speed.

## 18.40 · Breaking wave depth ratio

- **Concept** — Depth-limited breaking occurs when height reaches a prescribed fraction of local depth.
- **Interaction and view** — Raise incoming wave height and drag a breaker-index cursor across a beach profile. Mark the first crossing of the height-to-depth boundary along the wave path.
- **Acceptance check** — For constant height before the crossing, break depth equals height divided by the index. Label the index empirical and keep post-break evolution outside the test.

## 18.41 · Coastal Kelvin waves

- **Concept** — Rotation can trap a long gravity wave against a coast.
- **Interaction and view** — Launch a pulse in a straight coastal map and sample it across a cross-shore transect. Flip hemisphere to reverse alongshore propagation for the same coast geometry.
- **Acceptance check** — The ideal model’s amplitude falls by a factor of e at one deformation radius offshore and the propagation speed follows the selected shallow-water wave speed.

## 18.42 · Equatorial divergence

- **Concept** — Ekman transport on opposite sides of the equator can drive divergence and upwelling.
- **Interaction and view** — Reverse zonal wind across a two-hemisphere map. Compare transport arrows in off-equatorial bands with a linked equatorial overturning section.
- **Acceptance check** — Symmetric opposite-signed cross-equatorial-band transports give net divergence or convergence according to wind sign. Exclude the singular f=0 calculation itself.

## 18.43 · Ocean mixed-layer heating

- **Concept** — A shallower mixed layer warms more under the same net heat flux.
- **Interaction and view** — Set two mixed-layer depths and apply an equal-duration heat pulse. Compare equal energy bars with different temperature changes on side-by-side columns.
- **Acceptance check** — With fixed density and heat capacity and no entrainment, doubling depth halves warming.

## 18.44 · Steric sea-level rise

- **Concept** — A change in seawater density changes column height at fixed mass.
- **Interaction and view** — Warm a marked layer in a closed vertical column and compare its height with an unheated copy. Scrub additive changes by layer and display a column budget.
- **Acceptance check** — Zero thermal expansion gives zero steric change. In the small-change constant-coefficient case, doubling uniform warming doubles expansion.

## 18.45 · Hypoxia seasonal cycle

- **Concept** — Oxygen demand and limited mixing can produce seasonal bottom-water hypoxia.
- **Interaction and view** — Scrub seasonal stratification in paired surface and bottom reservoirs. Introduce a synthetic nutrient pulse and compare the oxygen budget and time below a chosen educational threshold.
- **Acceptance check** — Removing demand and holding exchange at zero preserves bottom oxygen. Label concentrations and time-below-threshold as model outputs.

## 18.46 · Stokes drift

- **Concept** — Wave orbital velocities can yield a net Lagrangian displacement.
- **Interaction and view** — Release a water particle and follow one cycle as the wave advances. Overlay the oscillatory path and residual displacement at several depths.
- **Acceptance check** — In the small-amplitude deep-water limit, drift scales with amplitude squared and decays exponentially with depth.

## 18.47 · Shelf break fronts

- **Concept** — Different water masses can meet in a front associated with a shelf break.
- **Interaction and view** — Tow a section probe across a shelf and align temperature and salinity contour ribbons with the bathymetric slope. Switch between sharp and diffuse synthetic edges.
- **Acceptance check** — Widening the prescribed transition decreases its peak gradient while preserving the two endpoint properties.

## 18.48 · Mixed-layer deepening

- **Concept** — Mixing can entrain deeper water into a surface layer and change its properties.
- **Interaction and view** — Apply a mixing pulse and watch a depth boundary engulf successive cooling layers. Compare the new mixed temperature with a heat-content bar.
- **Acceptance check** — For instantaneous homogeneous entrainment with no surface heat flux, conserve area-weighted column heat content.

## 18.49 · Oxygen minimum zones

- **Concept** — Subsurface oxygen can have a minimum where consumption exceeds ventilation supply.
- **Interaction and view** — Place oxygen probes across a depth section with prescribed oxygenated boundaries, vary respiration and learn where the minimum forms.
- **Acceptance check** — With zero consumption and equal fixed boundary concentrations, verify the steady diffusion model gives a uniform profile.

## 18.50 · Tide gauge datum changes

- **Concept** — A datum offset can create an artificial step in a tide record.
- **Interaction and view** — Shift a station’s benchmark after a chosen date, then align overlapping benchmark intervals to recover a continuous curve.
- **Acceptance check** — Correcting by the imposed offset removes the step exactly and preserves the synthetic harmonic amplitudes.

## 18.51 · Upwelling and productivity

- **Concept** — Upwelling can bring nutrients to a lit layer, but biomass response can lag.
- **Interaction and view** — Apply a wind pulse and mark separately the nutrient arrival and bloom peak on paired traces. Link them to a coastal section showing transport and surface residence time.
- **Acceptance check** — In the stated nutrient-limited growth model, turn off all nutrient supply and initial nutrient to eliminate net nutrient-driven growth.

## 18.52 · Rogue-wave interference

- **Concept** — Constructive phase alignment can make a transient wave much higher than neighboring waves.
- **Interaction and view** — Move individual component phase knobs while watching a focal buoy and the full packet. Pin the all-aligned case and compare it with randomized phases of unchanged energy.
- **Acceptance check** — With positive amplitudes and aligned crests, focal displacement equals the amplitude sum. Mark linear superposition and synthetic conditions.

## 18.53 · Barrier island inlet migration

- **Concept** — A barrier inlet can migrate when erosion and deposition on opposite banks are unequal.
- **Interaction and view** — Move the dominant wave incidence and let a stylized inlet evolve through successive shoreline outlines. Inspect flux counters on its two banks.
- **Acceptance check** — Equal modeled bank changes leave the inlet centroid fixed. State that the rules illustrate tendencies, without forecasting a real shoreline.

## 18.54 · Langmuir circulation

- **Concept** — Wind and wave drift can promote streaks formed by counter-rotating Langmuir cells.
- **Interaction and view** — Rotate a cross-section across wind-aligned streaks and drop floating beads between the roll pairs of a 3D schematic velocity field.
- **Acceptance check** — Surface beads converge on the modeled downwelling lines. Turn off circulation and verify that the cross-streak concentration stops changing.

## 18.55 · Light attenuation with depth

- **Concept** — Light falls with depth as water absorbs and scatters it.
- **Interaction and view** — Lower two virtual light meters through clear and turbid columns, and pin the depth where transmission reaches a chosen fraction.
- **Acceptance check** — With a constant coefficient, the same extra depth multiplies intensity by the same factor everywhere. Zero attenuation preserves surface intensity.

## 18.56 · Wave setup versus surge

- **Concept** — Wave setup is a nearshore mean-level contribution from breaking waves, while surge changes the larger-scale still water level.
- **Interaction and view** — Toggle offshore surge and incident waves independently in a paired shelf-and-beach section. Break up the shoreline gauge reading into separate components.
- **Acceptance check** — With no waves the setup term is zero. With no wind or pressure forcing the surge term is zero in the teaching model.

## 18.57 · Plastic tracer pathways

- **Concept** — The pathways of floating tracers depend on surface currents and other prescribed drift components.
- **Interaction and view** — Release equal synthetic cohorts from an inlet and a shelf edge, toggle windage, and compare source-coded trajectories and arrival regions on a map.
- **Acceptance check** — With the same initial positions and drift all paired tracks coincide. Conserve particle count among active, stranded and exited categories.

## 18.58 · Standing harbor seiche

- **Concept** — A basin supports standing oscillations with node and antinode structure.
- **Interaction and view** — Strike a closed harbor at one end, then move a gauge along the basin and compare amplitude and phase between ends.
- **Acceptance check** — For a closed rectangular basin, the fundamental has opposite elevation phase at the ends and a central elevation node in the idealized mode.

## 18.59 · Surf-zone undertow

- **Concept** — A subsurface return flow can compensate for shoreward wave-induced transport in the surf zone.
- **Interaction and view** — Drag a section probe through the depth and compare the near-surface onshore and deeper offshore contributions. Highlight the signed area under the velocity diagram.
- **Acceptance check** — In the steady closed teaching section, integrate the signed profile to recover zero net transport.

## 18.60 · Bottom Ekman transport

- **Concept** — Bottom stress and rotation produce a near-bed transport veering relative to the interior current.
- **Interaction and view** — Lower a profiler to a raised bed and compare the interior reference with the bottom boundary-layer hodograph. Flip hemisphere as a paired comparison.
- **Acceptance check** — Changing hemisphere mirrors the cross-current component in the constant-viscosity, flat-bed idealization; profiles approach the interior far from the bed.

## cross.18 · Compare Coastal Wave Mitigation Layouts

- **Concept** — A coastal layout can change transmitted wave energy and alongshore exposure in different ways.
- **Interaction and view** — Place one breakwater or porous barrier in a synthetic shoreline basin, then compare a bank of gauges, a diffraction view and total exposed shoreline length against no structure.
- **Acceptance check** — In the no-barrier preset both runs match. Check the declared transmission limits and avoid translating synthetic outputs into site design guidance.
