# When does a language-trained sound encoder help?

This is a follow-up on December 15. We already knew the smaller four-dataset CLAP comparisons, the archived EPIC and Ego4D results including class assignment, and an earlier ambient interference study on MUSIC and Greatest Hits. We inspected waveform sample rates and ran the original sound encoders again. The six-sample 14-donor tests were running when we fixed this extension. This is an exploratory comparison of pretrained systems.

## Identical footage and gallery

Use [LAION CLAP HTSAT unfused](https://huggingface.co/laion/clap-htsat-unfused/tree/8fa0f1c6d0433df6e97c127f64b2a1d6c0dcda8a) from the existing installation. Verify the model, configuration and feature extractor against their original hashes. Keep the audio tower and projection frozen. Use no CLAP text embeddings, prompts, classifier fitting, contrastive updates or label adaptation. Freeze the original V-JEPA video and MPNet text gallery. Fit the same supported orthogonal maps as for EAT and SSLAM with identical paired training examples. Estimate paired changes on the held-out queries with the fits fixed. For Field give the two sessions separately. Query-person resampling is unavailable with so few people.

For all 3,122 rows, use both the original audio stream (mono and resampled to 48 kHz for CLAP) and the 16 kHz mono signal entering the mixture experiment, resampled back to 48 kHz. Reset the published processing seed per clip, repeat-pad, and apply the pinned frontend. Verify the native path against stored embeddings on the first four datasets. Use a minimum cosine of 0.9999 and investigate differences before pooling. This extra common-input condition controls the available bandwidth including preprocessing. It cannot equate model capacity, padding, pretraining data or objectives.

Report the two directions of each audio pair, including native CKA, CKNNA, shared neighbors, full-gallery FOSCTTM and exact top-three, plus the same-recording and similar-duration restriction on common queries. Compare CLAP at both input rates to EAT on the same examples. Keep the 40,000/10,000 archive analyses separate.

## Identical interference

Use all 14 competing recordings, all 786 held-out rows, 0 dB energy matching and the identical clipped-to-length donor-only signal from the [six-sample intervention](background-plan.md). Check waveform identities and durations. Use the same 16 kHz input through all conditions of this experiment, including CLAP fitting and reference scores. Reuse the fixed maps when changing test audio. Average over donors first, then over queries. Evaluate from sound to video and sound to text. Report both the absolute error with interference and the paired change from each model’s original. A high starting error can leave less room to deteriorate. Compare the two changes, on identical donors and queries, using the same query-group bootstrap. Interpret a lower FOSCTTM as fewer alternatives ahead of the partner.

The primary comparison is the change in sound-to-video rank error for CLAP versus EAT. Also show SSLAM, the donor alone, each Field session and the subset with alternative candidates in the same recording and of similar length. No additional score on the scripted interference can identify the natural signal-to-noise ratio of a dataset. Keep the more general inferences about pretraining descriptive.
