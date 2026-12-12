# AI Studio · Upcoming lab designs

Use deterministic synthetic records and show the selected example alongside the measured quantity. Keep raw inputs fixed when a comparison changes only a model setting. Reserve 3D for experiments where the third axis carries data, such as the parameter-space loss surface. All drag controls have keyboard equivalents. Display data, equations, and assumptions locally alongside the scene.

## 17.3 · Principal Component Analysis

- **Concept.** Centered PCA chooses orthogonal directions in decreasing order of projected variance.
- **Interaction and view.** Rotate a candidate axis across a tilted point cloud. Orthogonal drop lines land on a live one-dimensional strip. Pin a point to see its reconstructed location and compare with the computed leading eigenvector.
- **Check.** For centered samples (±2, 0), (0, ±1) and covariance divided by 4, the horizontal projection retains 80% of total variance. Axis reversal preserves variance and reconstruction.

## 17.5 · Decision Trees

- **Concept.** A split lowers weighted impurity when it separates labels. Multiple splits partition feature space into rectangular leaves.
- **Interaction and view.** Drag one split fence through a labeled two-feature field. Open a resulting leaf to move a second fence there. A linked tree shows only the nodes that change and the class counts that flow into them.
- **Check.** Splitting a balanced binary root into two nonempty pure leaves reduces Gini impurity from 0.5 to 0. Candidate thresholds cannot create empty child nodes.

## 17.7 · Convolution Filters

- **Concept.** A local weighted sum can smooth a patch or respond to intensity gradients.
- **Interaction and view.** Drag a 3×3 stencil over a grayscale synthetic print. Kernel coefficients light their matching pixels and appear as signed contributions under the selected output pixel. Compare the raw signed edge map with its magnitude.
- **Check.** A normalized box kernel returns 0.6 on a constant 0.6 interior patch. A zero-sum edge kernel returns zero there. Label the implementation cross-correlation if it does not flip the stencil.

## 17.12 · Hierarchical clustering dendrogram

- **Concept.** Agglomeration merges the currently closest groups according to the linkage rule.
- **Interaction and view.** Pull a cut line down a dendrogram and watch linked point markers change memberships. Switch single and complete linkage while holding the same coordinates and leaf IDs.
- **Check.** For one-dimensional points at 0, 1, 4, single-link merge heights are 1 and 3. Complete-link heights are 1 and 4. Use a consistent tie rule and cuts strictly between events in the fixture.

## 17.13 · Recurrent state unrolling

- **Concept.** A recurrent cell reuses weights and carries information forward through its hidden state.
- **Interaction and view.** Inject a pulse at one time card on an unfolded strip. Follow the common weight badge across the cells while a trace below shows what remains after several zero inputs.
- **Check.** With initial state zero, pulse input 1 and linear recurrence hₜ = xₜ + 0.5hₜ₋₁, states are 1, 0.5, 0.25 and 0.125. Label the no-activation preset explicitly.

## 17.14 · Confusion matrix by threshold

- **Concept.** A score cutoff changes predicted labels and redistributes the four possible outcomes.
- **Interaction and view.** Drag a vertical cutoff across score tokens on separate actual-positive and actual-negative rails. Each token’s connector leads to its matrix cell. Focus a cell to reveal its specimens.
- **Check.** For positives 0.9 and 0.6, negatives 0.7 and 0.2, and rule score ≥ cutoff, cutoff 0.65 gives one count in each cell. Every specimen belongs to one cell.

## 17.15 · Multi-armed bandit exploration

- **Concept.** Pulling a less-tested arm can improve its estimate at the cost of foregoing a currently preferred choice.
- **Interaction and view.** Set a pull budget and make the first few choices manually. Compare the resulting reward ledger with a seeded exploration policy replay. Each arm has its own sample history and true-mean reference available on reveal.
- **Check.** In a deterministic preset with rewards 0 and 1, one forced pull per arm followed by greedy choice sends all remaining pulls to the arm with reward 1. Use identical per-arm draw streams in comparisons.

## 17.16 · Linear classifier geometry

- **Concept.** A weight vector sets the boundary normal and a bias offsets the boundary.
- **Interaction and view.** Rotate a normal arrow and slide a boundary ruler. Drag a specimen across the line and read its signed geometric distance and class.
- **Check.** With w = (3, 4) and b = 0, point (1, 0) lies 0.6 units on the positive side. Scaling both w and b by two leaves normalized distance unchanged.

## 17.17 · Naive Bayes toy corpus

- **Concept.** A multinomial text classifier adds log class priors and log token likelihoods under a conditional-independence assumption.
- **Interaction and view.** Move word chips into a toy document tray. Evidence bars stack separately for two classes, with a prior block shown apart from token contributions. Adjust smoothing and inspect a token unseen in one class.
- **Check.** With vocabulary size two, class token counts (2, 0) and Laplace smoothing one, token probabilities are 3/4 and 1/4. State the tie and repeated-token rules.

## 17.18 · DBSCAN neighborhood radius

- **Concept.** Density reachability connects core points through overlapping neighborhoods, with some points labeled as border or noise.
- **Interaction and view.** Expand a ring around a pinned point, then lock the same radius for all points. Highlight the core-to-core paths that join a crescent and reveal border points one neighborhood at a time.
- **Check.** With points at 0, 0.1, 0.2, 1.0, radius 0.11 and minimum neighbors two including self, the first three form one cluster and the last remains noise.

## 17.19 · Vanishing gradients

- **Concept.** Backpropagation multiplies local derivatives, so repeated magnitudes below one suppress an upstream gradient.
- **Interaction and view.** Open a folded stack of scalar layers and probe a chosen depth. Compare linear-height arrows with the same derivatives on a log-magnitude strip, keeping the output gradient fixed.
- **Check.** Eight local derivatives of 0.5 yield an input-gradient magnitude of 1/256 for unit output gradient. A local derivative of zero gives exact zero upstream and a dedicated zero glyph.

## 17.20 · ROC curve construction

- **Concept.** An ROC curve traces true-positive versus false-positive rates over thresholds.
- **Interaction and view.** Sweep a gate down a single ranked score ladder. Reveal the horizontal and vertical segments as negative and positive examples pass the gate, and mark tied score blocks together.
- **Check.** With ordered labels positive, negative, positive, negative from highest to lowest, AUC is 0.75. Thresholds beyond both ends produce (0, 0) and (1, 1). Use half credit for positive-negative ties.

## 17.22 · Feature scaling effects

- **Concept.** Relative feature units alter distances in models that use Euclidean neighborhoods.
- **Interaction and view.** Stretch the horizontal unit ruler while sample coordinates stay visible in original units. A query’s metric ball appears as an ellipse in the original plane, and linked nearest-neighbor ranks can swap.
- **Check.** For query (0, 0) and candidates (1, 0), (0, 2), horizontal scaling from one to three changes the nearest neighbor from the first to the second.

## 17.23 · Gaussian discriminant analysis

- **Concept.** Gaussian class likelihoods combine means, covariances, and priors. A shared covariance yields a linear log-odds boundary.
- **Interaction and view.** Resize a class covariance ellipse with shape handles. Probe any coordinate to compare contributions from distance and normalization, then link the ellipses to impose shared covariance.
- **Check.** Means (−1, 0), (1, 0), identity covariances, and equal priors put the boundary at x = 0. Constrain eigenvalues away from zero.

## 17.24 · Gaussian mixture EM

- **Concept.** EM alternates fractional component memberships and parameter estimates using those memberships.
- **Interaction and view.** Place two initial centers on one synthetic point field, then alternate E and M steps. Each point has a split-color responsibility ring, and the next contour positions appear only after the M step.
- **Check.** Responsibilities sum to one per point. Observed-data log likelihood is nondecreasing for the unregularized fixed-variance teaching preset. Use stable log-sum-exp.

## 17.25 · Batch normalization statistics

- **Concept.** Training uses batch moments, while inference uses stored moments. Epsilon stabilizes normalization.
- **Interaction and view.** Move one outlying activation among a small tray of activation beads. A second tray shows normalized positions with training moments and a pinned inference snapshot side by side.
- **Check.** Values 1, 3, 5 normalize to mean zero, and population variance becomes (8/3)/(8/3 + ε) before affine scale and shift. Constant inputs normalize to zero with ε > 0.

## 17.26 · Precision–recall tradeoff

- **Concept.** A ranked prefix trades retrieval coverage against the proportion of selected items that are relevant.
- **Interaction and view.** Widen a search-results selection bracket down a relevance-ranked strip. Plot precision and recall as linked coordinates and show baseline prevalence when labels remain fixed but added negatives change the corpus.
- **Check.** With positive, negative, positive, negative in that order, selecting the first three yields precision 2/3 and recall 1. Mark precision undefined for empty selection and state the plotting convention.

## 17.27 · Temporal difference targets

- **Concept.** A one-step TD target combines immediate reward and a discounted estimate at the successor.
- **Interaction and view.** Select an edge in a three-state path. Assemble the target from colored reward and successor-value blocks, then scrub the current estimate toward the composed target.
- **Check.** With current value 2, reward 1, successor value 5, discount 0.8 and step size 0.25, the target is 5 and the updated estimate is 2.75. Terminal successors contribute zero.

## 17.28 · Regularization paths

- **Concept.** Penalty strength changes which coefficients a fit can afford and how much data error it accepts.
- **Interaction and view.** Drag a penalty gate across a coefficient braid. Pin a coefficient to see its contribution to held-out error as the selected solution shrinks toward zero.
- **Check.** For standardized orthonormal features and objective half squared error plus λ times the L1 norm, an unpenalized coefficient 2 becomes 1.5 at λ = 0.5 and zero at λ = 2.

## 17.29 · Random forest votes

- **Concept.** Bagging and feature subsampling diversify trees whose outputs are aggregated.
- **Interaction and view.** Drag a query through an orchard of five tiny trees and follow its highlighted decision path in each crown. The final leaf tiles slide onto a vote scale while one tree’s training selections can be inspected.
- **Check.** Hard voting from labels [1, 1, 0, 1, 0] yields three positive votes of five and predicts class 1. Distinguish vote fraction from calibrated probability.

## 17.30 · Spectral clustering similarity

- **Concept.** A similarity graph can separate curved groups based on connections along each group.
- **Interaction and view.** Tune the neighbor bandwidth in a pair of crescents. Inspect edge weights, then brush coordinates in the Laplacian embedding to see the same points back in input space.
- **Check.** A graph with two exactly disconnected nonempty components has two zero eigenvalues for its unnormalized Laplacian. Display unnormalized rather than mixing graph conventions.

## 17.31 · Dropout ensemble intuition

- **Concept.** Dropout samples subnetworks during training and inverted scaling preserves the expected preactivation.
- **Interaction and view.** Step through a mask deck above a small network. Disabled units retract their edges, while a running distribution compares sampled outputs against the no-mask linear reference.
- **Check.** Exhaustively enumerated masks with keep probability 0.5 and factor 2 preserve the original activation in expectation before any nonlinearity. Bound keep probability away from zero.

## 17.32 · Permutation importance

- **Concept.** Feature shuffling estimates how much a fixed fitted model relies on a feature in a given dataset.
- **Interaction and view.** Unlock one feature column and shuffle its cards vertically without moving the labels. Compare original and permuted error, then repeat with paired correlated features.
- **Check.** Shuffling a feature a fitted model never reads must leave every prediction unchanged. Use held-out synthetic records and an explicit seed.

## 17.33 · Discount factor and horizon

- **Concept.** Discounting changes the relative value of rewards delivered at different times.
- **Interaction and view.** Move delayed reward tiles farther along a branching timeline and tilt a return balance between competing paths. View reward height and discounted height as separately labeled marks.
- **Check.** An immediate 2 and a 4 delivered two steps later tie at γ = √0.5. At γ = 0 only rewards at step zero count.

## 17.34 · Bias variance decomposition

- **Concept.** Expected squared prediction error decomposes into squared bias, prediction variance, and irreducible noise under an independent zero-mean noise model.
- **Interaction and view.** Turn a model-complexity dial and replay a seeded stack of training samples. The model traces form a prediction envelope. A probe reads the three quantities at a fixed x coordinate.
- **Check.** If the toy ensemble gives predictions 1 and 3 with equal probability and truth 2, squared bias is zero and ensemble variance is one. Independent test noise of variance 0.25 raises expected squared error to 1.25.

## 17.35 · Boosted stump sequence

- **Concept.** Gradient boosting for squared loss adds weak learners trained on residuals.
- **Interaction and view.** Add a stump with a single step button. A residual rail shows the errors for that round, and stacked rectangular increments show how earlier learners still contribute.
- **Check.** For constant initial prediction 0, labels [2, 4], a stump giving exact residuals, and shrinkage 0.5, first predictions [1, 2] reduce squared error by a factor of four.

## 17.36 · t-SNE embedding intuition

- **Concept.** t-SNE adjusts a low-dimensional layout to preserve local pairwise probabilities. Distances between displayed groups can be unstable.
- **Interaction and view.** Pin a source point and compare its source probability links with those in a live or precomputed seeded embedding as perplexity changes. A swap between seed cards exposes global rearrangements.
- **Check.** Each symmetrized joint matrix has a zero diagonal and sums to one. Perplexity stays below sample count. Show a deterministic small exact optimization and report final KL divergence.

## 17.37 · Residual connections

- **Concept.** A residual block adds an identity signal path to a learned branch.
- **Interaction and view.** Toggle a bypass bridge and shrink the branch weight stamps to zero. Follow the same input through the blocks, comparing the output trace and local derivative readouts.
- **Check.** Four scalar blocks with F(x) = 0 and F′(x) = 0 yield output x and gradient 1 with identity skips, and zero from the first block when skips are removed.

## 17.38 · Partial dependence curves

- **Concept.** Partial dependence averages predictions after replacing a feature with a common value across records.
- **Interaction and view.** Pull a value comb through the chosen feature column, holding each row’s other values. Individual prediction traces meet a moving average marker. An occupancy strip reveals low-support combinations.
- **Check.** For f(x, z) = 2x + 3z and mean z = 1, partial dependence is 2x + 3. Explain that replacement can generate combinations outside the observed support.

## 17.39 · Policy iteration

- **Concept.** Policy iteration evaluates a policy, then improves decisions using those values.
- **Interaction and view.** Draw an initial one-way path through a tiny deterministic map. Alternate Evaluate and Improve controls and see action glyphs change only after improvement.
- **Check.** For γ = 0.5, immediate reward 1 into a terminal state beats a two-step reward 1 with zero reward on the first edge. Compare final policy values with exhaustive enumeration over the fixture.

## 17.40 · Train validation test splits

- **Concept.** Training estimates parameters, validation chooses a setup, and test estimates performance once the choice is fixed.
- **Interaction and view.** Sort groups of repeated synthetic measurements into sealed drawers. A timeline exposes when validation chooses polynomial degree and when a one-time test report becomes available.
- **Check.** Intersection size of sample IDs across splits is zero, and so is intersection size of group IDs in the grouped preset. Test data must play no part in selecting a degree.

## 17.41 · Support vector margins

- **Concept.** A hard-margin separator maximizes distance to the nearest constraints among separable points.
- **Interaction and view.** Move and rotate a three-line separator corridor, then snap it to the maximum-margin solution. The band edges illuminate the support points that prevent further widening.
- **Check.** Two points at x = −1 and x = 1 of opposite classes produce boundary x = 0 and full geometric margin 2. Disable the hard-margin certificate when constraints are infeasible.

## 17.42 · UMAP neighborhood continuity concept

- **Concept.** UMAP builds a fuzzy neighborhood graph and seeks a layout that preserves local connectivity.
- **Interaction and view.** Slide neighbor count on a sampled loop while a pinned point retains its incident links. Compare the link-strength stencil in input space and the computed or labeled precomputed embedding.
- **Check.** For the symmetrized fuzzy union, the edge between memberships 0.7 and 0.5 has weight 0.85 by a + b − ab. Bound weights to [0, 1]. An educational graph model may be used if labeled as such.

## 17.43 · Max and average pooling

- **Concept.** Pooling summarizes a neighborhood and loses within-window position information.
- **Interaction and view.** Move one bright pixel within a pooling window, then move it across the boundary. Compare max and mean outputs side by side, with the windows and stride shown on the input tile grid.
- **Check.** For a 2×2 window containing [0, 0, 0, 1], max is one and mean 0.25 for any permutation. Use valid windows and state whether any edge padding exists.

## 17.44 · Occlusion sensitivity in a classifier

- **Concept.** Replacing a localized input patch changes the score and reveals sensitivity to that replacement.
- **Interaction and view.** Sweep an opaque tile over a toy glyph classified by a fixed linear template. Compare baseline choices and align the active occlusion with a signed score-difference map.
- **Check.** Replacing a single pixel of value one and weight two with zero changes the pre-sigmoid logit by −2. Mark mapped score changes as sensitivities under that baseline.

## 17.45 · Value iteration

- **Concept.** A Bellman optimality backup updates a state's value using the best available successor estimate.
- **Interaction and view.** Step synchronous backups on a small reward map. Elevated value bars spread inward from the goal. Select a state to see the exact candidate action terms from the previous sweep.
- **Check.** With zero initialization and reward one on entry to the goal, one sweep gives immediate predecessors one and states two steps away zero. A second sweep propagates γ one additional step.

## 17.46 · K-fold cross-validation

- **Concept.** Each fold is held out once, and training for that fold excludes its examples.
- **Interaction and view.** Rotate a holdout window across an indexed ring of samples. The selected fold opens a prediction drawer with a per-fold score and an indicator for which rows were writable by the trainer.
- **Check.** With 20 samples and five equal folds, each fit trains on 16 and validates on four. Each ID is validated exactly once. Fit scaling inside each fold.

## 17.47 · Kernel decision functions

- **Concept.** Kernel similarities to weighted examples can define a nonlinear boundary in input space.
- **Interaction and view.** Resize the radial influence radius around support examples. Move a query through contour bands and reveal the signed contribution from each basis function.
- **Check.** Two oppositely weighted RBF supports at (−1, 0) and (1, 0) cancel on x = 0 at any positive shared bandwidth, with zero bias.

## 17.48 · Autoencoder latent interpolation

- **Concept.** A decoder maps a path in latent space back into the observation space.
- **Interaction and view.** Connect two latent anchor points with a scrubbable line and flip between endpoint and intermediate thumbnails. Pin the same endpoints in pixel space to compare direct blending.
- **Check.** At interpolation weights zero and one, the decoded images exactly match their respective anchor decodes. Use a deterministic trained miniature or clearly labeled handcrafted decoder.

## 17.49 · Vision transformer patch embedding

- **Concept.** Image patches form a token sequence after flattening and linear projection, followed by spatial information.
- **Interaction and view.** Pull a patch grid over a small synthetic image. Pick a tile to expand it into flattened channel cards, projected token values and a separately drawn position term.
- **Check.** An 8×8 grayscale image with nonoverlapping 2×2 patches produces 16 vectors of length four before projection. A constant image gives identical content embeddings before positions are added.

## 17.50 · Dataset shift metrics

- **Concept.** Comparing input distributions can flag drift even without labels.
- **Interaction and view.** Slide a target population along a feature rail. Switch from empirical histograms to cumulative overlays and inspect the largest separation marker used by the Kolmogorov–Smirnov statistic.
- **Check.** Identical empirical distributions have KS distance zero. Non-overlapping samples with the entire target strictly above the source have distance one. Hold the same fixed source sample throughout.

## 17.51 · Monte Carlo return estimator

- **Concept.** Monte Carlo state-value estimates average observed returns from complete sampled episodes.
- **Interaction and view.** Reveal complete rollout strips from the same start state and drag the episode budget outward. Compare the running sample average with an exact expectation marker.
- **Check.** In a one-step terminal environment with reward 0 or 2 at equal probability, the exact value is one. Manually choosing one sample of each makes the sample mean exactly one. Use independent seeded draws for stochastic mode.

## 17.52 · Early stopping

- **Concept.** A validation signal can select an earlier checkpoint even as training loss continues down.
- **Interaction and view.** Scrub a checkpoint reel and inspect the current model against two loss tapes. Set patience and place a bookmark on the best validation checkpoint before enabling test evaluation.
- **Check.** For validation losses [0.8, 0.6, 0.61, 0.65] and patience two with no minimum improvement threshold, stop after epoch four and restore epoch two.

## 17.54 · Nonnegative matrix factorization

- **Concept.** Additive nonnegative components approximate input data without signed cancellation.
- **Interaction and view.** Drag component gains for a selected synthetic tile. Stack the predicted component images over the reconstruction and blink its signed residual against the target.
- **Check.** Nonnegative factors [[1, 0], [0, 2]] and [[1, 1], [1, 0]] multiply to [[1, 1], [2, 0]]. A direct fixture produces zero reconstruction error, while learned factors are not assumed unique.

## 17.55 · Positional encoding waves

- **Concept.** Sinusoidal encodings pair sine and cosine waves at multiple scales to distinguish positions.
- **Interaction and view.** Drag a cursor between token positions on a wave stack. Each crossing fills a column of the position barcode. Shift both source and reference by the same offset and compare their dot product.
- **Check.** Position zero gives pairs (0, 1). Each sine–cosine pair has squared norm one at every position. For full pairs the dot product depends only on the offset.

## 17.56 · Fairness across groups in toy data

- **Concept.** Equal positive decision rates and equal true-positive rates describe different properties.
- **Interaction and view.** Tune two group cutoff handles on separate synthetic score rails. Compare selected proportions with the outcome-positive subset using stacked bars and raw denominators.
- **Check.** Two ten-record groups can each have four selections but differ in TPR. If group A has four actual positives and four are selected, and group B has eight actual positives and four are selected, TPRs are 1 and 0.5. Avoid real demographic claims.

## 17.57 · Reward shaping pitfalls

- **Concept.** A local bonus can encourage an unintended loop when it does not align with the original task.
- **Interaction and view.** Place a repeatable bonus tile into a toy navigation board and compare goal-reaching and looping rollouts. Two ledgers report original and modified returns separately.
- **Check.** At γ = 0.5, a repeatable reward of 1 per step has infinite-horizon return 2, exceeding a one-time immediate goal reward of 1. Mark the horizon assumptions and use a deterministic finite replay with a return estimate.

## 17.58 · Loss surfaces

- **Concept.** A loss over two parameters can have different curvature along different directions.
- **Interaction and view.** Orbit a 3D loss surface and drag a starting point in its linked contour map. Release it to compare gradient steps along the flat and steep coordinates. Keep an accessible contour-only view.
- **Check.** For loss x² + 4y², the gradient at (1, 1) is (2, 8). Learning rate 0.1 sends the first step to (0.8, 0.2) and reduces loss from 5 to 0.8.

## 17.59 · Quantile regression

- **Concept.** Pinball loss weights underprediction and overprediction asymmetrically.
- **Interaction and view.** Slide a target quantile ribbon through asymmetric response bands. Use a pinned observation to reveal which side of the current curve it lies on and its contribution to the fitted objective.
- **Check.** At τ = 0.8, underpredicting by two incurs 1.6 and overpredicting by two incurs 0.4. Use a location-only fixture with distinct ordered observations for transparent quantile selection.

## 17.60 · Anomaly scores

- **Concept.** A distance score is relative to a fitted reference distribution and chosen feature scaling.
- **Interaction and view.** Drag a probe through concentric reference ellipses. Rotate the background covariance while visually comparing Euclidean rings with covariance-normalized rings.
- **Check.** With mean zero and covariance diag(4, 1), points (2, 0) and (0, 1) both have Mahalanobis distance one. Require strictly positive eigenvalues.

## 17.61 · Tokenization by byte-pair merges

- **Concept.** Byte-pair merging greedily replaces a frequent adjacent symbol pair with a new symbol.
- **Interaction and view.** Tap the next merge in a tiny labeled corpus and see matching pairs snap together across word rows. Compare the updated frequency tally with the vocabulary strip.
- **Check.** In the isolated corpus of “abab”, the first merge “ab” replaces both nonoverlapping occurrences and leaves two symbols. Show deterministic tie rules and word boundary handling.

## 17.62 · Counterfactual perturbations

- **Concept.** A counterfactual is a change that crosses a model boundary under stated feasibility and distance rules.
- **Interaction and view.** Move a toy geometric record along allowed axes, then lock a feature. Concentric cost contours isolate the nearest achievable boundary point and expose unreachable regions.
- **Check.** For classifier boundary x + y = 1 from origin with Euclidean distance, the unconstrained nearest crossing is (0.5, 0.5). With x frozen at zero, it is (0, 1). Use an abstract geometric score and make no causal claim.

## 17.63 · Exploration schedules

- **Concept.** Exploration schedules allocate randomness differently over training time.
- **Interaction and view.** Draw exploration probability over a short timeline and release a shared set of random draws beneath it. Show which exploration decisions actually change and compare fixed versus decayed schedules.
- **Check.** At ε = 0 none of the draws explore. At ε = 1 all draws in [0, 1) do. For a fixed draw stream and pointwise larger schedule, the exploration set is a superset.

## 17.64 · Class imbalance thresholds

- **Concept.** At fixed conditional rates, changing prevalence changes predictive value and expected error counts.
- **Interaction and view.** Keep two class score distributions fixed while a prevalence lever changes the sizes of two populations. Move the decision threshold and compare the 1,000-record outcome mosaic at fixed false-positive and true-positive rates.
- **Check.** At 1% prevalence, TPR 0.8 and FPR 0.1 give eight true positives and 99 false positives per 1,000, or positive predictive value 8/107.

## 17.65 · Polynomial regression overfit

- **Concept.** A flexible polynomial can fit training noise while generalizing poorly.
- **Interaction and view.** Add polynomial terms one at a time over the same sparse synthetic samples. An expandable edge inset exposes extrapolation and a pinned test point shows its unchanged target as the fitted curve shifts.
- **Check.** A full-rank polynomial of degree n − 1 interpolates n distinct noisily labeled x coordinates. Show QR-based fitting over a bounded domain and report test error independently.

## 17.66 · Independent component analysis

- **Concept.** ICA can recover independent non-Gaussian sources from a linear mixture up to scaling and permutation.
- **Interaction and view.** Crossfade between two mixtures of generated triangle and pulse sources. Rotate the unmixing axes in a joint scatter panel and play or inspect the recovered signal traces.
- **Check.** An invertible fixture with mixing matrix [[1, 0.4], [0.2, 1]] followed by its inverse recovers the exact sources. Evaluate a learned result using absolute correlation with best permutation.

## 17.67 · Embedding similarity

- **Concept.** Cosine similarity compares direction, while Euclidean distance also reflects vector magnitude.
- **Interaction and view.** Extend a query arrow without changing its angle. Watch cosine neighbors stay fixed while distances and ranking chips may change. Label the tiny hand-authored vocabulary as synthetic.
- **Check.** Cosine of (1, 0) with (2, 0) is one, and with (0, 1) is zero. Exclude zero vectors from cosine calculations.

## 17.68 · Protected attribute leakage

- **Concept.** A proxy feature can carry information about a hidden attribute even after its explicit column is removed.
- **Interaction and view.** Cover the synthetic Group A/B column, then train a simple two-bin auditing probe using the remaining feature. Slide the imposed proxy correlation and compare held-out balanced accuracy to a no-correlation control.
- **Check.** A balanced deterministic one-bit proxy gives 1.0 accuracy. An exactly crossed balanced synthetic fixture gives 0.5 under a fixed tie rule. Use abstract labels and disjoint held-out samples.

## 17.69 · Minimax search

- **Concept.** A fully observed adversarial game tree backs up max and min values in alternating levels.
- **Interaction and view.** Edit terminal utility flags in a two-ply counting game. Expand opponent reply cards to see when a tempting branch has a bad forced response. Trace backed-up values along the selected branch.
- **Check.** A max root with min children holding leaves [3, 8] and [4, 5] selects the second child with value 4.

## 17.70 · Calibration diagrams

- **Concept.** Calibration asks whether a stated probability matches empirical outcome frequency.
- **Interaction and view.** Change a monotonic probability transform and watch reliability points move horizontally while ranking stays unchanged. Select a bin to show its sample size and positive fraction.
- **Check.** Ten records all predicted at 0.7 with seven positives yield a point (0.7, 0.7). Draw no marker for empty bins and show bin sizes to distinguish data scarcity.

## 17.71 · Ridge versus lasso sparsity

- **Concept.** L1 and L2 penalties produce different solutions even for equally scaled orthogonal features.
- **Interaction and view.** Slide a two-coordinate constraint budget toward the origin, making a diamond or disk meet loss contours. Connect the contact point to coefficient-sign glyphs and a feature-mask readout.
- **Check.** For half squared error centered at (2, 0.4) and λ = 0.5, soft-thresholding gives lasso coefficients (1.5, 0). Ridge with λ‖w‖²/2 gives (4/3, 4/15).

## 17.72 · Self-organizing maps

- **Concept.** A winning prototype and its topological neighbors adapt to a sample.
- **Interaction and view.** Feed one point at a time into a flexible prototype mesh. Highlight the winning node and its neighborhood on the fixed lattice and show the mesh warp in input space.
- **Check.** A winner at (0, 0) follows a sample at (1, 0) to (0.25, 0) at learning rate 0.25 and winner weight one. A radius-zero update affects only that prototype.

## 17.73 · Mixture of experts routing

- **Concept.** A router determines which expert processes each token and can overload an expert at fixed capacity.
- **Interaction and view.** Bias one router score and move token cards through a dispatch manifold. Queues stack physically in expert lanes, with overflow shown on a separate tray.
- **Check.** Six tokens sent to one capacity-two expert accept two and overflow four under top-one routing. Make drop versus reroute policy explicit and preserve input count.

## 17.74 · Label noise effects

- **Concept.** Training label errors can move fitted boundaries while evaluations on clean labels reveal the effect.
- **Interaction and view.** Flip selected training label stamps and compare two retrained boundaries on identical coordinates. Check selected flipped samples on the training board while the clean original labels remain visible on a reserved test tray.
- **Check.** At zero flips, baseline and comparison predictions and metrics coincide exactly under deterministic training and a fixed split. Count how many labels actually changed.

## 17.75 · Monte Carlo tree search

- **Concept.** MCTS allocates rollouts among branches based on observed values and uncertainty in a toy game tree.
- **Interaction and view.** Release a batch of seeded board-game rollouts into a small tree. Edge widths indicate visit counts and an inspection bead exposes the exploration term for a selected child.
- **Check.** When every simulation starting on a child terminates at payoff 0.75, that child's empirical mean is exactly 0.75 after any nonzero number of visits. Show root visits equal completed rollouts under the stated counting rule.

## 17.76 · Learning rate schedule

- **Concept.** Equal initial step sizes can lead to different later convergence under different schedules.
- **Interaction and view.** Pin a constant schedule against a decaying schedule and replay both paths through a tilted quadratic contour map. Each displayed step connects to the scheduled learning rate below the map.
- **Check.** For f(x) = x², fixed η = 0.5 lands exactly at zero in one step. Any policy sharing that first rate has the same first update. Use a deterministic full gradient.

## 17.77 · Residual analysis

- **Concept.** Residuals can retain structure that an aggregate error hides.
- **Interaction and view.** Brush a range of fitted values and flip between residual-versus-fit and residual-versus-input views. A toy noise switch changes constant scatter to a fan while leaving the mean response unchanged.
- **Check.** Ordinary least squares with an intercept gives residuals whose sum is zero within numerical tolerance. Noisy fan examples need not have nonzero mean residual.

## 17.78 · Topic proportions in toy documents

- **Concept.** A document can be represented as a mixture of topic-specific word distributions.
- **Interaction and view.** Load word chips into a document and move a point along a topic simplex. A bar rack compares predicted word proportions with observed counts while the learner matches the recipe.
- **Check.** With topics [0.8, 0.2] and [0.2, 0.8], equal mixture weights give [0.5, 0.5], and doubling the document count without changing proportions leaves the normalized target fixed. Use fixed toy topic vocabularies.

## 17.80 · Bootstrap performance intervals

- **Concept.** Resampling evaluation records approximates sampling variability of a statistic under the assumed sampling scheme.
- **Interaction and view.** Pull a with-replacement resample from a row of prediction cards. The same metric bead lands in a histogram. Step through the percentile marker and compare with a grouped resampling mode on repeated toy subjects.
- **Check.** If every prediction is correct, every nonempty accuracy resample is one and the percentile interval collapses to [1, 1]. Keep the fitted predictor fixed and distinguish a conditional evaluation interval from full training uncertainty.

## cross.17 · Classify Variable Star Light Curves

- **Concept.** A period fold aligns repeated patterns, and shape features can distinguish synthetic variability types even when their periods overlap.
- **Interaction and view.** Generate labeled pulsator and eclipsing-binary toy signals. Scrub a folded phase display, change the observation cadence and inspect held-out classifier mistakes within period bands. Link a selected matrix cell to its actual curves.
- **Check.** In a balanced noiseless fixture using a shared known period and separated normalized eclipse-width features, a deterministic midpoint classifier recovers every held-out class. Resample stars rather than observation rows and label cadence aliases and idealized templates.
