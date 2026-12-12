# Illusion and Robotics Studio · the next 50

The selected entries follow the Upcoming catalogue from 11.88 Visual search set size through 16.59 Waypoint following with pure pursuit. This completes the studio-specific Illusion list and adds 39 Robotics demos. The pages below give the activity, visualization, and a measurable check for each concept.

| Demos | Activity and verification guide |
| --- | --- |
| 11 Illusion labs | [Attention, motion, color, and viewpoint](illusion.md) |
| 13 Robotics labs | [Mapping, estimation, grip, drive, and planning](foundations.md) |
| 13 Robotics labs | [Link geometry, calibration, gait, and control](mechanics.md) |
| 13 Robotics labs | [Workspace limits, stability, and motion](motion.md) |

Nine rotatable views share model geometry with the 2D scenes. In Illusion Studio they show the sculpture, the Pulfrich ray model, and the tunnel. In Robotics Studio they show DH frames, tag pose, collision witnesses, SCARA reach, the delta manipulator, and the two attitude estimates from the inertial integration experiment.

Build locally with `npm run build:studio -- illusion robotics portal`. Run `node tests/illusion-robotics-concept-batch-browser.mjs` to check the batch against the generated catalogue and production builds.
