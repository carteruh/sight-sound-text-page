# When a retrieval misses, does it identify the kind of sound?

This is an exploratory extension of the EPIC archive test on December 15. We had inspected the full ranks and duration controls, earlier landmark experiments (including same-class assignments) and the smaller action vs. object study. Before computing this comparison we checked the source annotation identifiers, classes and times against the pinned sidecar. We do not select models, windows or thresholds using these outcomes.

## What stays fixed

Use the 7,358 eligible held-out EPIC-Sounds events from seven people and the same 34,191 eligible training pairs as in the [archive search](scale-plan.md). Recheck the original 50,000 sound identifiers, class IDs, start times, durations, recording and participant grouping against the EPIC-Sounds train and validation annotation files. This study split reorganizes examples from both official partitions by person. It cannot be compared directly with a leaderboard on the official split. Use the authors' 44-way acoustic annotation, not the text embedding or the overlapping narration, to define the sound category. An acoustic category may cover several actions or materials.

Keep only rivals within a duration ratio of 1.05 to the query. The primary set consists of queries with both a same-class and a different-class rival in their own recording. Each rival must have a gap of at least 50 ms to the query. Do not infer a physical contact or independent trials from a shared sound label. The two rivals need not be separated from each other.

## What gets scored

The correct occurrence is row i. Draw another event j of its sound class and an event k of another sound class uniformly from their eligible sets. Use every possible draw, allowing half credit for ties, then weight every query equally.

* **Category.** Does query i score j higher than k? Neither choice is its own event.
* **Occurrence within category.** Does i score its own counterpart above j? Use this comparison only across modalities, since a native search against itself is trivial.
* **Occurrence across categories.** Does i score its own counterpart above k? Compare with the preceding score on exactly the same queries.

Use native cosine similarity for the four single encoders EAT, V-JEPA, MPNet and CLAP audio. Compare EAT and CLAP with both video and text and compare video and text, in both directions, using the frozen features and supported paired fits from the archive analysis. Preserve six-decimal ties. Verify that mean full-gallery errors match the saved rows. Include similarity by log duration alone for the category comparison. Show changes between the two sound encoders on identical queries. Keep CLAP separate because it used paired audio--language pretraining.

## Checks

* For these same primary queries, require a ten-second gap on both rivals and compare with 50 ms on the restricted support. In a separate comparison, exclude rivals with a text vector identical to the query's and compare with all eligible rivals on that restricted support.
* For the same primary queries, seek j and k inside a common recording of a different held-out person. Both must still match the query duration. Weight eligible recordings equally within a query, then weight queries equally. Compare with local choices on that overlap. This comparison concerns the sound category alone.
* Show supported query counts, sound categories, recordings and people, plus the number of alternatives. For each fixed set of candidates and fits, resample held-out query participants as in the archive analysis. Also show deletion ranges. Candidate reuse, action mixtures and seven test people limit inference. These are descriptive comparisons, not a test of a zero-shot classifier or of causation. Do not release participant codes, row IDs, media, embeddings or narrations.

## Additional weighting check

After inspecting the primary results, we added descriptive checks with equal weight per eligible sound class, recording or participant. Within each group average query scores before giving each group equal weight. The original query-weighted scores and paired fixed-gallery bootstrap are retained. We also show the largest class and participant shares of query support. This tests concentration among common classes and individual people. It cannot repair missing categories or recordings.
