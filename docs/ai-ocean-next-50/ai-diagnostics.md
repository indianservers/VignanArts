# AI model diagnostics and planning

| Concept | Learner action and visualization | What to verify |
| --- | --- | --- |
| 17.63 Exploration schedules | Raise the exploration ceiling over seeded random draws and compare it against a fixed ceiling. The choice strip marks the draws that explore. | Zero exploration releases no draws. A larger threshold on the same draw stream cannot reduce the number of draws below it. |
| 17.65 Polynomial regression overfit | Change polynomial degree using the same eight noisy samples. Drag a clean test probe near the edge and compare training and test error. | At degree seven the QR fit interpolates all eight distinct training abscissas. The independent test targets remain fixed. |
| 17.66 Independent component analysis | Mix two generated signals, rotate whitened axes, and compare the recovered traces with the maximum-kurtosis setting. | The true sources remain unchanged under mixing. The recovery score accounts for sign and permutation ambiguity. |
| 17.67 Embedding similarity | Drag the query length and compare ranked neighbors under cosine and Euclidean metrics. | Scaling the query by a positive factor leaves all cosine scores unchanged. Euclidean ranking can change. |
| 17.68 Protected attribute leakage | Hide the synthetic A/B column. Change proxy agreement and compare the held-out auditing rate with the result when both columns are excluded. | A perfect remaining proxy gives a balanced score of one. Removing the proxy produces a score of one half on the balanced held-out set. |
| 17.69 Minimax search | Edit the game tree's four terminal payoffs. Follow the forced replies and backed-up branch values. | Leaves `[3, 8]` and `[4, 5]` give guarantees three and four. The root chooses the second branch. |
| 17.71 Ridge versus lasso sparsity | Increase a penalty and follow two weight paths toward the origin. A disk and diamond show the corresponding constraint contours. | With target `[2, .4]` and penalty `.5`, lasso gives `[1.5, 0]`; ridge gives `[4/3, 4/15]`. |
| 17.72 Self-organizing maps | Present samples one at a time and adjust the neighborhood around each winner. Compare the fixed lattice with the warped prototypes. | With radius zero, only the current winner changes on each update. |
| 17.73 Mixture of experts routing | Bias one lane in a synthetic router and compare dropping overflow with dispatch to the next expert. | Accepted and dropped counts sum to the number of tokens. No expert can exceed capacity. |
| 17.74 Label noise effects | Flip training labels and compare two centroid boundaries over the same coordinates. Switch to the clean test tray. | At zero flips both predictions and independent test accuracies agree exactly. |
| 17.75 Monte Carlo tree search | Release seeded rollouts into the two-ply game and inspect one branch’s empirical reward and exploration bonus. | The total visits to root children equal completed rollouts. Each child’s reply visits sum to that child’s visits. |
| 17.76 Learning rate schedule | Advance constant and decaying step paths through a tilted quadratic. Compare the rate traces. | Their first update agrees exactly. The paths can differ once the scheduled rate changes. |
| 17.77 Residual analysis | Brush a residual slice under even spread, increasing spread, or missed curvature. Swap the horizontal axis. | Fitted residuals sum to zero with an intercept in all three fixtures. Local RMSE can still vary. |
| 17.78 Topic proportions in toy documents | Tune a two-topic recipe against three fixed word count fixtures. Compare modeled proportion bars against observed ticks. | Each mixture sums to one. A half-and-half recipe gives each word the mean of its probabilities in the two topics. |
| 17.80 Bootstrap performance intervals | Resample fixed predictions by record or subject and compare their accuracy histograms. | If every original prediction is correct, every bootstrap accuracy equals one and the interval collapses. |

The signal demo uses whitened projections and a small kurtosis search. [Hyvärinen and Oja, Independent Component Analysis](https://cis.legacy.ics.tkk.fi/aapo/papers/IJCNN99_tutorialweb/)

The rollout demo uses an upper-confidence exploration term in a small opposing game tree. [Kocsis and Szepesvári, Bandit-Based Monte-Carlo Planning](https://aima.cs.berkeley.edu/~russell/classes/cs294/s11/readings/Kocsis%2BSzepesvari%3A2006.pdf)
