# Does the event survive a larger search?

This is an exploratory test added on December 15 after seeing the six-cohort measurements, including the duration controls and the older archive analyses. The small Ego4D-Sounds cohort contains only one event per recording. The larger archive permits a comparison within recordings. The separate EPIC sample lets us check whether the length result extends beyond the EPIC-Contact split. These archives have been analyzed before and are not fresh confirmation data.

## Fixed design

Reuse the existing held-out recording splits, file checks, exact duplicate filtering and training exclusion rules of the bridge analysis. No test recording can occur in training. Use all eligible training rows. For EPIC exclude the union of known CLAP and V-JEPA failures from the previous overlap audit in every encoder, even if the tested pair does not contain CLAP. Stop if a flagged test event survives. EPIC failed the initial extraction quality check. Partial comparisons cannot guarantee that remaining events are correct. This is a sensitivity analysis throughout.

Use EAT, V-JEPA and MPNet. Also compare archived CLAP sound in the paired search. CLAP has audio–text pretraining, so label it separately. This is a frozen audio substitution with a fitted map to the same targets and is not zero-shot CLAP with its own text tower. For every pair use the centered, normalized supported polar map, six-decimal score ties and the same test ranks in both directions as in the [rank analysis](rank-plan.md). Use one training reference with correct pairs, four predetermined permutations within recordings, and four global permutations. These retain all examples and permit fixed points. Apply a common permutation schedule across model pairs. Report the fraction of changed partners, not just the intended intervention. Average the four permutations within each query. This is a sensitivity check with finite permutations, not a significance test.

## Measurements

* First measure FOSCTTM and top-three in each entire gallery of 9,672 Ego4D-Sounds or 7,358 EPIC events. Report chance for both.
* On queries with an alternative in the same recording, compare FOSCTTM against all rivals with FOSCTTM against other events in the recording. Use the exact same query rows in this comparison. Report all directions and counts.
* For EPIC use the four [recording and duration cells](windows-plan.md), with and without excluding overlaps. Exclude windows separated by less than 50 ms in the latter comparison. Use only events with a rival in every cell. Duration and timing are unavailable in the pinned Ego4D-Sounds sidecar. Do not infer effects of duration there.
* For each gallery compare correct training against training with shuffled correspondences. Report query-weighted mean differences and bootstrap ranges over the available held-out participant groups, with fits fixed. Include the dependence of changed candidates on the choice of events. Do not pool archives with the primary six. Do not attribute a difference to noise or use the table to select a new test split.

Use seed 26121563 for training permutations, the existing rank bootstrap seed and no tuning. Release only statistics.
