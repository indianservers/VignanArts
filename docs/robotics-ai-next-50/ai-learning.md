# Learning, similarity, and generalization

| Lab | Learner activity and visual | What to verify |
| --- | --- | --- |
| 17.24 Gaussian mixture EM | Position two starting centers, compare the split-color responsibility rings, and scrub the E/M updates. | Memberships sum to one. With a fixed shared variance, the observed log likelihood does not decrease. |
| 17.25 Batch normalization statistics | Drag the outlier through a raw activation tray and compare the training and inference trays. Try the constant-batch fixture. | The live population mean and variance shift with the outlier. The normalized constant training batch is zero before the affine transform. |
| 17.27 Temporal difference targets | Select a transition, compose the reward and bootstrap blocks, and drag the step size to update the value. | The default target is 5 and the updated estimate is 2.75. A terminal destination removes the bootstrap term. |
| 17.28 Regularization paths | Slide a penalty gate through colored coefficient traces and inspect one coefficient’s synthetic validation error. | An orthonormal coefficient of 2 gives 1.5 with L1 strength 0.5. The L1 path reaches exactly zero at strength 2. |
| 17.29 Random forest votes | Drag a query across a data map and inspect each bootstrapped stump’s branch and vote. | Five votes sum to five. Three or more votes for class 1 select that class. |
| 17.30 Spectral clustering similarity | Widen the connections between two curved chains, then follow a node into a Laplacian embedding. | The zero eigenvalue multiplicity matches the number of connected components. |
| 17.31 Dropout ensemble intuition | Step through all sixteen masks of a four-unit network and compare the observed output with its exact weighted expectation. | The mask probabilities sum to one. Inverted dropout preserves the expected linear preactivation. |
| 17.32 Permutation importance | Shuffle a chosen held-out column and compare the records and error bars against the original. | Shuffling the unused decoy leaves every prediction and the MSE unchanged. |
| 17.33 Discount factor and horizon | Move the late reward on its timeline, vary discounting, and shorten the horizon gate. | An immediate reward of 2 ties a reward of 4 after two steps at a discount of √0.5. |
| 17.34 Bias variance decomposition | Raise polynomial degree across an ensemble of fitted traces, then move a probe along the curve. | Squared bias, model variance, and independent test noise sum to the expected squared error at the probe. |
| 17.35 Boosted stump sequence | Add regression stumps and compare the combined prediction with the residuals used for the latest stump. | Each bounded shrinkage update fits residual means. The displayed training squared error decreases or stays the same. |
| 17.36 t-SNE embedding intuition | Select a point’s weighted links and compare the source features with a live optimized embedding while changing perplexity or seed. | Both joint probability matrices have zero diagonals and sum to one. The inspector reports the final KL divergence. |

The graph lab uses the unnormalized graph Laplacian. The t-SNE lab computes the dense Student-t objective directly for sixteen synthetic points. [A Tutorial on Spectral Clustering](https://arxiv.org/abs/0711.0189) · [Visualizing Data using t-SNE](https://jmlr.org/papers/v9/vandermaaten08a.html)
