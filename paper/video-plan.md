# A second video encoder and two changes to its input

This exploratory addition follows the [rank study](rank-plan.md). We had seen the primary EAT and V-JEPA scores when we chose to include a second temporal encoder. Static image models also change pretraining, network size and sampling. A within-encoder experiment can hold these factors fixed.

Use the frozen [VideoMAE Base pretraining checkpoint](https://huggingface.co/MCG-NJU/videomae-base/tree/dc740ceda42fce44faed2ea03c6d447db72f6af9) without a labeled classification head. Verify the weights, processor and configuration. Use 16 timestamps at the centers of equal bins inside every original event. Select the closest in-window frame, with the earlier frame preferred on an exact tie. Reuse frames on very short windows. Average the encoder's final normalized tokens over space and time and normalize the result.

* Ordered uses all sixteen samples in order.
* Reversed uses the same samples in the opposite order. Preprocess the frames once.
* Repeated uses sixteen copies of the eighth selected frame.

Apply each transformation to both the fitting and held-out samples. Refit the supported paired map for each view. Hold event identities, splits, supervision and target features fixed. The primary changes are audio-to-video FOSCTTM for ordered versus reversed and ordered versus repeated. A positive control-minus-ordered difference favors ordered video. Show natural similarity without a fitted map, the reverse direction and video–text for context. Report per-dataset results, with the two field sessions visible. Resample the same held-out groups for each difference. Treat these comparisons as exploratory and report unfavorable outcomes too.

Reversal alters temporal direction but preserves appearance and much of the motion evidence. Repetition also removes changes in viewpoint, object visibility and frame diversity. Neither operation identifies a causal role for hand motion. A small effect could reflect pooling or pretraining invariance. This is a comparison of frozen representations under a fixed readout.
