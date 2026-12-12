# AI models, training, and interpretation

| Concept | Activity and visual | What to verify |
| --- | --- | --- |
| 17.46 K-fold cross-validation | Scrub the held-out points around a sample ring. The regression view refits on the remaining rows and a folded score strip compares holdout losses. | Five folds of 20 rows train on 16 and validate on four. Every ID is held out exactly once. |
| 17.47 Kernel decision functions | Resize the support influence and drag the query across the signed field. Read each contribution as a separate bar. | In the mirrored-pair preset the query on the vertical midline receives equal and opposite contributions. |
| 17.48 Autoencoder latent interpolation | Move two latent anchors and scrub the decoded morph. Compare it with a direct pixel blend. | At either endpoint the decoded and blended images agree exactly. The decoder is handcrafted. |
| 17.49 Vision transformer patch embedding | Select a patch, follow its pixels into a token vector, and change how much positional information is added. | An 8×8 image contains 16 nonoverlapping 2×2 patches. A constant image has the same content channels in every patch. |
| 17.50 Dataset shift metrics | Shift the target population and compare histograms or cumulative distributions. | Identical samples have KS distance zero. Strictly separated populations have distance one. |
| 17.51 Monte Carlo return estimator | Reveal complete rollouts, checking the running mean against an exact expectation. | Three-step episodes pay zero or two on the last step. With no discount and success probability one half, the expected return is one. |
| 17.52 Early stopping | Add patience, scrub validation and training losses, and inspect the restored checkpoint. | The chosen checkpoint is the lowest validation loss in the observed run before patience expires. |
| 17.54 Nonnegative matrix factorization | Mix two additive basis tiles and read the resulting target residual. | Matching the two gains of the fixed basis yields zero reconstruction error. |
| 17.55 Positional encoding waves | Drag a position cursor along a wave bank and compare full encodings across a fixed offset. | Each sine–cosine pair has unit squared norm. The dot product depends only on the offset. |
| 17.56 Fairness across groups in toy data | Drag two synthetic group cutoffs and compare selection fractions with the true-positive rates. | The default cutoffs select four of ten rows in both groups. They select four of four actual positives in A and four of eight in B. |
| 17.57 Reward shaping pitfalls | Change the bonus on a replayed circuit and compare its discounted return with a goal path. | A large repeatable bonus makes the shaped objective favor the loop while the original objective still favors reaching the goal. |
| 17.58 Loss surfaces | Drag the starting point across contour bands, vary the step size, and orbit the same loss surface and path in 3D. | A low-rate step from the default point reduces the computed objective. Both views use the same objective and path samples. |
| 17.59 Quantile regression | Move the quantile and selected observation, then perturb the fitted location and watch the residual loss. | At the 0.8 quantile, underpredicting by two costs 1.6 and overpredicting by two costs 0.4. |
| 17.60 Anomaly scores | Drag the probe between a circular raw-distance guide and a covariance-normalized ellipse. | Points on the reference ellipse have a normalized distance of one, independent of its rotation. |
| 17.61 Tokenization by byte-pair merges | Advance the merge step and inspect the resulting word cards and frequency ledger. | A pass replaces nonoverlapping occurrences only. Pairs cannot cross word boundaries. |
| 17.62 Counterfactual perturbations | Move a point and freeze either coordinate while tracing its closest boundary edit. | For the origin and boundary x + y = 1, the minimum edit is (0.5, 0.5) with both coordinates free and (0, 1) with x frozen. |
