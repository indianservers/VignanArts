# Workcell clearance, attitude, coverage, and latency

| Concept | Action and visualization | What to verify |
| --- | --- | --- |
| 16.75 Collision avoidance in a shared workcell | Move the second departure on a schedule and scrub two crossing tool paths. Apply the wait strategy and compare signed clearance in the plan. | Simultaneous crossings bring the centers together. A sufficiently delayed departure makes the tools clear throughout both paths. |
| 16.77 Drone attitude dynamics | Apply a simulated torque pulse, compare open pivot and feedback, and inspect the thrust imbalance in 3D. | With zero pulse and open loop the pivot stays still. The same nonzero pulse causes distinct open-loop and feedback responses. |
| 16.78 Coverage path planning | Change the sweep direction, lane spacing, and tool radius. Scrub a coverage map with missed cells and overlap. | All transit steps avoid blocked centers. Unit lane spacing covers every free cell when the full route completes. |
| 16.79 Command latency effects | Delay a step command. Scrub the carriage position and the two traces for newest and applied velocity commands. | Both command traces agree at zero delay. With delay, the applied trace is a shifted copy, with zero initial history. |
