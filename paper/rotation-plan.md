# Would a change of coordinates change the answer?

This exploratory check was added on December 15 after comparing the first unpaired runs with the Linux reruns. The first runs retained top-one and mean win, not the score matrices needed for top-three. The reruns agreed on three cohorts. Differences appeared on MUSIC, Greatest Hits and Field, including differences on the paired full-polar reference. Those runs alone cannot establish the reason. The [replay table](replay.csv) keeps both sets.

## Make a second copy of the same problem

Use the same SEAL environment, source banks, splits, disjoint halves, seeds, numbers of cluster centers and solver as the top-three reruns. Independently relabel coordinates for each modality by pairing randomly permuted axes and applying a quarter-turn to each pair. The two new coordinates are the negative of the second and the first. An odd last axis stays put. The operation has determinant +1, needs no approximate multiplication and preserves every dot product. Apply each rotation consistently to all fit and evaluation examples of its stream. Generate one rotation with NumPy seed sequence [26121605, dataset index, modality index] in study order. Check Gram matrices of all rows before scoring.

Run four fits in each orientation for every pair.

* **All paired, supported.** Use the main study map, with the training means and rank threshold unchanged.
* **Half paired, supported.** Use the first disjoint half of training examples with its true matches. Retain only supported directions.
* **Half paired, full polar.** Use the same people and pairs as the preceding condition, with the Rosetta reference implementation in its original precision. A full polar factor can complete a rotation on directions the training pairs did not constrain.
* **Unpaired.** Refit GeoWarP with the disjoint halves. Both numerical choices and the initialization procedure can affect the result.

For the two Rosetta conditions score the existing untransformed matrices and the fresh transformed ones. Check a further untransformed rerun on Field with all five seeds as a repeatability control. In all conditions test the two directions by transposing the same matrix. Average over seeds for each query, over held-out queries within each direction, then give the six directions equal weight for a dataset summary.

Report the absolute change in FOSCTTM, before and after means, the average absolute movement in individual ranks on the FOSCTTM scale and the fraction of top-three slots that changed. Split tied slots fractionally and calculate overlap with the sum of the minimum credit for each candidate, divided by three. A rerun with the same top-three membership in a different order changes no slots. The change of coordinates has no scientific effect on the task. This is one test of sensitivity to the fitting procedure and to numerical choices. It cannot isolate the cause of a solver difference, or show that one orientation gives an intrinsically better representation.
