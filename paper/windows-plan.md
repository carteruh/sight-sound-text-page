# Does the event still match at fixed length?

This follow-up was specified on 15 December 2026 after seeing the primary, duration, recording and Field crop results and both main sound encoders. We counted eligible rows before specifying it. These are exploratory measurements of a possible shortcut. They cannot identify the causal effect of duration on recognition.

## Change the alternatives

For EPIC-Contact, separate every rival of a held-out event along two dimensions. Is it in the same recording? Is the ratio of longer to shorter duration at most 1.05? Remove the event itself. Require each query to have a rival in all four cells. This leaves 263 queries across 25 recordings and four people. Reuse the original map without refitting. Calculate FOSCTTM within each cell, giving each query equal weight, and compare the two duration effects within the two recording conditions. Report the underlying rival counts with the conditional means and the range obtained by leaving out one person at a time. Repeat for all six directions. The changes can reflect real differences in the kinds of actions that compete.

## Change the actual inputs

Use all and only original scored windows at least 1.50 seconds long, before any feature comparison. This retains 814 training examples from 24 participants and 257 test examples from six held-out participants. Keep these examples and the query direction identical in all four conditions. For each of audio and video use either the scored window or its middle 1.50 seconds. Use the same clock, weights, EAT and V-JEPA preprocessing as the temporal analysis. Reuse that analysis's ordered video and sound on held-out examples and compute the same center crops for training. Text remains unchanged. Refit each supported paired map from scratch on the same 814 training pairs. Each test query faces the same 257 items. Compare the two audio–video directions first and give the text comparisons as diagnostics.

The primary contrast is **both fixed minus both original** in mean FOSCTTM, with a positive change indicating a loss when duration is standardized. Report the other two conditions, CKA, top-three, same-recording comparisons, and fixed-fit intervals over people. Repeat this comparison for Field on its published 45 event banks. The 1.50-second window is an existing control. We will not search over lengths. It equalizes the time budget and can also discard relevant events. The duration of the original event can still correlate with motion or material inside a short crop.

## Check whether the encoder preserves length

Fit a ridge regression from each frozen encoder to log original duration on the same 814 events. Center unit vectors using the training mean. Fix the ridge penalty at one for the sum of squared residuals, without validation or a sweep. Report test Spearman correlation, mean absolute log error, and error relative to a training-median predictor. Repeat for the cropped inputs and a single scrambled training-label reference. This is a diagnostic of decodability, not a mediation analysis.

## Check what the animation displays

The recording-shuffle plot is the exact average CKA or shared top-three fraction if each recording independently participates with probability p. A participating recording receives a uniform permutation including fixed points. Entries comparing events within the same recording depend on one draw. Entries spanning two recordings depend on two. This yields a quadratic in p. Check the two endpoints against the existing summaries and the entire formula on small enumerated examples.
