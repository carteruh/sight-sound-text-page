# Can the map choose a description it never saw?

This exploratory test follows the [two descriptions of one event](words-plan.md) analysis. We saw those scores before designing this follow-up on December 15. The new test uses the same held-out people and choices. It is not an independent replication.

## Why remove any training examples?

The 12,505 unordered event pairs give 4,300 queries with at least one eligible rival. In 12,392 pairs both sound descriptions occur in the 26,925 training rows. In 113 pairs only one does. There are no pairs where both sound descriptions are new. On the same examples, both action narrations are new in 5,455 pairs. A dictionary of recurring sound labels and a large collection of narrations pose very different problems.

## Fix the two possible answers before fitting

For each of the 186 distinct unordered pairs of sound descriptions, fit one map per input encoder and condition. Use the same 4,300 queries, 12,505 pairs, seven held-out participants and two-choice rule throughout. Preserve the original split by participant. Use the same MPNet text embeddings throughout the real-word fits.

1. **Original fit.** Use all 26,925 events and reproduce the previous results.
2. **Words withheld.** Remove every training event bearing either of the two candidate sound descriptions. Between 12,901 and 26,883 events remain. Recompute training means, normalization and the supported orthogonal map on those rows. Both candidate texts are embedded as test inputs.
3. **Matched size.** In each training recording, retain exactly as many events as in step 2, selected uniformly without using their words. Sample one shared subset for all three encoders and all dictionaries with NumPy seed sequence [26121594, lower phrase index, higher phrase index], in sorted recording order. Report how often both alternatives still occur. Keep the same test pairs.
4. **Random codes.** Repeat the fits with the same 12 consistent permutations of all distinct phrase vectors used in the wording analysis. The withheld identities are fixed before permuting. The number of distinct words seen by the map can differ across conditions.
5. **Naturally new actions.** Separately evaluate the existing narration fits when neither action phrase occurs in training. Report this distinct subset without treating its queries as interchangeable with the sound task.

The primary score is how often the query selects its own description. Compare withholding against matched size and against its own code control. Give each query the same weight after averaging over its rivals. Also score both orders jointly and average over distinct unordered phrase pairs for a sensitivity check. The five most common answer pairs account for 41% of all pairs of events. Report collisions separately, with only 13 distinct answer pairs. Use paired bootstraps over held-out people conditional on the fit, assignments, selected words and sampled rows. Report leave-one-person-out ranges as well. Do not treat events or phrase pairs as independent people.

The dictionary is hidden from the fitted map only. Pretraining may have included these words. Dropping a phrase can remove nearly an entire sound class and can change which objects and actions are represented. Each pair of answer phrases gets its own map. This is a stress test of transfer between labels and gives no single deployable retrieval system. The code control is a sensitivity analysis, not a permutation significance test. Check the efficient grouped fit against full matrix fits before interpreting the results. Store no phrase, filename or human identifier in the public tables.
