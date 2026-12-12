# Robotics Studio · Upcoming lab designs

These labs use simulated mechanisms, sensors, and workcells. Readouts report the geometry, physics, or estimator represented in the model. The proposed checks are acceptance criteria for the eventual demos.

## 16.5 · Occupancy Mapping
- Steer a range scanner through a 2D floor plan with the true walls hidden. Replay one scan to see free cells along the beam, occupied evidence at its hit, and unknown cells beyond it. Select a cell to inspect its evidence history.
- Use independent cell log odds with a neutral prior. From 0.5, one 0.7 hit update gives 0.7. Cells beyond that return retain their prior.

## 16.6 · Kalman Localization
- Roll a cart along a 1D track and release a precise or noisy landmark reading. Show predicted and updated uncertainty bands above the same measured position. Make each accepted reading visibly narrow the band.
- For a linear scalar correction with prior and measurement variances both 4 m², the Kalman gain is 0.5 and posterior variance is 2 m².

## 16.7 · Trajectory Planning
- Drag the arrival deadline along a two-joint move and compare cubic joint trajectories with the animated arm. Mark the instant when a joint first exceeds its speed limit.
- Use cubic time scaling with zero endpoint velocities. The peak speed is 1.5 times displacement divided by duration, so doubling the duration halves the peak for the same joint displacement. Obstacle checking belongs in the clearance lab.

## 16.8 · Grasp Stability
- Place two contacts on a rigid object cross-section, then apply an external force through its center. On the 2D object show contact normals and friction cones, with a separate center-of-mass torque readout.
- In the centered, vertical-lift preset, fixed equal normal forces of 10 N and friction coefficient 0.4 support at most 8 N of vertical load. The example checks static equilibrium for planar point contacts.

## 16.9 · Sensor Fusion
- Run a heading rig with a drifting gyro and a noisy absolute heading sensor. Change the complementary-filter blend while the 2D compass overlays raw and fused estimates; toggle an outage to show where drift returns.
- In a small-angle one-update preset, blend 80% predicted heading at 10° with 20% measured heading at 0° to get 8°. General operation uses wrapped heading differences.

## 16.13 · Joint friction compensation
- Pull a joint target back and forth through reversal. Compare the measured and commanded torque on a signed velocity plot and inspect the stationary interval with compensation on and off.
- On the sliding branch with Coulomb plus viscous friction, baseline opposing torque magnitude is 0.30 N·m plus 0.10 N·m·s/rad times speed. At 2 rad/s the ideal feedforward value is 0.50 N·m in the direction of motion.

## 16.17 · Mecanum wheel mixing
- Drag a planar translation arrow and an independent yaw ring on an exploded 3D chassis. Color each wheel by the signed speed it receives and compare requested motion with the reconstructed chassis twist after desaturation.
- In the declared X roller convention, pure forward motion gives four equal signed wheel speeds. Uniform desaturation preserves the requested twist direction while bounding wheel rates. Ignore roller slip. [WPILib Mecanum kinematics](https://docs.wpilib.org/en/stable/docs/software/kinematics-and-odometry/mecanum-drive-kinematics.html)

## 16.19 · State feedback pole placement
- Move a stable conjugate pole pair in the complex plane while watching its linked position trace. Select a pole to compare decay rate and oscillation frequency against the closed-loop response.
- Use a controllable double integrator with full state feedback. Requested eigenvalues −2 ± 3i give characteristic polynomial s² + 4s + 13, and the measured damped angular frequency is 3 rad/s.

## 16.20 · Point cloud outlier rejection
- Sweep a neighborhood-size brush over a 3D scan with seeded isolated speckles. Toggle a rejected point to show its neighbor distance and compare retained scan edges with sparse real surfaces still at risk of rejection.
- In a separated-cluster preset with all true-point mean neighbor distances below 0.06 m and isolated-point means above 0.3 m, a 0.1 m cutoff retains the first set and removes the second.

## 16.22 · Manipulator singularity
- Straighten a two-link planar arm by dragging the elbow. The tool-space velocity ellipse shrinks in one direction, while a requested Cartesian velocity arrow exposes the unstable inverse near the straight posture.
- The determinant is L₁L₂ sin(q₂), which equals zero at straight or folded postures. Show requested versus achieved velocity separately when using damped inverse kinematics. [Modern Robotics velocity kinematics](https://hades.mech.northwestern.edu/images/0/0c/MR-tablet-v2.pdf#page=209)

## 16.23 · Omnidirectional drive
- Drag a three-wheel omni robot sideways along colored floor guides while locking its orientation. Draw the allowed roller direction beside each wheel and show the projection from the chassis velocity onto the wheel drive axis.
- For three equally spaced tangent wheel axes at angles 0°, 120°, and 240°, radius 0.10 m, pure spin at 1 rad/s, and wheel distance 0.30 m, all three ideal signed rates are 3 rad/s.

## 16.24 · Rapidly exploring random trees
- Step through a seeded set of samples in a 2D maze. Before each extension, pick the nearest tree node and watch the attempted edge stop or reject when it hits a wall.
- Every accepted edge passes continuous segment collision testing and has length at most the chosen extension step. Same seed and same world produce the same tree prefix. [LaValle, Planning Algorithms](https://lavalle.pl/planning/web.html)

## 16.25 · LQR cart position
- Move a weight balance between tracking error and actuator effort on a cart rail. Replay the same disturbance with two pinned designs, comparing position, effort, and accumulated quadratic cost on aligned traces.
- Use an unconstrained double-integrator preset with (Q=I) and (R=1). The continuous optimum is (K=[1,sqrt{3}]) in position-velocity order. Each run reports its own chosen cost weights.

## 16.26 · ICP rigid registration
- Drag one 3D scan relative to another and step through correspondence assignment and rigid fitting separately. Highlight closest-point pairs and show the residual before and after one fit.
- A near-aligned asymmetric cloud transformed by a known rigid motion converges to under 1 mm RMS residual under the selected fixture. Point-to-point fit never increases its fixed-pair squared error. Symmetric and poorly initialized cases expose ambiguity.

## 16.27 · Soft gripper curvature
- Inflate one side of a virtual pneumatic finger and compare its centerline with the base tangent. Drag a rigid test cylinder into early contact and compare free-space reach with the constrained stop.
- Represent unloaded bending with a constant-curvature arc. At curvature 5 m⁻¹ and arc length 0.1 m, free tip heading is 0.5 rad. Treat contact as a kinematic stop and report no force estimate.

## 16.28 · Denavit–Hartenberg chain
- Scrub through a transform table while the 3D robot reveals a single joint frame at a time. Change one link parameter and show how all downstream coordinate axes move.
- Use standard DH. For two planar revolute links of lengths 1 m each and angles 90° then −90°, tool coordinates are (1, 1, 0) m and net heading is 0°.

## 16.29 · Tracked slip steering
- Drag two independent belt controls over a 2D terrain plate. Compare ideal differential-drive and reduced-traction paths, then inspect the instantaneous turn centers.
- Use an illustrative effective-speed slip factor per belt, and declare that it omits coupled ground dynamics. Equal effective speeds preserve zero yaw rate. At track separation 0.5 m and effective speeds 0.5 and 1 m/s, yaw magnitude is 1 rad/s.

## 16.30 · Probabilistic roadmap
- Draw obstacles, build a network once, then drag several start and goal pairs across it. Distinguish cached graph edges from links added for each new query.
- Use seeded samples and collision-checked straight edges for a point agent. A valid query path has connected adjacent vertices and zero intersections with closed obstacles. A failed finite sample set does not establish infeasibility. [LaValle, Planning Algorithms](https://lavalle.pl/planning/web.html)

## 16.31 · Motor position deadband
- Crawl a demand signal through neutral and trace commanded drive against actual motor input. Compare a smooth dead zone with compensation on the same simulated motor shaft.
- In the normalized dead-zone map with width 0.1, demands between −0.1 and 0.1 yield zero drive, and the symmetric rescaled map reaches ±1 at ±1 demand.

## 16.34 · Tool center point calibration
- Reorient a 3D flange while a tool tip touches the same fixed divot. Compare independently offset flange frames, solve their shared tip offset, and drag a bad sample away from the divot to reveal residuals.
- Solve the linear pivot-calibration equations. At least three adequately diverse noiseless poses recover the seeded offset within 0.1 mm. A single rotation axis leaves one direction ambiguous.

## 16.35 · Biped center of pressure
- Shift virtual loads between foot pressure pads. The overhead footprint grid displays each pressure resultant and the combined center next to the supporting contacts.
- Under vertical loads alone, 300 N at x = 0 m and 100 N at x = 0.2 m give x = 0.05 m. The footprint overlay illustrates a static support condition rather than making a dynamic stability claim.

## 16.36 · Configuration-space obstacles
- Grow a disc robot on a plan and move its center through a narrow passage. In the paired center-only map, show walls expand by the radius and shade configurations that collide.
- For a 0.80 m parallel-walled gap, a rigid disc of diameter 0.82 m cannot pass even with perfect control. The visual uses the exact offset for straight walls and rounded corners. [Modern Robotics](https://modernrobotics.northwestern.edu/)

## 16.37 · Velocity feedforward
- Drag the desired cruise speed and compare two stacked motor response strips, one with feedback and one with the same feedback plus model-based feedforward. Pin the steady-speed error after a load change.
- Use a first-order plant whose steady drive requirement is 0.25 V per rad/s. At 8 rad/s, the no-load feedforward term is 2 V. A test with a mismatched coefficient should exhibit a steady offset in the proportional-only correction. [WPILib feedforward](https://docs.wpilib.org/en/latest/docs/software/advanced-controls/controllers/feedforward.html)

## 16.38 · Pinhole camera coordinates
- Move a target in a 3D camera frustum and drag the focal plane. A synchronized image panel shows the target pixel and its central projection ray.
- For fx = fy = 400 px, principal point (320, 240), and camera-frame point (0.5, 0.25, 2) m using down-positive camera y, the image is (420, 290) px. Clip points behind the camera.

## 16.39 · End-effector payload torque
- Move an interchangeable mass along the arm and tilt the wrist. Display the gravity vector, perpendicular lever arm, and static joint effort on a 3D cutaway.
- With a horizontal 0.25 m lever and a 2 kg payload, torque magnitude is 4.905 N·m. A directly vertical lever gives zero gravity moment at the displayed axis. Omit arm mass in the analytic preset.

## 16.41 · Quadruped gait duty factor
- Stretch stance bands in a four-lane footfall score. Animate the same timing on a top-down quadruped and shade the instantaneous support region, including flight phases.
- For a 1 s cycle with duty factor 0.60, each leg remains in stance for 0.60 s. The sum of stance counts averaged over the cycle is 2.4, independent of phase offsets.

## 16.42 · Visibility graph
- Sweep a straight line from the start across polygon corners to reveal which corners are visible. Choose a corner and watch the graph highlight only edges whose interiors remain outside obstacles.
- With one rectangle from x = 1 to 3 m and y = −1 to 1 m and endpoints (0,0) and (4,0), the symmetric point-robot detours each have length (2sqrt{2}+2) m with boundary contact allowed.

## 16.43 · Integral windup
- Hold a position demand beyond an actuator's range, then release it. Freeze the timeline at the clamp to compare the stored integral and recovery with and without clamping.
- At a positive limit with a positive control error, conditional integration leaves the integrator unchanged. Once the error sign drives the controller out of saturation it may integrate again.

## 16.44 · AprilTag pose geometry
- Tilt a square tag in 3D and selectively hide a corner measurement. Overlay the projected corners and reprojection residual in the camera view while the possible pose hypotheses appear beside it.
- Use synthetic 2D corners and known intrinsics. A front-facing tag of side 0.20 m at 2 m with focal length 600 px spans 60 px. Treat near-frontal two-pose ambiguity and corner noise explicitly, without claiming marker decoding.

## 16.45 · Robot arm collision envelope
- Jog an arm around transparent virtual fixtures and toggle tool versus complete arm checking. Draw the swept bodies in 3D and freeze at the first contact witness pair.
- Use capsule links and analytic clearance where possible. A capsule of radius 0.08 m whose centerline is 0.06 m from a plane penetrates it by 0.02 m even if the tool is clear.

## 16.46 · SCARA reach map
- Drag the tool target through an annular top view and flip elbow branches in the 3D arm. Sweep tool height independently to reveal the vertically extruded reach volume within travel limits.
- For ideal full revolute motion and link lengths 0.60 and 0.35 m, planar radial reach is 0.25–0.95 m. Endpoints are singular and the prismatic axis does not change radial reach.

## 16.47 · Self-balancing cart
- Tilt a simulated inverted pendulum and release it into a controller or open loop. Show the rail and pole beside a phase portrait, marking when the cart hits its travel or force bound.
- At exactly upright with zero velocities and zero command the state remains an equilibrium. A small open-loop disturbance grows in the linear neighborhood. Simulated results do not authorize hardware operation.

## 16.48 · Potential-field local minima
- Move two obstacles to trap a goal-seeking particle in a field depression. Use a contour landscape and gradient arrows, then place particles on either side to compare their outcomes.
- Mark a numerical stationary point away from the goal when gradient norm falls below (10^{-3}) in the declared normalized units. Tracking a stationary point requires a force balance, not only a slow animation.

## 16.49 · Cascade control loops
- Tune inner speed bandwidth and outer position bandwidth separately. Trace the position error into speed demand and from speed demand into actuator effort; pin the same step under a slow or fast inner loop.
- For inner first-order bandwidth 20 rad/s and constant 1 rad/s demand, speed reaches approximately 63.2% of target after 0.05 s. Use the same model before running the coupled loops.

## 16.51 · Axis backlash and repeatability
- Approach a microscope scale from alternating directions. Draw the motor and carriage pointers, then compare same-side trials with bidirectional return trials at one target.
- In a rigid play operator with a total backlash width of 0.20 mm, reversing direction can consume 0.20 mm of motor travel before carriage motion resumes. Same-direction noiseless approaches coincide.

## 16.52 · Delta parallel manipulator
- Drag a suspended platform sideways in 3D and reveal how three coordinated arm angles hold its orientation. Highlight separate leg and joint constraints when a requested target has no legal solution.
- For a symmetric mechanism and platform target on the central vertical axis, all three arm angles agree within (10^{-6}) rad. Reject non-intersecting geometric branches.

## 16.53 · Hexapod tripod gait
- Scrub a six-legged gait and switch each leg between the two alternating tripod groups. Show support triangles from above, then compare with a tilted view revealing lifted legs.
- With exact half-cycle offset and duty factor 0.5, one tripod is in stance at all nontransition times. Contact switching is modeled instantaneously.

## 16.54 · Dynamic window braking
- Move an obstacle across candidate velocity arcs as the robot approaches. Pin a velocity pair and see separate markings for acceleration reachability and stopping clearance.
- In a straight-line test with speed 1 m/s, braking deceleration 0.5 m/s² and zero delay, stopping distance is 1 m before footprint clearance. Reject faster candidates when insufficient distance remains. The example is simulated.

## 16.55 · Torque saturation
- Push a desired acceleration above a simulated motor's limit. Compare requested and applied effort on a clipping strip with the resulting acceleration of a rotating drum.
- With inertia 0.20 kg·m² and an unloaded torque limit of 1.0 N·m, acceleration magnitude never exceeds 5 rad/s².

## 16.56 · Inertial orientation integration
- Roll a virtual sensor cube and dial in gyro bias. Compare the true cube and estimated orientation with a side trace isolating the integrated error.
- Integrate angular velocity in quaternion form with normalization. A constant 0.5°/s yaw bias for 20 s produces 10° drift in a stationary preset. Bias does not change the true cube.

## 16.58 · Five-bar planar robot
- Move the end joint of a closed five-bar linkage, then change the elbow branch on either side. The planar construction exposes both circle intersections and highlights their shared endpoint.
- Recompute distal link lengths from the displayed endpoints and require residual below (10^{-6}) m in valid configurations. For tangent circles the two intersections coincide. [Modern Robotics closed chains](https://modernrobotics.northwestern.edu/nu-gm-book-resource/kinematics-of-closed-chains/)

## 16.59 · Waypoint following with pure pursuit
- Slide the lookahead target along a track and compare small and large lookahead paths through a corner. Draw the active pursuit circle and its measured radius.
- For the forward-facing 2D kinematic model, lateral lookahead offset 0.25 m and lookahead distance 1 m give commanded curvature 0.5 m⁻¹. Zero lateral offset gives zero curvature.

## 16.60 · Velocity obstacles
- Move a pedestrian marker and drag the robot velocity in a second diagram of velocity space. Show predicted relative paths for points inside and outside the collision cone.
- For combined radius 0.5 m, separation 2 m and head-on closing speed 1 m/s, contact starts after 1.5 s. The finite-horizon classifier must reject that command for a 2 s horizon and accept it for 1 s in the ideal constant-velocity model.

## 16.61 · Impedance and compliance
- Hang a simulated weight from the end-effector and slide the virtual stiffness. The 2D force-displacement loop shows how far the tool yields while an arm view marks the nominal and displaced endpoints.
- For a static 10 N load and stiffness 200 N/m, steady displacement is 0.05 m. Damping affects the transient and adds no static force.

## 16.62 · Encoder quantization
- Rotate a virtual dial slowly past encoder ticks. A magnified staircase overlays true and reported angles, and a velocity panel compares differences over one sample and multiple samples.
- With 360 counts per revolution and nearest-count quantization, position error magnitude is at most 0.5° except across the angular wrap, where error must be wrapped first.

## 16.63 · Mobile battery run time
- Assemble a route from flat, slope, and idle segments, then vary dwell time. A workbench strip aligns mechanical demand, electrical draw, and remaining usable watt-hours.
- A constant 100 W draw empties 400 Wh of usable energy in 4 h in the ideal model. Clamp usable capacity at zero and state the assumed propulsion efficiency.

## 16.64 · Stewart platform pose range
- Pitch and translate a 3D platform while six telescoping legs update in place. Toggle a leg-length overlay that identifies the first bound crossed and highlights feasible poses along the same requested motion.
- With all attachment points arranged in a symmetric matching pattern and the platform centered, pure vertical motion gives equal leg lengths. A segment of 0.40 m horizontal and 0.30 m vertical separation measures 0.50 m.

## 16.65 · Line follower steering
- Shift a reflective tape curve under a virtual sensor bar while adjusting the sensing width. A top view shows changing sensor intensities and an exploded bar marks the weighted centroid handed to steering.
- Symmetric responses at symmetric offsets produce zero error. A one-sided hit at x = 0.04 m yields centroid x = 0.04 m. Report a lost line when the response sum falls below the threshold.

## 16.66 · Multi-robot crossing conflicts
- Schedule two route cards through a shared intersection, then move each departure time on a reservation timeline. Animate the crossing and highlight overlapping reservations independently of their route lengths.
- In a single-cell reservation model, intervals [1, 2) and [1.5, 2.5) overlap by 0.5 s. Intervals [1, 2) and [2, 3) do not overlap when occupancy is half-open.

## 16.67 · Force tracking on a spring
- Pull a force reference up or down as a virtual tool approaches a spring. Show measured force and commanded approach on aligned plots and mark the switch from free space to contact.
- Use a unilateral spring with stiffness 300 N/m. Compression of 0.02 m yields 6 N and separation yields 0 N. Show simulated overshoot using declared mass and controller parameters.

## 16.68 · Particle-filter localization
- Seed two plausible cart locations in matching corridor segments, then apply a landmark observation. Watch particles lighten, darken, and resample in a 2D corridor with a separate count histogram.
- For equal priors and two noiseless fixture hypotheses with relative likelihoods 1 and 0.1, the normalized posterior weights are 10/11 and 1/11 before resampling.

## 16.69 · Workcell cycle timing
- Drag task blocks among two resource tracks for a bench assembly. Show which operations are idle, blocked by precedence, or sharing a station, then animate the matched workcell sequence.
- A serial 2 s pick, 3 s place, and 1 s inspection takes 6 s. If independent 3 s and 1 s branches can both start after a 2 s pick, their ideal makespan is 5 s without resource conflict.

## 16.70 · Quaternion end-effector rotation
- Drag start and end wrist triads, then scrub along an interpolated orientation. Display equal-time orientation markers on an arc and a sign flip control to compare equivalent quaternions.
- In shortest-path slerp from 0° to 90° about one axis, the midpoint is 45°. Replacing the endpoint quaternion by its negative preserves the same physical interpolation after hemisphere correction.

## 16.72 · Spline smoothing with clearance
- Bend Bézier handles above a coarse obstacle detour. Mark the closest curve segment and inspect how smoothing cuts the inside of a corner, then compare with a locked-clearance version.
- Check continuous or conservatively bounded clearance against inflated obstacles. If only numerical sampling is used, mark it approximate. A straight segment 0.12 m from a wall leaves 0.02 m residual clearance for a point target with 0.10 m inflation.

## 16.73 · MPC horizon tradeoff
- Change how far a controller can see ahead of an upcoming turn or stopping condition. Distinguish predicted trajectories from the single applied action and compare controls over successive receding-horizon solves.
- In the discrete scalar fixture (x_{k+1}=x_k+u_k) with (x_0=1), horizon one and objective (x_1^2+u_0^2), the unconstrained action is −0.5. Apply the declared command bounds before extending the horizon.

## 16.74 · Bearing-only triangulation
- Drag two stations and rotate their bearing rays. Overlay the computed crossing and error wedges, making uncertain nearly parallel views visibly broad.
- Stations (0,0) and (2,0) m with bearings 45° and 135° intersect at (1,1) m. Parallel rays receive an unobservable condition without a finite estimate.

## 16.75 · Collision avoidance in a shared workcell
- Move a mannequin through a simulated cell and observe the arm's separation margin and response against a playback plan. Pin the closest pair of modeled surfaces in the 3D view.
- In the simplified straight stopping-distance demonstration, speed 0.5 m/s with 0.2 s delay and 1 m/s² braking consumes 0.225 m before any additional margin. The lab illustrates a model, without validating safety of machinery.

## 16.77 · Drone attitude dynamics
- Disturb a simulated classroom quadrotor with an on-screen gust and trim the roll controller. Show an axes triad, roll angle, angular rate, and controller saturation over time. Keep the motion constrained to a virtual single-axis bench.
- Under fixed roll inertia 0.04 kg·m² and torque 0.02 N·m, initial roll acceleration is 0.5 rad/s² in the no-damping test.

## 16.78 · Coverage path planning
- Paint a cleaning area and rotate the sweep direction over a top-down floor. Show actual brush footprints, overlap, and missed islands behind obstacles.
- In a 4 m by 3 m unobstructed rectangle a 1 m ideal strip footprint reaches full coverage using three 4 m passes. Report the 12 m straight path separately from off-edge or connecting moves.

## 16.79 · Command latency effects
- Insert delay packets between a virtual controller and a cart. Align send time, apply time, and motion on one event ruler, then compare tracked sine waves under two delays.
- For a pure 100 ms delay, a 1 Hz sinusoid has 36° phase lag and unchanged amplitude in the command channel. Any additional amplitude changes in the cart come from its dynamics.

## cross.16 · Autonomous Float Survey Planning
- Set dive intervals and choose sampling sites on a synthetic water-column transect. Link a surface map, depth-time trace, and energy ledger to the same float, so learners can see when a faster current moves the next surfacing point.
- Use a prescribed current without field navigation or hardware commands. Under constant 0.25 m/s current in a 40 min dive, horizontal drift is 600 m. Energy use is the sum of declared dive, surface, and sample costs.
