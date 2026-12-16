# Does one person's set of queries explain the drop?

This is an exploratory sensitivity check chosen after inspecting the six-cohort results. The main result in [rivals.csv](rivals.csv) gives each eligible query equal weight. A person with many queries contributes more. We want to know how much that matters for the contrast readers see first.

For each of the six directions, retain the paired map and the 505 EPIC-Contact candidates. Restrict the queries to the 263 that have another event in their recording with longer duration divided by shorter duration at most 1.05. For each query, measure the fraction of alternatives the true partner beats, with ties counted as half. Repeat with only those close alternatives. Take the difference within query. Compare those averages with two ways of changing the weights.

- Average the queries within each person, then average the four people equally.
- Omit each person's queries in turn, keeping all original candidates. Report the extremes of the four remaining means. For the drop, compute the difference inside each omission before taking extremes.

These checks leave the recordings available as alternatives even when the person's queries are omitted. They assess the influence of the query mix. They give no population confidence interval. In [query-weighting.csv](query-weighting.csv), win rates and drops are fractions. Multiply by 100 to read percentages and percentage points respectively. Each bound refers to its own column. The published rows contain no per-person results or identifiers.
