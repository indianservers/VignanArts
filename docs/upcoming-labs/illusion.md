# Illusion Studio

Sixty-five studio labs and one cross-studio capstone. Each brief separates the physical stimulus, the learner’s observation or judgment, and the condition used to check the implementation. Provide numeric equivalents for scene handles, transient local response recording for psychophysical tasks, and explicit play and stop controls for animated stimuli. Where a display cannot deliver calibrated luminance, timing, or dichoptic separation, present a labeled demonstration of the stimulus geometry and keep physiological conclusions qualitative.

## 11.33 · Impossible cube alignment
- **Concept.** Individually plausible edges can imply an impossible depth order when the apparent joints form a cycle.
- **Interaction and visual.** Snap three textured beam junctions into alignment from a marked viewpoint, then orbit the 3D construction. A small edge map marks which joint first opens away from the alignment view.
- **Check.** Paired beam ends project within one pixel at the reference camera and separate under rotation. The object-space endpoint coordinates remain distinct.

## 11.34 · Wundt bending lines
- **Concept.** An angular line field can make straight parallel lines appear to bow inward.
- **Interaction and visual.** Tune opposing bows over an inward-fanning 2D diagonal field until the target pair looks straight. Pull a straightedge shutter across the scene to compare the two paths with their endpoint chords.
- **Check.** Zero bow renders constant separation. Removing the field leaves the learner’s adjusted line geometry intact.

## 11.35 · Cornsweet edge
- **Concept.** A narrow pair of opposing ramps can make equal distant plateaus appear unequal.
- **Interaction and visual.** Move a sliding sampling loupe from the two halves to the center seam. Gradually mask the seam while a small luminance cross-section marks the sampled coordinates.
- **Check.** Both distant plateau samples have identical RGB values. Changing ramp amplitude alters only the edge neighborhood.

## 11.36 · Color afterimage study
- **Concept.** Adaptation to a patterned color inducer can leave a briefly perceived complementary pattern on a neutral field.
- **Interaction and visual.** Start an opt-in fixation trial with a muted segmented rosette, then compare a neutral field to independently adjustable matching chips. Keep the response chips outside the adapting region.
- **Check.** Every neutral-field pixel beneath the inducer is physically identical at reveal. Record the viewing duration and selected match locally as that trial’s observation.

## 11.37 · Linear perspective vanishing points
- **Concept.** Parallel 3D lines that recede from the viewer project toward a common vanishing point.
- **Interaction and visual.** Rotate a small 3D street corner and drag a landmark onto the convergence of extended roof and pavement edges. Link the orbitable corner to a separate camera image with optional dashed extensions.
- **Check.** For camera axes with finite vanishing points, corresponding projected edge lines intersect to numerical tolerance. A direction parallel to the image plane yields parallel traces.

## 11.38 · Boring young–old portrait geometry
- **Concept.** A shared contour can take on different roles under two coherent facial interpretations.
- **Interaction and visual.** On an original vector portrait based on the figure’s geometry, place three transparent landmark tags for the younger and older readings. Reveal the dual interpretation of each shared line only after attempting the placement.
- **Check.** Switching the interpretation overlay preserves the original paths byte-for-byte. The tags indicate the young woman’s ear/older eye and young jaw/older nose separately.

## 11.39 · Rotating snakes pattern
- **Concept.** The order of luminance steps around repeated rings can induce apparent rotation in a static image.
- **Interaction and visual.** Build one four-step ring by rearranging tonal chips, then tile the chosen ring alongside a phase-reversed or symmetric comparison. Move the fixation marker between rings in the 2D print-like scene.
- **Check.** The rendered image remains identical across frames. Reversing order swaps the sequence direction without changing radii, colors, or counts. [Microsaccades and illusory rotation](https://pmc.ncbi.nlm.nih.gov/articles/PMC6703624/)

## 11.40 · Closure with incomplete contours
- **Concept.** A partly visible boundary can support a closed object when the gaps leave a consistent shape.
- **Interaction and visual.** Rotate three independently broken rings to vary which missing sections line up. Trace the object you infer on an overlay and reveal the omitted contour segments afterward.
- **Check.** Occluded and visible arcs partition the same closed source path. Quantify visible arc percentage and compare with a scrambled-fragment control using the same arc length.

## 11.41 · Escher-like waterfall sightline
- **Concept.** Near and far flume ends can appear connected from one vantage point despite a physical discontinuity.
- **Interaction and visual.** Scrub camera yaw along a 3D viewing rail while a single tracer approaches the aligned flume ends. Reveal an elevation profile that follows the physically downhill segments and stops at the gap.
- **Check.** The joining ends coincide only in the marked projection. Height decreases along each physical run and the tracer never traverses the air gap.

## 11.42 · Jastrow arc size comparison
- **Concept.** Placing the inner edge of one curved segment alongside the outer edge of another can bias length and area judgments.
- **Interaction and visual.** Adjust a comparison arc segment until it looks the same size as its neighbor, then rotate or translate the two planar wooden templates into registration.
- **Check.** At scale factor one the templates superimpose exactly after a rigid transformation, including both arc radii and angles. Export the chosen scale.

## 11.44 · Color constancy under illuminants
- **Concept.** An inferred change in illumination can stabilize perceived surface color even when the displayed pixel changes.
- **Interaction and visual.** Move a sample card from a warm booth to a cool booth and match it using a comparison card under fixed light. Show a rendered tabletop and a linked pair of raw pixel and estimated-reflectance chips.
- **Check.** A simple linear-RGB illumination model holds the card reflectance fixed across booths. Neutral illumination makes the two computed renderings agree.

## 11.45 · Texture gradient depth
- **Concept.** Receding equal-size texture elements project smaller and closer together as distance increases.
- **Interaction and visual.** Drag a marked tile deeper along a 3D brick path, then level the camera and compare the live image with a control strip whose dots have uniform screen spacing.
- **Check.** For fixed camera pose and equal tile sizes the projected extent decreases with increasing depth. Restoring uniform image coordinates removes the programmed gradient.

## 11.46 · Ambiguous staircase
- **Concept.** Reversing the assumed front and back faces of a sparse stair drawing changes its apparent depth.
- **Interaction and visual.** Use a hinge control to add a small tread occluder on one side of an isometric outline. Compare the unchanged outline with a miniature construction of each possible depth ordering.
- **Check.** Both hypotheses share projected vertex coordinates when the cue is absent. The cue changes visible-face order only at its intersection with the staircase.

## 11.47 · Pursuit-induced fading
- **Concept.** A weak peripheral target can fade from perception while the eyes track a moving reference.
- **Interaction and visual.** Follow a slowly gliding marker and tap when a nearby low-contrast patch fades or returns. Repeat with a stationary fixation reference and identical target. Show the screen-space target location on a paused map after the trial.
- **Check.** The fading patch is never removed by the renderer. The playback timeline records physical motion events and learner reports separately. Include a motionless version for stimulus comparison.

## 11.48 · Good continuation at crossings
- **Concept.** At a crossing, smooth direction changes can make paths appear to continue through particular segment pairs.
- **Interaction and visual.** Connect the two endpoint pairs on a 2D map with adjustable incident angles. Reveal curvature and color-coded true paths after each choice, then move one endpoint to transfer the smooth continuation.
- **Check.** For collinear opposite rays, the correct smooth pairing has zero turn while the alternative has nonzero turn. Turning on the reveal preserves segment locations.

## 11.49 · Anamorphic floor painting
- **Concept.** A distorted flat painting can form a regular image from one prescribed sightline.
- **Interaction and visual.** Choose the viewing point on a floor map and project an original tile motif onto the floor plane. Split the screen between the skewed overhead stencil and the live 3D floor camera.
- **Check.** Ray–plane intersections generate the stencil and reproject to motif landmarks within one pixel at the chosen camera. An off-axis view distorts the same stencil.

## 11.51 · Scintillating grid intensity control
- **Concept.** Bright disks at grid intersections can appear to show transient dark centers when viewed peripherally.
- **Interaction and visual.** Slide intersection-disk intensity against fixed strips, then move a high-visibility fixation marker near or far from an intersection. The magnifier locks onto one disk for direct inspection.
- **Check.** The disk shader draws a uniform fill throughout the trial. The magnifier should show the selected intensity without inserting a center spot.

## 11.52 · Isoluminant red–green edges
- **Concept.** Chromatic boundaries can persist even when modeled luminance contrast is near zero.
- **Interaction and visual.** Match luminance between two static red and green panels by adjusting one channel gain. Use a linked grayscale rendering and a narrow edge trace to see the luminance boundary diminish while the color boundary remains.
- **Check.** Compute luminance from linearized RGB. The preset near the modeled match has approximately equal Y with distinct colors, with perceived isoluminance dependent on display and observer.

## 11.53 · Occlusion ordering
- **Concept.** T-junctions supply evidence about which contour is nearer at an overlap.
- **Interaction and visual.** Stack three patterned cards and mark their apparent front-to-back order. Flip a card through the stack and compare the changed T-junctions with an exploded 3D layer reveal.
- **Check.** Changing only stack order preserves each card outline and changes which edge terminates at each actual overlap.

## 11.54 · Concave–convex relief
- **Concept.** The same shaded image can suggest a bump or pit when assumed light direction reverses.
- **Interaction and visual.** Judge relief from a static shaded tile. Rotate the tile through 180 degrees, then tilt the 3D cross-section to reveal whether the programmed surface is a bump or pit.
- **Check.** Rotating the image preserves its pixel histogram. Negating a shallow symmetric relief and reversing the light’s lateral component gives closely matched Lambertian images under a matched frontal bias.

## 11.55 · Motion aftereffect
- **Concept.** After watching motion in one direction, a subsequently stationary pattern can appear to drift in the opposite direction.
- **Interaction and visual.** Choose an adaptation direction, track a central point during a short opt-in drift, then adjust a separate slow probe to match what the stationary test appears to do. Preview both phases with a static frame strip.
- **Check.** The initial test-phase image stays fixed until the learner intentionally adjusts the separate probe. A direction reversal affects adaptation velocity and leaves the test pattern unchanged.

## 11.56 · Camouflage edge disruption
- **Concept.** Pattern patches that continue across an object boundary can make the object’s outline harder to segment.
- **Interaction and visual.** Position a specimen silhouette behind a procedural habitat texture, then rotate its pattern independently of the background. Toggle a boundary-only reveal to show which contour portions had similar neighboring colors.
- **Check.** The object mask stays fixed for the same position and pose. Report a boundary color-continuity score separately from detection time on that layout.

## 11.57 · Mirror anamorphosis
- **Concept.** A cylindrical mirror can redirect rays from an irregular flat design into an ordered reflected image.
- **Interaction and visual.** Move a cylindrical mirror and observer around a tabletop while a two-pane view shows the distorted stencil and its ray-traced reflection. Select a reflected landmark to see the two ray segments and surface normal.
- **Check.** The reflected ray obeys equal incidence and reflection angles. Moving away from the reference alignment changes projected landmarks without changing the printed stencil.

## 11.58 · Oppel–Kundt filled space
- **Concept.** An interval with internal subdivisions can appear longer than an equal interval bounded by the same markers.
- **Interaction and visual.** Drag the endpoint of the unfilled comparison while varying the count and spacing of interior ticks in the reference. Fold two separate rulers over the endpoints only after the match.
- **Check.** Adding ticks leaves the reference endpoints unchanged. The measured match ratio is exactly one when physical lengths are equal.

## 11.59 · Benary cross
- **Concept.** Identical gray triangles appear different depending on how their edges group with the dark cross and the light surround.
- **Interaction and visual.** Flip the cross surround and insert each triangle into a detached comparison tray. Use a pixel sampler to verify the common gray while preserving the original triangle positions in a second panel.
- **Check.** Both triangle interiors render identical colors. An on-canvas sample excludes anti-aliased edge pixels. [Adelson’s lightness review](https://www.cns.nyu.edu/csh/csh04/Articles/Adelson-00.pdf)

## 11.60 · Color-spreading transparency
- **Concept.** Colored subsegments embedded in line endings can appear to spread into adjacent empty regions and organize a transparent-looking surface.
- **Interaction and visual.** Align colored pieces of interrupted radial spokes by moving their shared crop boundary. Place a neutral matching patch inside the apparent filled region and expose the actual color mask.
- **Check.** Pixels between spokes stay physically identical to the surround until an explicitly labeled real-transparency control is selected. Break alignment without changing total colored-spoke length.

## 11.61 · Shading-from-light ambiguity
- **Concept.** A luminance gradient can support different 3D interpretations because surface shape and lighting direction jointly determine shading.
- **Interaction and visual.** Fix a tilted disk view and tune the light direction to match a reference two-tone gradient. Open surface normals and illumination vectors in a rotatable inset, and compare multiple orientation–light pairs.
- **Check.** Under a Lambertian diffuse model with fixed albedo, equal normal–light dot products give equal luminance. Reveal the distinct disk orientation and light direction for each match.

## 11.62 · Schröder stairs
- **Concept.** Local corners in one line drawing can support incompatible viewpoints when depth cues are absent.
- **Interaction and visual.** Rotate the entire 2D figure in 90-degree increments and select whether the visible feature appears to be an underside or a stair top. Use removable face shading to cue each reading.
- **Check.** A 180-degree rotation maps the exact same vertices and retains lengths and angles. Removing both shading layers restores the original unfilled drawing.

## 11.63 · Enigma illusion
- **Concept.** Radial line patterns and uniform concentric color bands can produce illusory motion in a static composition.
- **Interaction and visual.** Align the ring bands with a field of fine spokes, then cut open one band to expose a physical color sample and compare against a solid-background control. Keep the composition static and offer a lower-contrast pattern.
- **Check.** Ring pixels and physical angular speed remain constant. Altering spoke contrast affects the surround while preserving the pixels sampled inside a band. [Michael Bach’s illusion collection](https://michaelbach.de/ot/)

## 11.64 · Crowding of peripheral letters
- **Concept.** Nearby flankers can impair identification of a peripheral letter even when it is discernible alone.
- **Interaction and visual.** Keep a steady fixation reference, report the briefly presented target letter, then widen the adjustable flanker gap and repeat with a matched seed. Use a response history strip that reveals the target after the choice.
- **Check.** At zero flankers the target position, size, presentation duration, and letter identity stay constant. Record display distance only if the learner elects to estimate visual angle.

## 11.65 · Orthographic versus perspective ambiguity
- **Concept.** Orthographic projections discard depth-dependent scale while pinhole projections preserve it.
- **Interaction and visual.** Slide the same 3D group of cubes backward and forward along the optical axis. Two live camera images use orthographic and pinhole projections with matched initial central size.
- **Check.** Axial motion leaves orthographic object size invariant. In the pinhole pane a doubled camera distance halves projected extent for a plane parallel to the image.

## 11.67 · Dungeon illusion
- **Concept.** An array of nearby spots can shift the appearance of identical target spots through larger-scale lightness grouping.
- **Interaction and visual.** Compare two arrays of identical test disks among dark or bright inducer disks on a common ground. Compact or spread the inducer grid, then move the two test disks into a neutral inspection bar.
- **Check.** Sample target centers and ground under matched palettes. Changing spacing preserves target fill and inducer count. [Adelson’s lightness review](https://www.cns.nyu.edu/csh/csh04/Articles/Adelson-00.pdf)

## 11.68 · Shadow color mixing
- **Concept.** When an object blocks one colored light, the remaining lights determine the corresponding shadow color.
- **Interaction and visual.** Move two colored lamps over an occluder on a 3D-stage preview. Probe each colored shadow in a linked linear-RGB contribution diagram that identifies which light is blocked.
- **Check.** Removing one lamp eliminates its contribution wherever visible. In each umbra the pixel equals ambient plus unoccluded lamp contributions before display mapping.

## 11.69 · Reverspective projection
- **Concept.** Painted linear perspective can conflict with the physical depth of a relief and make the scene appear to swivel during head motion.
- **Interaction and visual.** Slide laterally past a protruding relief with an inward-looking painted corridor. Compare the rendered view to a top-down diagram that connects physical ridges with the depth implied by the paint.
- **Check.** The camera rail changes projection, and the physical relief stands still. Turning off the paint retains relief geometry and removes the perspective cue conflict.

## 11.70 · Silhouette rotation ambiguity
- **Concept.** An orthographically projected silhouette can preserve its image when depth and rotation direction reverse together.
- **Interaction and visual.** Build an asymmetric rotating silhouette from two offset lobes and choose a perceived direction. A scrubber lets learners align successive frames. Reveal alternate wireframes with color-coded front and back lobes.
- **Check.** Mirroring depth and reversing yaw yield the same silhouette sequence under orthographic projection. A near-side marker distinguishes the two hypotheses without changing the motion clock.

## 11.71 · Anorthoscopic viewing
- **Concept.** A moving shape can be pieced together over time even when a slit exposes only one narrow slice at a time.
- **Interaction and visual.** Slide a cut-paper animal behind a stationary slit and select its shape from outlines. Drag the slit width to compare instantaneous evidence with a space–time ribbon assembled from recorded slices.
- **Check.** Pixels outside the opening remain masked. At known constant speed the ribbon maps slice time to the corresponding object coordinate. [Anorthoscopic viewing study](https://pubmed.ncbi.nlm.nih.gov/1454463/)

## 11.72 · Change blindness with a blank
- **Concept.** A blank interval removes the local visual transient that otherwise draws attention to a changed item.
- **Interaction and visual.** Inspect two versions of a tiny illustration, seek the changed item, and mark its location before revealing the scene diff. Compare direct transitions with a muted brief interstitial using separate matched trials.
- **Check.** The object change is identical between timing modes, and only the intervening frame differs. Timeout, reveal, and response time are reported separately.

## 11.73 · Impossible fork depth layer
- **Concept.** A contour can join different parts of a drawing in locally plausible ways that imply inconsistent depth globally.
- **Interaction and visual.** Trace each apparent prong on an isolated line plate. Toggle depth assignments feature by feature, then pull apart an exploded construction to see why the contour joins cannot all be ordinary 3D joints.
- **Check.** The contradiction marker appears only when the selected visible-side constraints require crossing or inconsistent layer order. Both diagrams share named contour segments.

## 11.74 · Sander parallelogram
- **Concept.** Opposing surrounding angles can bias the perceived length of two equal diagonals.
- **Interaction and visual.** Pivot the scaffold around two independently matchable diagonal lines. Use the detachment handle to lift the gold diagonals onto a neutral baseline for direct comparison.
- **Check.** Scaffold rotation preserves the two device-space lengths. The detached ruler reveals the ratio chosen by the learner.

## 11.75 · Craik–O’Brien gradient ramp
- **Concept.** The impact of an edge ramp on apparent surface brightness depends on its profile and visual context.
- **Interaction and visual.** Paint the paired ramp slopes with a control-point editor and place a separate uniform chip to match each apparent half. Compare exponential and linear profiles with the same edge amplitude beside a live luminance section.
- **Check.** Hold the distant plateaus and seam extrema equal across profile presets. The exported curve samples document differences in width or slope. [Craik–O’Brien–Cornsweet research](https://pmc.ncbi.nlm.nih.gov/articles/PMC7297846/)

## 11.76 · Chromostereopsis
- **Concept.** Retinal image displacement can depend on wavelength and eye optics, making some color pairings appear to occupy different depths.
- **Interaction and visual.** Exchange red and blue shapes between matched positions on a common dark ground and report which appears nearer, if either. Reveal a separate schematic with adjustable wavelength-dependent left and right image shifts.
- **Check.** Both displayed shapes occupy the same plane. The schematic disparity goes to zero when chromatic displacement is disabled. Report the viewer response separately from the illustrative optics.

## 11.77 · Size constancy corridor
- **Concept.** Perspective context can make equal retinal sizes suggest different physical sizes when objects appear at different distances.
- **Interaction and visual.** Carry one 2D silhouette down a corridor and choose whether to lock its image height or its world height. Open a side-view blueprint showing eye height, reference distances, and measured image sizes.
- **Check.** The screen-locked objects have the same pixel height. In world-size mode, the pinhole projection varies inversely with camera depth.

## 11.78 · Spinning dancer cue study
- **Concept.** A flat human silhouette can support either spin direction when near and far limbs are ambiguous.
- **Interaction and visual.** Scrub an original procedural dancer silhouette one quarter-turn at a time. Toggle one of two subtly shaded ankles to indicate which limb passes in front, then mark the perceived rotation direction.
- **Check.** Cue toggles preserve the underlying limb animations and silhouettes before the overlay. Switching ankle cues changes only the visible near-limb marking.

## 11.79 · Reverse-phi sequence
- **Concept.** Reversing contrast polarity during displacement can bias apparent movement opposite to the physical translation.
- **Interaction and visual.** Step through a small low-contrast dot field in an opt-in frame player. Toggle polarity inversion and compare the same-polarity nearest-neighbor links in a motion filmstrip. Offer frame-by-frame inspection without playback.
- **Check.** Actual coordinates advance by the same signed displacement in both conditions. Contrast inversion changes the sign of each dot’s offset from its common background. [Reverse-phi motion study](https://www.sciencedirect.com/science/article/pii/S0042698908004434)

## 11.80 · Inattentional search
- **Concept.** Engagement with a task can reduce awareness of an unexpected event in the same display.
- **Interaction and visual.** Sort or count tokens in one designated color while a single neutral token changes shape during some short trials. Ask about the extra event after the task and reveal its timestamp on a replay strip.
- **Check.** A seeded schedule balances event-present and absent trials, with separate count and event-detection scores. Prior disclosure changes the task from inattentional observation to divided-attention comparison.

## 11.81 · Perspective room miniature
- **Concept.** Changing camera position and focal length can keep one object near the same image size while changing relative depth cues across a scene.
- **Interaction and visual.** Reframe a furnished 3D room with a coupled dolly–focal-length handle, keeping the foreground chair fitted to a fixed outline. Compare how a second chair and the door frame shift in the live camera view.
- **Check.** The targeted chair’s image height stays fixed throughout the linked control. Background edge convergence and foreground-to-background scale ratio change with distance.

## 11.82 · Orbison grid warping
- **Concept.** A contextual angular field can make a geometrically regular figure appear warped.
- **Interaction and visual.** Drag the corners of a translucent quadrilateral to make it appear square over a fan or expanding-square surround. Flip between the fit and a construction diagram with measured side lengths and angles.
- **Check.** The reference square has equal side lengths and right angles regardless of the selected context. The learner’s fitted shape and physical reference are preserved separately.

## 11.83 · Adelson snake illusion
- **Concept.** Identical patches can look different when nearby tonal regions suggest different illumination or transparency.
- **Interaction and visual.** Turn a ribbon control to alternate folded-looking and flattened contexts around two identical patches. Unfold each neighborhood into a tonal swatch diagram and sample the marked patch centers.
- **Check.** The target pixel values remain equal through the cue changes. Only the surrounding tones and junction shapes change. [Adelson’s lightness review](https://www.cns.nyu.edu/csh/csh04/Articles/Adelson-00.pdf)

## 11.84 · Color opponent axes
- **Concept.** Differences between cone responses can be represented with opponent color coordinates and a separate luminance-like component.
- **Interaction and visual.** Drag a swatch in a two-axis opponent plane alongside a movable luminance slice. The linked color chip shows feasible colors and a boundary marks combinations that exceed the display gamut.
- **Check.** Zero chromatic opponent offsets lie on the model’s neutral axis. Use a documented forward and inverse transform and distinguish display clipping from physiological opponency.

## 11.85 · Binocular rivalry concept
- **Concept.** Competing inputs to the two eyes can produce alternating or mixed percepts instead of a stable combination.
- **Interaction and visual.** Drag contrast weights on two differently oriented gratings. A labeled split display shows the two inputs, a physical mixture for comparison, and a qualitative dominance schedule the learner can explore. Offer a separately identified dichoptic mode only where viewing hardware can genuinely separate the channels.
- **Check.** Eye images retain distinct orientation and adjustable contrast. The ordinary display labels the schedule as a model and makes no claim about a learner’s eye dominance.

## 11.86 · Figure–ground reversal
- **Concept.** The visual system can assign a shared border to either side depending on enclosure, area, or convexity cues.
- **Interaction and visual.** Change one side’s border attachment without moving the central contour. Toggle competing ownership annotations on a two-tone print and record which side appears figural before the reveal.
- **Check.** The tested central contour stays identical through surround changes. The local response log allows either choice or an undecided response.

## 11.87 · Wheel aliasing
- **Concept.** Discrete image sampling can make a physically forward-turning wheel appear stationary or reversed.
- **Interaction and visual.** Tune a sampling clock beside a procedurally rendered spoked wheel. Scrub two captured frames and connect the nearest matching spokes before revealing continuous and sampled angular displacement.
- **Check.** For equally spaced spokes the observed step is the physical frame step modulo the spoke pitch, wrapped into half a pitch on either side of zero. An exact pitch multiple yields identical frames.

## 11.88 · Visual search set size
- **Concept.** Detection of a unique simple feature and search for a feature conjunction can respond differently to distractor count.
- **Interaction and visual.** Select a single-feature or conjunction trial, then enlarge the set on a balanced 2D search board. Tap the target or choose absent and compare an individual scatter of correct-trial reaction times.
- **Check.** Seeded trials balance presence, location, and display density conditions. The plot uses observed response times and never fills in a theoretical performance slope.

## 11.89 · View-specific sculpture alignment
- **Concept.** Pieces separated in 3D can project into a single continuous symbol from one viewpoint.
- **Interaction and visual.** Drag three sculptural layers along their individual depth tracks to fit a ghosted camera outline. Inspect the resulting symbol from both the fitting view and a freely orbitable construction view.
- **Check.** Compute edge-registration error in target image coordinates. A good fit at the specified camera can coexist with substantial nearest-edge separation in world coordinates.

## 11.90 · Titchener circles
- **Concept.** Surrounding circular inducers can bias the apparent size of a central disk.
- **Interaction and visual.** Keep the target disks fixed and adjust inducer size or ring spacing independently. Place a detached matching disk on a neutral card to compare target sizes without their surrounds.
- **Check.** Both target radii are physically equal in the base trial. Inducers preserve a non-overlapping gap at all permitted size and spacing combinations.

## 11.91 · Glare from radial gradients
- **Concept.** Gradients radiating from a bright center can imply a luminous source even when its peak pixel is no brighter than a flat reference.
- **Interaction and visual.** Replace smooth halo “rays” with ramps of opposite polarity or equal mean brightness. Sample from the center through the halo and choose which of two static disks looks more luminous.
- **Check.** Peak central color remains equal across renderings. Log the chosen ramp polarity and actual sampled gradient separately from glare perception.

## 11.92 · Perceived saturation along surrounds
- **Concept.** The same target color can appear more or less saturated against surrounds with different chromatic contrast.
- **Interaction and visual.** Slide identical test chips along a perimeter with four different chromatic surrounds. Match the appearance using a neutral-backed chip while a pin identifies the shared physical target color.
- **Check.** Sample the test interiors throughout the drag and confirm the target triplet stays fixed. Record matching choices separately and report out-of-gamut attempts.

## 11.93 · Pulfrich delay demonstration
- **Concept.** A time offset between the two eyes’ views of a moving point can be interpreted as changing disparity and apparent depth.
- **Interaction and visual.** Sweep a pendulum motion in a split left/right signal view, then delay one channel. A rotatable schematic overlays the physical straight-depth trajectory with the depth inferred from the modeled disparity.
- **Check.** Equal channel timing produces zero time-induced disparity. Swapping the delayed channel reverses the sign for the same pendulum phase. The ordinary screen diagram represents the mechanism without claiming to apply a physical eye delay. [Pulfrich effect analysis](https://www.jstage.jst.go.jp/article/itej1978/50/9/50_9_1277/_article/-char/en)

## 11.94 · Bistable plaid motion
- **Concept.** Two moving gratings can appear to slide separately or move as one pattern depending on intersection and segmentation cues.
- **Interaction and visual.** Tune the intersection contrast from transparent-looking to opaque-looking while keeping grating speeds fixed. Alternate between unlabeled trials and decomposition into two split grating views.
- **Check.** Grating phases and orientations persist when only intersection appearance changes. Responses permit coherent, sliding, or ambiguous readings. [Plaid motion research](https://journals.sagepub.com/doi/10.1068/p221155)

## 11.95 · Plaid aperture problem
- **Concept.** Motion normal to one grating constrains only one component of velocity. A second nonparallel grating can constrain a unique pattern velocity.
- **Interaction and visual.** Drag candidate motion arrows along the first grating’s velocity constraint. Add a second grating and rotate its orientation until the two constraint lines cross or become nearly parallel on a linked velocity diagram.
- **Check.** For a nonparallel pair the chosen intersection reproduces both measured normal speeds. Flag parallel constraints as underdetermined or inconsistent. [Plaid motion theory](https://sites.socsci.uci.edu/~whipl/staff/sperling/PDFs/Sperling_et_al_Plaid_Motion_Theory_PsychRev_2019.pdf)

## 11.96 · Tilt aftereffect
- **Concept.** After exposure to an oriented pattern, a near-vertical test pattern may appear tilted in the opposite direction.
- **Interaction and visual.** Choose left or right adaptation, inspect a static grating briefly, then tune a separate test grating until it looks upright. Compare that match with a baseline trial from the same screen location.
- **Check.** Physical zero on the grating control is vertical in both trials. Report the observer’s signed adjustment and display geometry before drawing conclusions.

## 11.97 · Reversible tunnel
- **Concept.** A nested sequence of outlines can be organized as receding or protruding when the drawing supplies no unambiguous depth order.
- **Interaction and visual.** Drag a single highlight around a 2D wireframe tunnel. Toggle an occlusion cue and compare the same view with two small 3D depth hypotheses in a side inspection pane.
- **Check.** Both 3D hypotheses reproject to the same nested outlines in the alignment view. Their near and far sequence is reversed in the side inspection.

## 11.98 · Müller-Lyer depth cue removal
- **Concept.** End fins can bias judgments of line length. One useful comparison removes the geometric context while retaining the judgment.
- **Interaction and visual.** Match the perceived lengths of finned lines first, then progressively detach the fins and slide the lines onto the same baseline. Expose the endpoints and saved initial match only after testing both cue conditions.
- **Check.** Fins never alter the physical shaft endpoints. Compare the two observed match ratios without implying that a single perspective explanation settles the illusion.

## 11.99 · Brightness constancy with scene context
- **Concept.** Surrounding surfaces and illumination boundaries can influence inferred surface reflectance and perceived brightness in different ways.
- **Interaction and visual.** Move a test patch under a modeled skylight or shadow and match it on a separate fixed-light card. Compare rendered intensity and modeled reflectance using two linked maps and an illumination-reveal toggle.
- **Check.** Under the simple diffuse model the fixed material changes rendered intensity as illumination varies. Keep the raw pixel, model reflectance, and learner’s brightness match as separate values.

## 11.100 · Two-color checker adaptation
- **Concept.** Prolonged viewing of two alternating colors can bias subsequent perception on corresponding regions of an otherwise neutral checker.
- **Interaction and visual.** Pick one of two muted checker inducer palettes and run a short opt-in adaptation trial. Mark the perceived tint of two neutral test cells or select no visible difference. Offer a side-by-side static explanation of inducer and target.
- **Check.** All target interiors have the same actual neutral value. Swapping the inducer colors flips their spatial arrangement while the reveal stays identical.

## cross.11 · Build a View-Dependent Installation
- **Concept.** A physical installation can meet a projection constraint from one viewing position and read as separate objects from other positions.
- **Interaction and visual.** Arrange modular panels and beams at different depths to match an original projected emblem. Use a 3D fabrication view, a surface-clearance section, and a live visitor-camera cone that shows where the emblem remains legible.
- **Check.** Evaluate registration error within a declared viewing window and test mesh overlap and minimum clearances separately. Export piece positions and the camera frame used for verification.

