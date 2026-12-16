# A check on different people · 15 December 2026

## When we chose the test

The two larger archives motivated this check. We chose it after their bridge results, while the corrected EPIC-Contact features were being extracted. We checked the available training counts, labels, times and test pair support before writing the plan. We have not inspected any scores from the corrected EPIC-Contact bank. This is an exploratory test on a related EPIC sample. It cannot provide an independent replication of the larger EPIC study.

## Question

Can two maps connect sounds and descriptions when the two maps learn from different people, and the test people are new to both? Our working prediction is that the chain using real video will do better than the same chain with video shuffled. If the difference vanishes on this split, the larger experiment alone is insufficient to claim the effect transfers across people.

## Design

We use the 1,574 corrected EPIC-Contact training events and the 505 held-out events, frozen EAT, V-JEPA and MPNet, and the supported maps from the [larger experiment](diagnostics-plan.md). Each of 20 seeds (26121520 through 26121539) splits the 25 training people at random into two sides of 12 and 13. Each side draws 256 events uniformly without replacement. The six test people are absent from both. First train the audio to video map on the left side and the video to text map on the right. Then exchange sides and average both scores. No video enters the test score.

The primary contrast is the difference in correct two-event assignment between this chain and the same chain with video rows randomly permuted within each entire training side. The test takes all unordered pairs within a recording with a gap of at least 50 ms, allowing numerical error of 1 ns. There are 8,625 such pairs across six people. Select the higher sum of two audio to text scores, with half credit when totals differ by at most 1e-10. Average over pairs within recording, then over recordings per person, people and seeds. We report all six person effects in sorted order, the range over 20 draws and the range after dropping each person, with maps fixed. Neither range is a population confidence interval. We will show negative and inconclusive results.

## Secondary checks

1. Repeat all eight levels from the larger experiment. In particular, compare the same shuffle against independent shuffles on the same training events. These two levels deliberately reuse training people across maps.
2. For the different-people design, separately shuffle video rows within each training recording or within each contact object class on a side. Both controls keep some correct links by chance, especially for groups with a single row. Report the fraction of rows moved. These controls need not make every possible cue equal.
3. Keep the test pairs with distinct exact descriptions (8,343), then separately require both descriptions to be absent from training (2,779), or the same annotated object class (3,410), or a duration ratio at most 1.05 (251), or both object and duration matches (113). Each subset starts from the distinct-description set. The last two have only four people. The object class is the contact annotation and can differ from what the narrator mentioned. The unseen-string rule does not exclude familiar words or meanings. For each subset we also give the average over pairs without person weighting to show how the sampling choice affects the comparison.

The release contains summary statistics only. No response here is a test of sound generation, action causality, or how a model performs after training end to end.
