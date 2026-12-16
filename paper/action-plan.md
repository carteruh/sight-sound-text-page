# Can the encoders distinguish the action from the object?

This is an exploratory addition on December 15. The main retrieval, duration, word reuse and two-map results were known, and we inspected label counts and the number of available comparisons before writing these rules. No assignment scores were examined. The comparison uses only the existing EPIC-Contact split.

## Build two choices in each recording

Use the existing corrected windows. From the EPIC-Kitchens-100 action annotations, keep the unique longest positive overlap when it covers at least half the contact window. Exclude ties. Check the original narration against the embedded text. If several contact windows claim the same narration occurrence, use greatest fractional coverage, then greatest overlap in seconds, then the earliest dataset row. Count the losses. These are weak labels. The narrated action or noun can differ from the source of the sound. No word is transcribed from the microphone for this test.

Take two held-out events from one recording and another such pair from a different held-out person. The two windows within either recording must be separated by at least 50 ms. Require four distinct caption strings. Construct all sets with one of two layouts.

* **Action task.** Hold the annotated EPIC-Contact object category fixed for all four events. In each recording, require one instance of each of the same two different EPIC verb classes.
* **Object task.** Hold the EPIC verb class fixed. Each recording contains one instance of each of the same two different EPIC-Contact object categories.

Preserve the same eligibility rules for two separate checks. Replace the contact object category by the EPIC noun class. Separately, keep the original category but require the maximum of the four durations to be at most twice the minimum. Do not generalize a small subset to all participants. Few long clips permit a crop test here, so we make no fixed-window claim from this analysis.

## Score a complete assignment

Within each stream, use the frozen unit embeddings and their inner products. Across streams, use the primary supported map fitted on 1,574 training events from 25 other people. Evaluate both ways to assign one recording to the query modality and average the two outcomes. Test the six primary combinations of sound, video and narration, with no new label training. Score an assignment as correct when the sum of similarities for matching labels exceeds the sum after exchanging the two candidates. Round each similarity to six decimals first and compare integer sums, splitting ties. A random assignment gets 50%. Include a reference based only on negative absolute differences in log clip duration, without fitting.

Each comparison reuses events. First average comparisons sharing the same pair of people, fixed category and unordered target classes. Then average these categories equally per pair of people. Finally average person pairs equally. Report the raw average too, the number of events, recordings, comparisons, people and person pairs, and ranges after omitting one person and all incident pairs. Omit a range if a deletion leaves no pairs. These are descriptive sensitivity checks, not independent trials or confidence intervals.

Words are a positive control for an annotation defined partly by words. Holding a contact category fixed need not hold the physical object or visual scene fixed. Assigning different recordings of an action is distinct from finding the exact event occurrence.
