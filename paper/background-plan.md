# Controlled interference on the six original galleries

This is an exploratory follow-up on December 15. It follows the primary results, the separate Field-only dose experiment on 1.5-second crops, the duration tests and the archive checks. We examined input lengths and donor availability before writing this plan. It addresses whether adding the same competing kitchen sounds changes matching in each sample. It cannot grade the original datasets by noise level.

## Inputs

Keep all 786 original test events. The original maps, training examples, text, video, galleries and model weights stay fixed. Rerun query audio only, for EAT and SSLAM, in both the sound to video and sound to text directions. Verify source hashes, sample counts and replay agreement against the frozen features before drawing conclusions. Map unperturbed training data to the same targets in each fold. Keep the two Field sessions separate as well as pooled.

Take one full ten-second EPIC-Contact training recording per eligible participant. Exclude participants who provide EPIC-Kitchens or EPIC-Contact test events. Choose the first eligible ten-second event per participant in the original manifest. This leaves 14 participants. Donors can contain intentional actions, speech and room sound. A donor can be part of the Contact fitting data. These are competing recordings, not isolated background noise.

Resample to 16 kHz mono using the study preprocessing. Center-crop the same donor to the exact sample count of each target. Use three conditions.

1. Original audio, including its existing ambient sound.
2. The same signal plus the competing excerpt at equal energy after subtracting waveform means (0 dB). Keep the sum in floating point. Check the achieved ratio.
3. That excerpt alone at its own level, with exactly the query length. Do not use target-dependent scaling. For equal-length galleries every query then presents the same sound. Its mean fraction of rivals ahead must be 50% with half credit for ties. On variable-length galleries the remaining duration and different portions of the same excerpt could still predict event identity.

## Comparisons

Use the existing six-decimal ranking rule. Report FOSCTTM (fraction of rivals ahead, lower is better), exact top-three hit rate and native U-centered CKA. Each donor is applied to every eligible query in each sample, without retraining. The primary contrast is the equal-energy change in audio to video FOSCTTM from the original. Show the same sound to text contrast, the donor-only score, the effect on top-three, and changes against other events within the same recording whose duration ratio is at most 1.05. Report the number of queries and candidates. For the latter compare against all rivals on the same subset.

Average each score over donors for a given query, then over test queries. Resample the held-out query recording or participant for the change from the original, with maps, candidates and donors fixed. Also show the range of mean changes across donors. With two Field sessions show both changes without a population interval. Repetitions of one query or of a donor do not increase the number of independent recordings. Fit uncertainty and the selection of the donor population are not included. No cross-dataset difference identifies what would happen if one took a single event to a different kitchen.
