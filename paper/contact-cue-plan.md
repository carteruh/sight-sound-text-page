# Does the gain from adding audio require the right sound?

We wrote this exploratory test after seeing the original rank-addition table on December 15. For 263 EPIC-Contact queries, adding audio to the text query helped identify video against all rivals and hurt against same-recording rivals with similar lengths. We also saw a single donor in a layout test where an unrelated waveform retained some information about the match. This follow-up investigates those findings on the same sample. It is not an independent validation.

## One comparison, two directions

Add audio's ranks to text's ranks to find the right silent video. Then reverse the roles of text and silent video, adding audio's ranks to video to find the right text. Fit all maps only on the 1,574 original fitting events. Use the exact same held-out 505-row gallery before any restriction. Repeat using SSLAM or CLAP (common 16 kHz) for audio. The two other encoders and their score matrices never change.

Replace audio with a competitor from each of the 14 recorded donors in the interference experiment. The replacement always has the length of the original event and does not contain any of its samples. As in the original study some donor recordings enter the fitting set. Repeat after removing every fitting row from a donor recording, refitting all maps on the remainder. For an additional reference, give the query only a length score. Rank each target by absolute difference in log duration from the query. This uses annotated durations for both sides, a privileged feature. It is a shortcut diagnostic and is never used by an encoder.

## Rival comparisons

Keep the 263 events with at least one rival in each cell of the existing recording-by-length table. Average FOSCTTM on the same queries for all rivals and separately in each of the four cells. Score the original input alone, then add either the correct audio rank, the replacement audio rank or the length rank. Preserve ties by assigning the mean rank within each block and splitting ties in the sum. The ranking always uses the whole gallery before the rival restriction. Also report each audio score alone.

Compare each combined ranking against its non-audio input alone. Compare the true sound combination directly against the mean of the 14 unrelated sound combinations. Report the means across events and the range of averages after omitting one of the four test participants. For comparisons involving donors give the range over the 14 donor means separately. These are sensitivity summaries. Repeated donors are not additional independent participants.

The annotated length may be related to the action itself. The length-only control may also benefit from the exact self-match. The controls probe how a ranking can benefit from matching the time budget, including through padding, without recognizing an interaction. They cannot identify the causal contribution of noise, room identity or category.
