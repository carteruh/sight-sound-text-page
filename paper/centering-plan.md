# Can a shuffle leave one direction in common?

This post hoc diagnostic was motivated by the EPIC archive result. Even after randomly permuting training pairs, none of the 100 new EAT → V-JEPA fits had a mean fraction ahead above 50%. We defined the tests here after seeing that result and the four original controls. These checks leave the reported primary measurements unchanged.

## A candidate explanation

The main pipeline subtracts the training mean of unit vectors and then makes each centered vector unit length. That last step can change the mean. Call the resulting training matrices X and Y, their row means u and v, and the training size n. A uniform permutation P gives E[XᵀPY] = n u vᵀ, because each row of Y has the same chance of occupying any position. This term has rank at most one and requires no pairs. The fitted polar map is nonlinear. Its expectation need not be the polar map of the expected matrix.

## Checks

* Reproduce the main EAT and V-JEPA map, then subtract exactly n u vᵀ from the fitting product before taking its supported polar factor. This is equivalent to subtracting training means again after row normalization. Change nothing about the test vectors, rank threshold, training pairs or held-out events. Report the effect on aligned performance as well as on shuffled controls.
* Use the same 100 new permutations as in [the shuffle plan](null-plan.md) for both larger archives. Check every primary shuffle against its earlier score. Use 100 paired permutations from the same seed per split of the six primary cohorts. For each ordering, fit both variants on identical rows. The supported singular-value threshold is unchanged. Report both directions, query-weighted across Field sessions, with the spread over control fits. The first permutations for the primary cohorts are separate from their original 30 controls.
* Test the single outer product of normalized residual means as the entire map. Compute it analytically, without pairing training examples. Report the norms of the residual means, FOSCTTM, top-three and, where duration varies, Spearman correlations between each held-out projection and log clip length. These correlations do not establish how the model uses duration. They are unavailable in the pinned Ego4D-Sounds archive.
* For the EPIC archive compute FOSCTTM in the same recording with similar duration and a gap of at least 50 ms on the 6,280 queries eligible for all four cells, in addition to the full 7,358-event gallery. Hold the original training exclusions fixed.

This identifies the effect of one term in a fitted matrix. It does not prove that all residual correspondence is due to recording or length. A random training permutation and a random test ranking are different operations.
