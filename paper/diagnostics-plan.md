# Diagnostic addendum · 15 December 2026

## Status

This addendum adds two exploratory diagnostics to the main six protocol. We wrote it after seeing the main six results for the five original cohorts, including the field scores and the field fixed-duration scores. The corrected EPIC-Contact run is still computing and we have not seen it. Neither diagnostic was planned before those results, and neither confirms any earlier hypothesis. Every result here depends on these data and will be reported as description.

## 1. Controlled sound interference

### Motivation

Audio to video pairwise win rate fell from 67.8% to 58.7% when we cropped the field events. Pairwise win rate is the fraction of wrong candidates ranked below the correct clip, with ties counted as 1/2. It is a separate measure from top-1 accuracy. Each held-out sound is mapped with the unchanged fitted maps, and all in-fold candidates are ranked by centered dot product rounded to six decimals. This diagnostic asks how far an added competing sound moves the same measure on the same queries. It does not explain differences between natural datasets.

### Fixed parts

The 45 field events keep their fixed 1.50 s windows. The paired maps and centering are fitted only on the unchanged fixed training clips, 29 and then 16, as in the protocol. Video, text, person, labels and the 16 and 29 clip galleries stay fixed. Only the held-out audio changes. Nothing is refitted. Frozen EAT features are recomputed for each altered query.

### Interfering sounds

Every EPIC-Contact training participant with at least one usable clip of 1.55 s or longer donates one excerpt. We expect 24 people. People are taken in sorted order. For each person, one eligible training window is drawn uniformly from manifest order with numpy default_rng(261215). We keep the center 1.50 s of mono audio. These are kitchen recordings and may contain speech, so they are everyday competing sounds and may differ from room noise.

Each sweep uses one donor excerpt for all 45 queries. At mono 16 kHz, after removing the mean from each track, the excerpt is scaled separately for each event to a target to interferer energy ratio of +10, 0 and −10 dB. The scaled excerpt is added to the original mixture in floating point, with no clipping and no global gain. The original mixture sound stays in place.

### Controls

Two controls run alongside the mixtures. The unchanged queries give the baseline. The donor excerpt alone, used as every query, checks that one common test sound averages a chance pairwise win rate of 1/2 within each complete gallery.

### Report

The primary contrast is audio to video pairwise win rate at 0 dB minus pairwise win rate on the original audio for the same queries. Audio to text pairwise win rate and top-1 accuracy are secondary. We report both folds, the mean and range over the 24 donors, and the count of donors with a negative contrast. The events come from two sessions in one home. We give no population intervals and treat the 1,080 mixed clips as dependent.

## 2. Does a chain of fitted maps use video?

### Motivation

Recent work suggests that separately trained encoders can share structure that a fitted map can recover ([Hazy Research 2026](https://hazyresearch.stanford.edu/blog/2026-11-25-platos-key), [NAACL 2022](https://aclanthology.org/2022.naacl-main.333/), [Girdhar et al. 2023](https://arxiv.org/abs/2305.05665)). We do not repeat or test those works. We ask a narrower question. When a chain of fitted maps carries audio to text through video, how much of its accuracy depends on which video rows were paired with which audio and text rows?

### Data

Training uses only the larger archived EPIC and Ego4D-Sounds features prepared separately for the December 12 study (provenance/rq12-20261212/pooled-run.md). That archive has known extraction mismatches and a failed transfer job, recorded there, and results will cite them. Test recordings are held out from training. The analysis does not independently replicate our small banks.

### Maps

Fixed EAT or CLAP audio maps to V-JEPA video, and video maps to MPNet text. Each leg uses centered, normalized Procrustes factors kept to their supported directions, as in the protocol. The two legs are joined by a plain matrix product. No test video is used. Quality checks and all eight conditions follow experiments/rq1_six/bridge_data.py and bridge_maps.py.

Each seed from 26121500 to 26121519 makes one recording split into sides L and R. Each side randomly samples 256 eligible training rows, with nested 64 and 1024 row sets as a sensitivity check. The eight conditions, including the original direct fit, are listed below.

1. Direct. One sound to text map, fitted on L and on R.
2. Broken direct. The direct map with text rows shuffled, fitted on L and on R.
3. True two-leg chains LL and RR.
4. Shared shuffle. One video permutation applied to both legs on the corresponding side, in LL and RR.
5. Unlinked. Two independent video permutations per side, one for each leg, in LL and RR.
6. Key. Each example's video replaced by a unique centered unit identity row, in LL and RR.
7. True disjoint chains LR and RL.
8. Shuffled disjoint. One independent video permutation per side, in LR and RL.

All permutations are uniform, so fixed points are possible. Each result averages the accuracies from its two indicated orientations of training sides. Predictions are never averaged. The same side chains LL and RR and the disjoint chains LR and RL share the rows per leg and the event mix. They differ in how many unique training recordings they see.

### Primary question

With EAT and reused training rows, how much accuracy survives when one video shuffle is shared by both legs, compared with separate shuffles per leg? The primary paired contrast is the shared shuffle minus the unlinked chain, per cohort, on all eligible test assignments. The true disjoint chain minus the shuffled disjoint chain asks whether video carries useful information across disjoint recordings. We make no causal claim.

### Scoring

Each assignment pairs two test events from one recording. A win means the correct audio and text links score above the swapped links. Ties within an absolute margin of 1e-10 count as half. Primary EPIC pairs are all within-recording pairs with a gap of at least 0.05 s, with no further limits. Two nested secondary sets first add a duration ratio of at most 1.05 and then also require the same class. Ego4D pairs have no timing limit. Wins are averaged within recording, then with equal weight per recording within person, then with equal weight per person and repeat.

### Uncertainty

With eight or more people, a bootstrap with seed 261216 draws participants 10,000 times with pairing kept. With fewer, we report the effect of deleting each person and the signed counts. Both the bootstrap and the leave-one-out analysis hold the fitted maps fixed. Spread over repeats is reported separately. Directions, CLAP, which carries language supervision, the alternative row counts and subsets are secondary.
