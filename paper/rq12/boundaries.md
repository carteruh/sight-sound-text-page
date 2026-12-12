# Three tests of recording dependence

**Pilot coverage.** EPIC video shard 0 covers 2,703 of 10,000 held-out events. The filtered comparison contains 1,709 events from 21 recordings and seven participants. Only 1,707 events enter the 198,676 eligible pairs. EPIC rates are descriptive. After duration adjustment EAT × V-JEPA drops from 80.5% to 64.0% and CLAP × V-JEPA from 85.1% to 74.0%. With Ego4D references EAT × V-JEPA averages 43.4% on the EPIC pilot across 20 repeat groups. The direction of that result cautions against assuming that the alignment transfers across datasets.

## What would count as evidence of shared event information?

Independent encoders could agree because their neighborhoods contain the same participants, because clips have similar lengths, or because the event itself is distinctive. We test these explanations separately. **Only the neighbor analysis is free of paired training references.** CLAP serves as a language-supervised comparison. MPNet represents the narrations and V-JEPA represents vision.

[Figure (PDF)](boundaries.pdf) · [Coverage](pool_coverage.csv) · [Neighbor tests](outsider.csv) · [Duration results](duration_swap.csv) · [Transfer](stability.csv)

## Can a neighbor come from someone else's recording?

The query set stays fixed. In each modality we rerank candidates from scratch after allowing all other events, excluding the same recording, or excluding the same participant. For each query we take ten neighbors by centered feature dot product with fractional weights for ties at the cutoff. We sum the products of the three edge weights and divide by ten times the query count. Support counts queries with at least one positive three-way product. We also report the three pairwise overlaps. These are neighbor overlaps, distinct from CKNNA.

We permute the audio correspondences within each recording 1,999 times while fixing the vision and language graphs. This preserves eligibility under all three rules. The one-sided p-value includes the observation. Holm adjustment covers 12 comparisons across the two datasets, three rules and two audio models. This family differs from the pilot analysis. A low p-value can coexist with very little absolute overlap.

For 9,672 Ego4D events the EAT trio has a shared neighbor for 211 queries without restrictions, six when excluding the recording and one when excluding the participant. The CLAP trio has 523, 12 and two such queries. Neither participant-restricted result clears the adjusted .05 threshold. This does not establish absence of shared semantics. A strict three-way intersection can miss agreement between pairs.

## Does duration predict the same pair choices?

We use exactly the same test pairs in each column of panel A, holding the paired training references fixed. The annotation supplies the event duration. A separate model for each encoder predicts the unit feature from log duration using 31 Gaussian basis functions with width 0.25 and centers evenly spaced from log(0.1 s) through log(30 s), plus indicators at 250 and 750 ms. We fit ridge regression on training events only with penalty 1 and an unpenalized intercept. We subtract the predicted deviation from the training mean and normalize again for both references and test features. The text profile is unchanged. One-sided adjustments are also available.

The [probe table](duration.csv) gives the fraction of held-out feature variation predicted by duration relative to the training mean, and a reverse linear ridge probe predicting log seconds from the embedding. The [geometry table](duration_cka.csv) compares matched and shuffled CKA before and after the same adjustment. This diagnostic uses test annotations and may remove legitimate action information. It cannot identify a causal effect or guarantee removal of duration cues.

## Can a reference set from another corpus identify the event?

For each pair of events in one recording we ask which of two assignments agrees better with the paired reference examples. We keep test events fixed and switch the reference pool between the same dataset and the other dataset. We also permute reference columns independently in each modality to break the correspondence. We use normalized similarity profiles, average the assignment margin over five draws of 256 landmarks, count near ties as half and average scores over recordings within participants, then over participants. See the [pilot protocol](replication.md) for scoring and exclusions.

Panel B summarizes 20 groups of five draws. Group zero uses seeds 141–145 and each later group adds 100 to the preceding seeds. The 5th to 95th percentiles describe sensitivity to landmark choice. They are not confidence intervals. The groups reuse the same held-out events. [Group-level results](draw_groups.csv) include paired differences. The [first group](pool_assignment.csv) includes participant-bootstrap intervals for Ego4D, conditional on that draw. Single broken-pair draws can vary widely. Use the repeated summaries for interpretation.

## Reading the tables

The [EPIC geometry table](pool_cka.csv) retains all available events, then narrated events, then narrated events after excluding every occurrence of a repeated normalized audio or video feature row within the held-out cohort. Raw EPIC text may contain sound-class fallback. The filtered null additionally restricts permutations to recording, sound class and log-duration bins with a ratio of 1.05. Singleton bins remain fixed and reduce sensitivity. Coverage counts exact normalized feature matches against the training bank before filtering. Repeated vectors may reflect extraction problems or real repetition. Recording and participant IDs do not identify the room independently of other factors.
