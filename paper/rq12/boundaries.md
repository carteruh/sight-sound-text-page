# Three tests of recording dependence

## What the expanded EPIC sample shows

All four video shards cover the same 50,000 EPIC-SOUNDS events as the audio bank. Of 10,000 held-out events in 87 recordings, 7,972 have a real overlapping narration. After removing repeated audio and visual features, 7,358 events in 85 recordings from seven participants remain. Of these, 7,350 contribute to 827,523 eligible within-recording pairs. The pair counts describe comparisons, not independent samples. All EPIC estimates are descriptive.

**Important extraction limitation.** The merged bank failed its original comparison against an earlier extraction. Among 7,321 common events, 32 CLAP vectors and 46 V-JEPA vectors have cosine similarity below .90. Mean similarities of .9966 and .9956 hide these outliers. A later mean and first-percentile check used different limits. Among 1,325 overlaps on the test side, 28 failed for each encoder. None failed among the 1,296 overlaps retained after filtering. We lack archived comparisons for the other 6,062 retained test items and for EAT. Four CLAP and 18 V-JEPA failures remain among the 5,996 overlapping training items. Excluding repeats does not certify parity. We treat these results as exploratory within this bank. No encoder ranking follows from them.

**Matching on duration nearly reproduces the full score.** Across 20 groups of references, EAT and V-JEPA identify the correct assignment for 78.8% of eligible pairs. When the training references pair each audio event with a *different participant's video* of similar duration, accuracy is still 77.8%. Random-cost pairing across participants gives 50.3%. When the two test events differ by at most 5% in duration, the corresponding rates are 56.8%, 49.1% and 50.0%. This is compatible with a substantial duration cue. Correlated action content and extraction effects can both contribute.

### Recordings outside the pilot

We developed the control on the first video shard. We wrote down the comparison before running this control on the other recordings. Earlier audio and text diagnostics had used the wider cohort. This is an internal check with the same seven participants and training bank. Of the 7,297 candidates outside the pilot, 5,649 survive the full quality mask in 64 recordings, with no pilot recording overlap. Each row below uses identical test pairs across all three columns.

**Sensitivity to the extraction audit.** Removing a group of five draws whenever it used any known CLAP or V-JEPA failure left nine of 20 groups. On the same recordings outside the pilot, EAT with V-JEPA scored 78.8% with aligned references, 77.8% with length-matched incorrect references and 50.8% with random costs. With test lengths within 5%, those scores were 59.1%, 49.3% and 52.0%. This check only covers known discrepancies.

| Audio against V-JEPA | Test condition | Pairs | Aligned | Different person, similar length | Different person, random costs |
|---|---|---:|---:|---:|---:|
| EAT | All | 628,847 | 78.8% | 77.7% | 50.4% |
| EAT | Within 5% | 19,579 | 58.5% | 49.3% | 50.4% |
| EAT | Within 5%, same class | 2,881 | 54.3% | 51.2% | 49.8% |
| CLAP | All | 628,847 | 82.9% | 73.5% | 51.4% |
| CLAP | Within 5% | 19,579 | 64.3% | 47.8% | 49.5% |
| CLAP | Within 5%, same class | 2,881 | 61.5% | 53.4% | 50.9% |

Each draw keeps the same 256 audio and video references across variants. The length control rearranges video columns by a one-to-one assignment minimizing the sum of absolute log duration differences with tiny uniform tie noise. Random costs use independent uniform draws. Both prohibit within-participant pairings. Of 25,600 training assignments per control, zero use the same person and 92.9% versus 2.8% have a duration ratio at most 1.05. On recordings outside the pilot the EAT advantage for length over random costs is 27.3 percentage points (5th to 95th percentiles across draw groups 12.7 to 40.4). The advantage is positive for all seven participants averaged over draws. At length-matched test durations it falls to −1.1 points (−9.4 to 6.0). These ranges describe reference sensitivity. They are not participant confidence intervals.

[All recordings](rematch.csv) · [Outside pilot](holdout_rematch.csv) · [Coverage](holdout_coverage.csv) · [Training matches](rematch_quality.csv) · [Duration figure](duration_pairs.pdf)

### Participant and recording structure

On Ego4DSounds, EAT and V-JEPA have matched CKA .5566. Shuffling within recordings gives .5473. Permitting swaps across recordings within each participant gives .5417. The first drop is .0093 (exploratory 95% participant jackknife interval .0061 to .0125) and remains .0088 to .0097 across individual participant deletions. These expectations average all permitted permutations analytically, including fixed points. We independently checked the calculation by direct enumeration on a small synthetic example. The 82 test participants represent one collection site. The EPIC result for the same encoders is .2614 matched and .0019 after shuffling within recordings. Removing the training-fitted duration component reduces matched CKA to .0345.

[Participant diagnostics](participant.csv) · [Geometry figure](event_geometry.pdf)

## What would count as evidence of shared event information?

Independent encoders could agree because their neighborhoods contain the same participants, because clips have similar lengths, or because the event itself is distinctive. We test these explanations separately. **The raw CKA and neighbor analyses use no paired training references.** The two-choice assignment task uses a bank of paired examples. CLAP serves as a language-supervised comparison. MPNet represents the narrations and V-JEPA represents vision.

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
