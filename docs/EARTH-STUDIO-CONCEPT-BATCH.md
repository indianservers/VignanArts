# Cosmic and Earth Studio concept batch

This batch follows the 50 entries that were Upcoming at the start of the work, in catalogue order. It begins with two Cosmic Studio entries and continues from **Seismic Wave Travel Times** through **Groundwater recharge balance** in Earth Studio. The experiment catalogue records the model, its assumptions and the learner interaction for each entry. [Experiment catalogue](EXPERIMENT-CATALOGUE.md)

Each demo pairs a learner action with a measurement that changes for a scientific reason. The parameter panel supports keyboard input and reset. The canvases present spatial relations, instruments or observations with the computed quantity visible beside them. Sampled or computed data can be exported for comparison.

## Observing from Earth and observing Earth

| Concept | Learner action and visible evidence |
| --- | --- |
| Barycentric velocity correction | Turn Earth around its orbit and move the target in ecliptic coordinates. Compare the projected velocity arrow and the observed curve against the constant corrected velocity. |
| Impact probability cone | Vary nominal miss distance and the encounter spread separately. Rotate the probability fan in 3D and compare its encounter-plane overlap with Earth's disk. |
| Seismic Wave Travel Times | Move the station or deepen the source, then scrub rupture time. Compare the expanding P and S fronts and the arrival gap on the seismogram. |
| Volcanic Viscosity | Change viscosity in a gravity-driven lava-flow approximation and inspect the resulting profile or front position and velocity. |
| River Erosion | Change water depth, slope or grain size and compare bed shear with the threshold for mobilizing the grains. |
| Isostasy | Add or remove a load and compare the height above the reference level with the material displaced below it. |
| Mineral Hardness | Pick a reference and a specimen. Read the scratch results in each direction and bracket the unknown on the Mohs scale. |
| Rock Cycle | Choose which geological conditions to apply and follow permitted transformations on the rock-cycle diagram. |
| Glacial Valleys | Advance glaciation and compare the eroded cross-section against the original valley. |
| River meander migration | Change channel migration conditions and follow an outer bank moving away from a reference channel while deposition builds on the inside. |
| Bowen reaction series | Cool a schematic melt and identify the minerals predicted by the two crystallization branches. |
| Fault slip and elastic rebound | Accumulate elastic displacement, trigger slip and see the offset left behind as stored strain falls. |
| Geologic cross section construction | Change fold amplitude or bedding tilt and probe a position along the exposed section. |
| Shadow zones of seismic waves | Change the seismic ray geometry and read the angular range where direct arrivals are missing. |
| Drainage basin area | Move a catchment outlet to another row or valley and count contributing surface cells. |
| Crystal cleavage planes | Inspect the geometry of cleavage plane families and compare their angles and characteristic fragment shapes. |
| Strike and dip from contours | Change the plane orientation and compare its trace on a topographic map with the direction and steepness of the section. |
| Triangulate an earthquake epicenter | Use three arrival-derived distance circles to constrain an epicenter and inspect how inconsistent distances affect the fit. |

## Surface materials and change

| Concept | Learner action and visible evidence |
| --- | --- |
| Mineral streak comparison | Switch samples and compare the powdered streak with the specimen color on a streak plate. |
| Volcano cone shape | Change the cone geometry and inspect its slope and relief from a different viewing angle. |
| Groundwater contaminant plume | Follow an inert tracer in a synthetic aquifer and distinguish translation of the plume from spreading. |
| Sedimentary bed correlation | Match a marker layer between sections whose beds vary in thickness. |
| Dune migration asymmetry | Change flow over the dune and inspect the shallow stoss slope and steeper lee face. |
| Optical thin-section extinction | Rotate the stage and observe how a grain darkens at extinction between crossed polarizers. |
| Caldera collapse concept | Lower the unsupported central block and inspect the ring fault and vertical displacement. |
| Infiltration on different soils | Apply rainfall to soils of different infiltration capacity and compare intake and runoff. |
| Relative stratigraphic dating | Inspect layer order and features that cut earlier units to infer the relative event sequence. |
| Surface wave dispersion | Change wavelength or layer properties and compare arrivals at the receiver. |
| Slope failure factor | Vary slope or pore pressure and watch the balance between driving stress and available strength. |
| Rock porosity measurements | Add water to a porous sample and change trapped air. Compare measured intake with true connected pore volume. |
| Lahar channel propagation | Change channel conditions in an idealized routing model and compare arrival at stations along the valley. |
| Flood recurrence curves | Change return period or observation window, then compare annual exceedance with the chance of at least one exceedance over that window. |
| Geologic timescale zoom | Zoom from the full timeline into recent time while preserving the correct relative durations. |
| Gravity anomaly of a buried sphere | Move the survey position or change burial depth and compare the anomaly above the target with its flanks. |
| Debris flow runout | Release a frictional parcel from a slope onto an apron. Track kinetic, potential and dissipated energy to see where it stops. |

## Earth systems

| Concept | Learner action and visible evidence |
| --- | --- |
| Lithostatic pressure | Move a depth probe through rock layers and read the pressure accumulated from their overlying weights. |
| Tsunami arrival by bathymetry | Change water depth along a synthetic path and see where the wave slows and how arrival time accumulates. |
| Watershed runoff hydrograph | Change rainfall or basin response and compare the delayed discharge peak with the input storm. |
| Paleomagnetic latitude | Rotate a sample magnetization direction and infer the paleolatitude from a dipole relation. |
| Magnetic polarity stripes | Spread seafloor on both sides of a ridge and see how alternating polarity is recorded symmetrically. |
| Coastal cliff erosion | Change an erosion driver and track notch growth or retreat in a coastal profile. |
| Metamorphic facies | Move a sample through a pressure–temperature diagram and compare its trajectory with facies boundaries. |
| Earthquake amplification in sediment | Sweep the shaking frequency or change the sediment thickness and inspect the resonant response. |
| Soil moisture profile | Apply a wetting event and inspect how water content changes with depth in the soil column. |
| Ancient seafloor spreading rate | Place two age markers on magnetic bands and compare the inferred half-rate over intervals with different spreading histories. |
| Earth heat-flow profile | Move a probe through a layered crust and compare how temperature gradients respond to thermal conductivity. |
| Karst sinkhole concept | Expand a subsurface cavity in section and inspect how the remaining cover changes. |
| Radiometric half-life dating | Change elapsed time or the parent fraction and compare the evolving parent and daughter populations. |
| Slow slip episodes | Compare transient displacement over time with the corresponding slip-rate pulse. |
| Groundwater recharge balance | Vary recharge and withdrawals and use the evolving water balance to explain a rising or falling groundwater store. |

## Scientific checks

The batch is evaluated through the regular Studio routes. Vary one parameter at a time and verify a physically meaningful response, including limiting cases such as vanishing Doppler correction at an ecliptic pole, a centered encounter distribution, and no parcel motion when basal friction exceeds the source slope. Use the mobile viewport to exercise the same controls and verify CSV output and cached offline reopening. [Astropy velocity corrections](https://docs.astropy.org/en/latest/coordinates/velocities.html) · [JPL encounter-plane risk analysis](https://cneos.jpl.nasa.gov/sentry/intro.html) · [USGS runout model discussion](https://pubs.usgs.gov/sir/2007/5276/sir2007-5276.pdf#page=10)
