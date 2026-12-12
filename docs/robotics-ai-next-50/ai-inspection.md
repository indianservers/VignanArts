# Gradient flow, validation, attribution, and planning

| Concept | Action and visualization | What to verify |
| --- | --- | --- |
| 17.37 Residual connections | Inspect gradient magnitude after each scalar block. Swap between the total product and the per-block amplification. | A branch derivative of zero kills the plain-chain gradient. Its identity-shortcut counterpart remains one. |
| 17.38 Partial dependence curves | Drag a feature probe through a set of individual response curves and their shared mean. Increase the interaction between the two features. | The gold curve is the mean of the displayed individual responses at every probe position. |
| 17.39 Policy iteration | Step through policy evaluation and improvement. Inspect a heat map of evaluated returns and arrows for the improved actions. | Evaluation holds the previous policy fixed. Improvements stop changing actions once the selected policy stabilizes. |
| 17.40 Train validation test splits | Shuffle a cohort into three lanes. Compare thresholds on validation before revealing the test result. | Each row ID belongs to one partition. The test lane has no effect on the fitted midpoint or validation accuracy. |
| 17.41 Support vector margins | Rotate and shift a separating line. Check the nearest signed-distance witnesses on both sides. | Moving a centered vertical separator away from the symmetry axis shrinks its minimum signed margin. |
| 17.42 UMAP neighborhood continuity concept | Change the neighbor count, advance a small fuzzy-graph embedding, and track one point in both views. | Input memberships are symmetric after fuzzy union. Report retention by comparing the original 3D nearest-neighbor identities with the embedded ones. |
| 17.43 Max and average pooling | Sweep a pooling window across a feature map and compare both output maps. | The maximum is at least the mean in every window. Increasing stride reduces or preserves the number of outputs. |
| 17.44 Occlusion sensitivity in a classifier | Move a mask across a synthetic glyph. Increase the model weight on its corner cue and inspect where masking changes the score. | The heat tile for the selected mask equals the difference between its original and masked class scores. |
| 17.45 Value iteration | Advance synchronous Bellman sweeps. Inspect a state’s action backups beside a maze heat map. | The selected state value equals the largest action backup from the previous sweep for nonterminal states. |

The partial dependence view follows the distinction between averaged and individual response curves. [Partial dependence and individual conditional expectation](https://scikit-learn.org/stable/modules/partial_dependence.html)

The planning labs use the policy improvement and Bellman optimality updates. [Sutton and Barto, Reinforcement Learning](https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf#page=114)

The UMAP concept uses fuzzy graph weights and a small full-batch embedding. [Sainburg, McInnes, and Gentner](https://arxiv.org/abs/2009.12981)
