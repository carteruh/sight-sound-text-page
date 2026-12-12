# Do independent representations agree about events within the same recording?

**December 12, 2026 · Held-out supplement to RQ1 and RQ2**

Ego4D shows a small event-specific signal on top of strong recording-level agreement. In the EPIC video pilot, audio–vision matching is sensitive to event length. The data do not separate contact from other synchronized cues or establish that any encoder is best for contact.

[Figure · PDF](replication.pdf) · [Figure · PNG](replication.png) · [Geometry](qc_cka.csv) · [Neighbors](qc_neighbors.csv) · [Paired assignment](qc_strict.csv)

## RQ1 · What agrees without a learned cross-modal map?

We compare frozen EAT, V-JEPA and MPNet representations directly through their relations among events. CLAP is a language-supervised comparator. Qwen provides an additional EPIC text check in the tables. The main four-dataset study uses different cohorts and text features. We report this larger analysis separately and never combine scores across the two studies.

| Held-out sample after exclusions | Events / recordings | Sound–vision | Sound–text | Vision–text |
|---|---:|---:|---:|---:|
| Ego4D | 9,672 / 655 | .557 → .547 | .229 → .203 | .310 → .290 |
| EPIC audio and text | 7,360 / 85 | — | .030 → .002 | — |
| EPIC video pilot | 1,709 / 21 | .280 → .003 | .029 → .005 | .150 → .032 |

Each entry compares matched U-centered linear CKA with its exact expectation under uniform permutations within recordings, including fixed points. We unit-normalize feature rows, zero the Gram diagonal, U-center and normalize by the Frobenius norm. For each ordered pair of recordings we multiply the block sums of the two normalized matrices, divide by the number of eligible entries and sum over blocks. Within a recording of size m there are m(m−1) off-diagonal entries. Singleton events remain fixed. The gap measures sensitivity to pairing. The remaining score preserves recording-specific objects, actions, acoustics, camera, participant and other context. It cannot identify the room's causal contribution.

**Local agreement is rare.** For each event we take ten neighbors in each modality by mean-centered dot product, excluding self and fractionally splitting ties at the cutoff after rounding to seven decimals. The product of the three edge weights is summed and divided by ten times the event count. On Ego4D, EAT × V-JEPA × MPNet share **0.258%** of slots versus **0.128%** after permuting audio within recordings. Only **2.0% of the shared weight** crosses a recording boundary. In the separate 800-event, one-per-recording split the overlap is 0.625% against a global shuffle mean of 0.069%. That split has no within-recording control and a much smaller neighbor pool.

We hold vision and language fixed for 1,999 audio permutations per null. The one-sided p-value includes the observed assignment. Holm correction over the six filtered within-recording tests gives p = .003 for the Ego4D EAT triad. The adjustment covers that family only. Shuffling assumes exchangeability and can break temporal structure. See [per-encoder source preferences](qc_local_source.csv).

## RQ2 · Which cues distinguish two events from one recording?

The following diagnostic introduces paired training references. We do not use it as evidence of unpaired alignment. Each of five draws (seeds 141–145) samples 256 paired landmarks without replacement from the first 40,000 training rows, restricted to available modalities and actual narrations on EPIC. We checked that training and held-out recordings are disjoint. For each modality we compute an event's cosine similarities to its landmarks, subtract their mean and normalize the profile. We compare the sum of profile dot products under the true assignment and its swap, average the margin across draws, then count a win for a positive margin and half for absolute margins below 1e−8.

| Ego4D · 70,331 pairs from 9,670 events, 653 recordings and 82 participants | Correct | 95% interval |
|---|---:|---:|
| EAT × V-JEPA | 56.1% | 54.9–57.3% |
| CLAP × V-JEPA | 56.6% | 55.2–57.9% |
| EAT × MPNet | 58.1% | 56.9–59.2% |
| CLAP × MPNet | 61.0% | 59.2–62.7% |
| V-JEPA × MPNet | 60.9% | 59.7–62.0% |

Chance is 50%. We average over pairs in a recording, recordings within each participant and then participants equally. Percentile intervals resample participants 5,000 times conditional on the drawn landmarks. Paired EAT minus CLAP differences are −0.46 percentage points with vision (95% interval −1.47 to +0.61) and −2.91 points with text (−4.37 to −1.45). Intervals are exploratory and unadjusted. Ego4D uses all within-recording pairs, which may be temporally close or overlap.

| EPIC video pilot · seven participants | Pairs | EAT × vision | CLAP × vision | Vision × MPNet |
|---|---:|---:|---:|---:|
| All eligible | 198,676 | 80.5% | 85.1% | 76.5% |
| Lengths within 5% | 6,048 | 53.9% | 64.0% | 73.5% |
| Lengths within 1% | 2,048 | 51.0% | 61.5% | 77.9% |
| Within 5% and same sound class | 908 | 54.8% | 63.1% | 75.6% |
| Same restrictions and gap ≥10 s | 856 | 54.2% | 60.8% | 76.2% |

EPIC pairs require a gap of at least 50 ms between annotated events. We divide longer duration by shorter duration. Matching duration changes both the pairs and the contributing recordings. The decline is consistent with a length cue, and does not quantify its causal effect. The seven participants make all EPIC rates descriptive. Pair counts are dependent observations. In the broader EPIC audio–text cohort EAT and CLAP score 60.8% and 71.9% against MPNet over 827,723 eligible pairs, falling to 57.8% and 59.5% over 3,789 pairs matched within 5% and by class.

## Coverage and checks

- We checked file hashes and ordered event identities across encoders, joining the partial video shard by exact ID. The 10,000 held-out Ego4D events span 656 recordings. Unfiltered EAT × V-JEPA is .552 matched and .543 shuffled. The 10,000 EPIC events span 87 recordings, including 7,972 with overlapping narration and 2,028 with class fallback. The video pilot covers 2,703 of those 10,000 events and is a subset, never an extra sample.
- We remove every occurrence of a repeated normalized feature vector in any available audio or video encoder within the held-out cohort. Repeated text is allowed. EPIC also requires positive duration and actual narration. This post hoc sensitivity filter may remove real recurring events. Training landmarks are drawn separately without this duplicate filter.
- In the video pilot, CLAP and V-JEPA have the same 493 affected events, including a group of 491 in one recording. Among the 2,128 narrated events CLAP × V-JEPA CKA is .852 matched and .837 shuffled before exclusions. After filtering it is .229 and .032. The features alone cannot establish the cause.
- [Unfiltered geometry](heldout.csv), [duplicate audit](qc.csv), [narration and recording sensitivity](sensitive.csv), [unfiltered assignment](strict.csv) and [neighbor sensitivity](neighbors.csv) retain the alternative analyses. In sensitive.csv, “matched” permutes within recording, class and log-duration bins of ratio 1.25, holding singleton bins fixed. The assignment tables use exact ratios. “dur” is 1.25, “dur05” is 1.05 and “dur01” is 1.01. “far” requires the 10-second gap. The cohort names ego, ego1, epic and shard denote Ego4D, its single-event split, EPIC audio–text and EPIC partial video respectively.
