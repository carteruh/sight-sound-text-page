# Can the encoders agree on a difference between two events?

Exploratory test, December 15. We chose it after seeing the recording and duration controls, including the 121 pairs in the Contact length-swap table. It uses the same data. We specified these comparisons before computing the following new scores.

## Compare two alternatives without fitting a map

Take two events a and b from one recording and two events c and d from a different recording. For each encoder separately, compare the sum of the cosines for a–c and b–d to the sum for a–d and b–c. A choice asks which events look more alike, sound more alike or have more similar descriptions. There is no correct pairing across recordings. The question is whether two encoders make the same choice.

Use unit vectors. The difference in the sums is the dot product of (a − b) and (c − d). Any offset common to the two unit features in a recording cancels. Environment effects need not be additive. This comparison cannot eliminate all room information or distinguish material from action. It requires no examples to fit a map. Its score is unchanged by rotating one encoder's coordinates together.

## Which events can enter?

Use only held-out examples. Use the existing disjoint pairs from the length-swap analysis. Within a recording, go from shortest to longest. Pair consecutive available events if the longer is at most 1.05 times the shorter. Otherwise skip the shorter one. Each event enters at most one pair. Compare pairs from two different recordings in Greatest Hits and EPIC-Kitchens, two sessions in Field and two different test people in EPIC-Contact. MUSIC and the small Ego4D-Sounds bank have one event per recording, so this comparison is unavailable. These are gaps in coverage.

Repeat with 1.5-second cuts of both streams on Field and on eligible EPIC-Contact events. In each case select pairs by the original lengths once and evaluate the original and fixed versions on exactly those pairs. Keep the same text. The cuts change content as well as length. On the larger EPIC sample use separate people and the same pair selection, discarding overlapping pairs and pairs less than 50 ms apart. As a sensitivity check rerun selection with a 1% limit there. Do not use the larger Ego4D-Sounds bank here because its duration metadata is incomplete.

## Report

The main comparisons use EAT and V-JEPA. Also show the agreements with MPNet and the joint agreement of all three. Repeat with CLAP in the larger EPIC sample. CLAP had language supervision. Treat differences in cosine sums within 1e-7 of zero as independent fair ties. Show the fraction of comparisons in which both encoders make a strict choice. With independent fair guesses, two choices agree half the time and all three agree a quarter of the time. For binary choices, the probability that all three agree equals (the sum of the three pairwise agreement rates minus one) divided by two. It adds no independent test.

First average over comparisons within each pair of recording groups, then give each group pair equal weight. A group is a participant when we require different participants, a recording or session otherwise. Report the unweighted comparison mean and the range of the primary means after dropping each group in turn. No range if only two groups. Many comparisons reuse events and groups. Do not treat those comparisons as independent or use the range as a confidence interval. These are descriptive estimates conditional on the choice of events and encoders.
