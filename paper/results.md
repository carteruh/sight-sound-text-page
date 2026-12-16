# When do sound, video and text identify the same event?

[Interactive examples](https://carteruh.github.io/sight-sound-text-page/paper/) · [One page](overview.pdf) · [Short paper](study.pdf) · [Full methods](technical-report.pdf) · [Participant sensitivity](query-weighting.md) · [Study design](protocol.md)

A person lifts a pot lid and puts it back. The first three silent videos retrieved from the sound show the right pot. The third shows the right event. This is a hit at three, a miss at one and a rank error of 2/15 (13.3%) because two of the 15 other videos scored higher.

The benchmark uses 786 held-out events in six samples, each with sound, silent video and words. Each event serves as a query in six directions. Those 4,716 searches reuse the same events. EAT encodes audio, V-JEPA encodes video and MPNet encodes text. All three stay frozen. We test the geometry as it comes, then fit a linear map on separate paired examples. The map gets supervision even when the encoders were trained separately.

## 1. Do similar events have similar neighbors?

Each row below uses all held-out events of one sample. Build a table of which sounds resemble which other sounds. Do the same with their videos or descriptions. These three measures compare the tables without fitting a map.

- **CKA** compares all off-diagonal similarities after removing row and column effects by U-centering. A negative value is possible.
- **Shared 3** counts the fraction of slots the two nearest-neighbor lists have in common, excluding the event itself. Each list uses three neighbors from the centered features. A random pair of lists shares 3/(n−1) on average.
- **CKNNA** weights local agreements by their similarity using the PRH implementation with ten cosine neighbors. Its value is a normalized alignment score. A value of 0.4 does not imply 40% shared neighbors.

Each cell gives **observed / shuffled within recording**. The shuffle reassigns event partners inside recordings, retaining the recording and the mix of activities in it. A dash means that each recording contributes only one event. Field treats a session as a recording. The controls are descriptive expectations. Scores from different metrics have different scales.

| Sample | n | Views | CKA | Shared 3 | CKNNA |
|---|---:|---|---:|---:|---:|
| MUSIC | 40 | audio & video | 0.077 / — | 18.3% / — | 0.279 / — |
| MUSIC | 40 | audio & text | 0.315 / — | 26.2% / — | 0.516 / — |
| MUSIC | 40 | video & text | 0.183 / — | 13.5% / — | 0.369 / — |
| Greatest Hits | 63 | audio & video | 0.275 / 0.273 | 31.7% / 30.6% | 0.399 / 0.397 |
| Greatest Hits | 63 | audio & text | 0.265 / 0.173 | 23.1% / 20.6% | 0.313 / 0.301 |
| Greatest Hits | 63 | video & text | 0.332 / 0.338 | 34.3% / 35.5% | 0.546 / 0.535 |
| EPIC-Kitchens | 83 | audio & video | 0.112 / 0.045 | 9.2% / 7.2% | 0.185 / 0.137 |
| EPIC-Kitchens | 83 | audio & text | 0.043 / 0.004 | 4.4% / 4.1% | 0.077 / 0.087 |
| EPIC-Kitchens | 83 | video & text | 0.114 / 0.034 | 12.0% / 5.9% | 0.147 / 0.111 |
| Ego4D-Sounds | 50 | audio & video | 0.071 / — | 8.0% / — | 0.185 / — |
| Ego4D-Sounds | 50 | audio & text | 0.023 / — | 8.0% / — | 0.161 / — |
| Ego4D-Sounds | 50 | video & text | 0.211 / — | 13.3% / — | 0.246 / — |
| EPIC-Contact | 505 | audio & video | 0.119 / 0.013 | 5.9% / 1.5% | 0.106 / 0.035 |
| EPIC-Contact | 505 | audio & text | 0.048 / 0.007 | 3.0% / 1.4% | 0.065 / 0.029 |
| EPIC-Contact | 505 | video & text | 0.166 / 0.072 | 9.9% / 3.0% | 0.172 / 0.057 |
| Field | 45 | audio & video | 0.119 / 0.004 | 25.9% / 8.0% | 0.479 / 0.210 |
| Field | 45 | audio & text | 0.130 / 0.004 | 30.6% / 7.7% | 0.371 / 0.184 |
| Field | 45 | video & text | 0.460 / 0.004 | 41.1% / 7.5% | 0.501 / 0.191 |

## 2. Can we find the particular event?

Read the arrow from **query → candidate**. In audio → video the query has no picture or text and the videos are silent. The gallery contains the exact partner and the other held-out events in that fold. The map uses only directions supported by the paired training data.

- **FOSCTTM** is the percentage of rivals ranked ahead of the true match. Lower is better. Each tied rival counts one half. Random order gives 50%. Subtract from 100% to get the pairwise win rate.
- **Top 1 / top 3** is the percentage of queries whose own partner is in the first one or three slots. Higher is better. We share credit among tied candidates. An identical description from a different event still occupies another slot.
- **16 × 16** is expected top-three accuracy with 16 fitting pairs and 16 candidates, averaged over 100 training draws and the possible sets of 15 rivals. Chance is 18.75%. This column standardizes the budget and gallery size. It does not equate the tasks, labels or recording conditions.

Bracketed numbers give 95% intervals resampling held-out recordings, or participants for EPIC-Contact. Maps and candidates stay fixed. Each Field session trains the map for the other session. We average the 16- and 29-event galleries by query count. Two sessions in one home cannot support a population interval.

### MUSIC

40 queries per direction. Random top three 7.50%.

| Query → candidate | FOSCTTM (%) ↓ | Top 1 (%) ↑ | Top 3 (%) ↑ | 16 × 16 (%) ↑ |
|---|---:|---:|---:|---:|
| audio → video | 20.90 [13.85, 28.65] | 12.50 | 37.50 [22.50, 52.50] | 37.25 |
| video → audio | 20.77 [14.23, 28.21] | 17.50 | 35.00 [20.00, 50.00] | 37.07 |
| audio → text | 15.06 [9.49, 21.67] | 14.50 | 40.67 [29.70, 52.17] | 50.61 |
| text → audio | 13.01 [7.50, 19.68] | 20.00 | 47.50 [32.50, 62.56] | 51.24 |
| video → text | 17.88 [11.44, 25.48] | 15.73 | 40.72 [29.35, 52.73] | 43.43 |
| text → video | 17.63 [11.09, 25.52] | 22.50 | 50.00 [35.00, 65.00] | 45.27 |

### Greatest Hits

63 queries per direction. Random top three 4.76%.

| Query → candidate | FOSCTTM (%) ↓ | Top 1 (%) ↑ | Top 3 (%) ↑ | 16 × 16 (%) ↑ |
|---|---:|---:|---:|---:|
| audio → video | 24.88 [17.64, 32.97] | 3.17 | 15.87 [3.28, 29.83] | 36.50 |
| video → audio | 25.83 [17.83, 35.01] | 7.94 | 20.63 [9.67, 31.75] | 36.61 |
| audio → text | 21.61 [14.82, 29.34] | 10.26 | 24.60 [13.28, 36.76] | 41.23 |
| text → audio | 21.79 [15.82, 28.50] | 9.52 | 26.98 [14.29, 40.00] | 41.51 |
| video → text | 19.92 [10.96, 29.75] | 11.98 | 33.65 [18.89, 49.32] | 43.01 |
| text → video | 18.05 [9.70, 27.15] | 12.70 | 30.16 [14.06, 46.78] | 42.89 |

### EPIC-Kitchens

83 queries per direction. Random top three 3.61%.

| Query → candidate | FOSCTTM (%) ↓ | Top 1 (%) ↑ | Top 3 (%) ↑ | 16 × 16 (%) ↑ |
|---|---:|---:|---:|---:|
| audio → video | 26.51 [21.60, 31.44] | 4.82 | 14.46 [7.79, 21.98] | 27.92 |
| video → audio | 26.11 [21.43, 30.99] | 8.43 | 14.46 [7.61, 22.79] | 28.33 |
| audio → text | 35.20 [29.58, 40.61] | 6.02 | 9.64 [3.66, 16.44] | 22.67 |
| text → audio | 34.53 [29.00, 39.76] | 8.43 | 14.46 [7.59, 21.52] | 22.98 |
| video → text | 22.73 [18.00, 28.07] | 8.43 | 20.48 [12.16, 30.14] | 27.13 |
| text → video | 22.86 [17.96, 28.51] | 8.43 | 25.30 [15.85, 35.06] | 27.86 |

### Ego4D-Sounds

50 queries per direction. Random top three 6.00%.

| Query → candidate | FOSCTTM (%) ↓ | Top 1 (%) ↑ | Top 3 (%) ↑ | 16 × 16 (%) ↑ |
|---|---:|---:|---:|---:|
| audio → video | 28.94 [21.92, 36.49] | 6.00 | 20.00 [10.00, 32.00] | 29.63 |
| video → audio | 30.16 [22.78, 37.67] | 2.00 | 14.00 [4.00, 24.00] | 29.84 |
| audio → text | 38.24 [29.96, 47.10] | 0.00 | 14.00 [6.00, 24.00] | 22.36 |
| text → audio | 38.45 [30.57, 47.10] | 0.00 | 8.00 [2.00, 16.00] | 22.41 |
| video → text | 24.86 [18.16, 32.57] | 10.00 | 22.00 [12.00, 34.00] | 32.15 |
| text → video | 23.96 [18.16, 30.82] | 6.00 | 22.00 [12.00, 34.00] | 31.52 |

### EPIC-Contact

505 queries per direction. Random top three 0.59%.

| Query → candidate | FOSCTTM (%) ↓ | Top 1 (%) ↑ | Top 3 (%) ↑ | 16 × 16 (%) ↑ |
|---|---:|---:|---:|---:|
| audio → video | 27.11 [21.12, 29.03] | 2.38 | 5.54 [3.69, 8.52] | 34.01 |
| video → audio | 27.91 [22.54, 30.10] | 1.58 | 4.16 [2.66, 5.88] | 33.78 |
| audio → text | 37.03 [31.28, 40.43] | 0.09 | 0.49 [0.17, 0.78] | 24.85 |
| text → audio | 35.57 [33.18, 37.23] | 0.99 | 1.98 [1.17, 3.40] | 24.98 |
| video → text | 25.66 [19.78, 29.00] | 1.10 | 3.95 [2.47, 6.40] | 28.54 |
| text → video | 24.97 [22.33, 28.08] | 2.18 | 6.34 [4.58, 8.09] | 29.50 |

### Field

45 queries per direction. Random top three 13.33%.

| Query → candidate | FOSCTTM (%) ↓ | Top 1 (%) ↑ | Top 3 (%) ↑ | 16 × 16 (%) ↑ |
|---|---:|---:|---:|---:|
| audio → video | 32.20 | 20.00 | 40.00 | 39.35 |
| video → audio | 28.85 | 13.33 | 40.00 | 44.51 |
| audio → text | 37.74 | 20.00 | 36.67 | 34.74 |
| text → audio | 33.06 | 15.56 | 33.33 | 42.01 |
| video → text | 30.22 | 17.78 | 26.67 | 38.70 |
| text → video | 26.38 | 22.22 | 37.78 | 49.11 |

## 3. What changes when the easy cues disappear?

- **Recording.** In Greatest Hits the sound beats 75.1% of rival videos. Against other hits in its own recording it beats 53.8%. The similarity scores barely change under a within-recording shuffle. The [same-query comparisons](rivals.csv) show where the test is possible.
- **Duration.** On the same 263 EPIC-Contact events, matching duration makes audio → video harder than matching the recording. The ordering reverses for video → text. Four people support this comparison. See the [crossed comparisons](crossed.csv) and [fixed windows](windows.csv).
- **Combining inputs.** On 263 EPIC-Contact queries from four people, adding EAT audio to words reduces video rank error from 22.86% to 19.13% against all rivals. Among similar-length alternatives in the same recording, the error rises from 32.45% to 35.37%. Adding audio from CLAP instead gives 30.74%. All three sound encoders beat their unrelated replacements. See [paired changes](complement.csv) and [what the wrong sound can supply](contact-cues.csv).
- **Language.** Several events can share one description. Accepting any copy of the phrase changes the task. Compare [exact and phrase matches](descriptions.csv) and [unseen descriptions](withheld.csv).
- **Interference.** Field covers two sessions in one home. Its perceived clarity was never measured as a signal-to-noise ratio. A comparison across datasets cannot isolate background noise. The [mixture experiment](background-paired.csv) adds another recording to the same event. In the [replacement test](fixed-interference.csv), an unrelated sound cut to the length of each contact still beats 65.05% of rival videos on 257 events. When the same replacement lasts 1.5 seconds on every query the win rate must be 50%, since each candidate is correct once.
- **Motion.** Reversing frames and repeating one frame answer different questions. Compare the [visual input tests](encoders.csv) with [within-event timing](timing.csv). Neither test establishes that the encoder represents the force of contact.

## 4. What is actually learned?

CKA and cosine neighbors survive a rigid rotation of an entire space. Retrieval needs a correspondence. The training pairs that orient a map can supply information absent from a fit using geometry alone. See [paired and unpaired retrieval](retrieval.csv), [first solver runs](rosetta.csv), [rerun discrepancies](replay.csv) and [changes of coordinates](rotation.csv). The main table here uses the full paired fit. In the replay table, compare by dataset, query, target, fold, method and seed.

On 505 EPIC-Contact audio → video searches the supported paired map preserved ranks and top-three membership when we changed axes and refit. For the unpaired solver, rank error shifted from 43.25% to 42.84%, yet 758 of 1,515 top-three places went to different videos. We tested one choice of axes. Unpaired reruns also vary in some smaller samples, even without changing axes.

A score above chance after shuffling can arise from recording, duration, text reuse or residual means. A weak match can also reflect a silent action or a description supplied by someone who saw the video. This study measures recoverability under specific encoders and comparisons. It cannot rank environments by cleanliness or set a ceiling on what other models could recover.

## 5. Recompute the paired search scores

Save [six.json](six.json) and [retrieval.csv](retrieval.csv) in the same directory. The following Python 3 snippet checks all 36 directions from the released ranks. It needs no media or additional packages. Each query has its own gallery size. The two Field folds have different sizes, so the calculation scores each event before taking a mean.

```python
import csv
import json
from statistics import mean

with open("retrieval.csv", encoding="utf-8") as handle:
    expected = {(r["dataset"], r["query"], r["target"]): r
                for r in csv.DictReader(handle)
                if r["map"] == "paired" and r["fold"] == "all"}
with open("six.json", encoding="utf-8") as handle:
    data = json.load(handle)

count = 0
for sample in data["datasets"]:
    sizes = [f["test"] for f in sample["folds"]]
    for direction, result in sample["directions"].items():
        row = expected.pop((sample["id"], *direction.split("-")))
        scores = {"foscttm": [], "top1": [], "top3": []}
        for event in result["events"]:
            size = sizes[event["fold"]]
            rank, tied = event["rank"], event["ties"]
            # The rank is the midpoint of all tied places, including the true one.
            ahead = rank - (tied + 1) / 2
            scores["foscttm"].append((rank - 1) / (size - 1))
            for k in (1, 3):
                seats = min(tied, max(0, k - ahead))
                scores["top" + str(k)].append(seats / tied)
            count += 1
        for metric, values in scores.items():
            assert len(values) == int(row["queries"])
            assert abs(mean(values) - float(row[metric])) < 1e-10
assert count == 4716 and not expected
print("Verified 36 directions and", count, "query ranks")
```

This check reconstructs the reported hit rates and rank errors. It does not refit the maps, verify the underlying media, or reconstruct the geometry from the embeddings. Those operations need the original inputs.

[All rank estimates](retrieval.csv) · [All neighborhood estimates](neighbor-scale.csv) · [CKNNA checks](cknna.csv) · [Matched budgets](gallery.csv) · [Encoders and splits](study.pdf)
