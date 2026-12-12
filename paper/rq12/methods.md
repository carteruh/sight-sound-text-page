# Sight, sound and text in physical interactions

## Evidence and limits

The central result is a dissociation. Greatest Hits has higher raw sound–vision agreement than EPIC-Kitchens, yet the pairing of particular events within a recording matters more on EPIC. This is an observed comparison across different cohorts. We did not test a difference between datasets. Recording identity includes the room, objects, actor, microphone and repeated activity. A shuffle within recordings preserves many of these cues. Its effect cannot assign a causal percentage to the room or isolate the instant of contact.

## Frozen geometry

The primary analysis compares independent frozen EAT-base or SSLAM audio, V-JEPA 2.1 ViT-B video and Qwen3-8B text features. We use no fitted map for CKA or neighbor overlap. Independence describes the training objectives. We cannot rule out shared pretraining examples.

| Cohort | Reference / test clips | Test recordings | Text |
|---|---:|---:|---|
| MUSIC | 158 / 40 | 40 | 11 instrument categories |
| Greatest Hits | 137 / 63 | 23 | 25 action–material combinations |
| EPIC-Kitchens | 317 / 83 | 37 | Overlapping narrations |
| Ego4D Sounds | 150 / 50 | 50 | Clip narrations |

All four cohorts hold out recordings. EPIC uses a source split within EPIC-SOUNDS training data and permits repeat participants. Text on MUSIC and Greatest Hits supplies class information directly. We cannot infer robustness to noise by comparing the datasets because their sizes, text sources, capture conditions and sampling differ.

**Pairwise agreement.** For each modality we unit-normalize events and form an event-by-event inner-product matrix. Unbiased linear CKA is the normalized inner product of the two hollow, U-centered matrices. It measures whether two encoders organize the same events similarly, allowing different feature dimensions and arbitrary orthogonal rotations. Chance is approximately zero. Negative estimates are possible. In verified.csv, lo and hi are approximate 95% intervals from a delete-one-recording jackknife with a normal approximation. Individual intervals are exploratory.

**Pairing within recordings.** In controls.csv, within is the mean CKA over 1,000 random permutations of the second modality within recordings. Every clip stays in the statistic. Only groups with variation in both modalities can move. A permutation can leave some eligible events fixed. The one-sided tail includes ties and a plus-one correction. We apply Holm correction across ten primary within-recording tests. The historical overview elsewhere on this site reports raw p values. Blank entries indicate no repeated recording. In EPIC-Contact we report a separate participant-disjoint supplement with 1,574 reference and 505 held-out events across 41 test videos from six people, 38 repeated videos, and raw p values based on 200 permutations. The smallest possible p is 1/201. Shared variable durations and template captions can contribute. Do not pool this supplement with the primary data.

**Three-way neighborhoods.** In triads.csv we rank each event against the remaining test events in each centered embedding space. We split the ten nearest-neighbor slots fractionally at ties, multiply the three inclusion weights for each candidate, sum and divide by ten, then average over queries. We hold video and text together and shuffle audio globally or within recordings 1,999 times. The global comparison is descriptive when recordings repeat. We correct the four available within-recording tests as a separate family. The score depends on gallery size. In EPIC, the evidence for EAT does not replicate with SSLAM and a difference between encoders was not tested.

## Diagnostic controls

- **Class preference** in factors.csv is the probability a same-label example outranks a different-label example by cosine similarity, counting ties half. Chance is 0.5. We compare each test query against the training gallery and restrict candidates to the indicated action or material condition. The two source and event controls use the test gallery. The source control matches candidate class across recordings while excluding the query class. The event control fixes the recording and contrasts the same class with a different class. Caption leakage is the fraction of eligible captions containing all target tokens. Labels extracted from a narration are circular for text. Ego4D lacks comparable categorical labels here.
- **Ambiguity** in ambiguity.csv uses the Pearson correlation of two modalities’ cosine similarity profiles to paired training examples after subtracting each training centroid. The gap subtracts the mean mismatch with every other event of the same recording in both directions. This diagnostic requires paired anchors. The subgroups can share recordings. Contrasts between subgroups are descriptive.
- **Signal timing** in synchrony.csv uses spectral flux and frame change before and after global translation compensation. Positive lag means later audio. The fixed contrast subtracts the mean at −320 and +320 ms from zero-lag Pearson correlation. We verified hashes on all 236 held-out pairs and excluded one Ego4D video cut. The measure cannot establish contact timing in the learned features.
- These diagnostics average within recordings and then across recordings. Percentile intervals use 5,000 recording resamples, conditional on fixed galleries where relevant. The class and ambiguity tables suppress intervals below eight recordings. Subgroup coverage varies with eligibility.
- **Noise** in rq12_noise_foscttm.csv uses paired maps fitted on clean training events and evaluated with EPIC ambient sound added to the test audio. Each point averages three realizations. FOSCTTM measures the fraction of alternatives ranked closer than the true match, with 0.5 at chance. CLAP and Dasheng tokenizer have language-related training. They are comparators outside the independent core. The separate reused-background experiment refits the map with noisy audio and compares alternatives within recordings.
- **Pooled sensitivity** in scale.csv samples 192 distinct recordings per draw with two different event IDs each, from 3,531 eligible Ego4D recordings or 626 eligible EPIC recordings. We use 128 draws, swapping the second modality’s two events in every recording. The global control moves whole recording pairs. The one-per-source control takes the first sampled event per recording. The reported 5th and 95th percentiles describe paired gap variability across overlapping draws. This analysis has no held-out claim. Event IDs can denote overlapping windows. The text encoders differ. EPIC video was unavailable for this check.

All statistics are aggregate. No media, captions or feature vectors accompany these tables.
