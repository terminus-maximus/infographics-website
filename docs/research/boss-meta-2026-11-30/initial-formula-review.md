> **Superseded after Dan’s feedback.** This is the initial formula review, preserved as history. Use [the revised monthly review](README.md) and [updated report](boss-meta-comparison.html) for the current draft.

# Boss Meta monthly review — November 30, 2026

The current website already contains the approved November 30 META and ALTERNATE selections. Keep those 24 teams as the monthly draft. Seven exact-team slots differ from the October infographic, across six bosses. The main editorial work is explaining Riptide's near tie, the thin Tyranid samples, and Magnus's deliberate alternate exception. The calculation does not support presenting every slot as equally settled.

This review uses 3,199 qualifying L4–M3 recordings: 1,747 YouTube and 1,452 Raidman. The full library has 3,985 entries. It covers all 12 bosses and all 24 recommendations, using the existing approved policy. No scoring rule, selected team, replay example, hero rating or artwork was changed.

[Open the interactive comparison report](boss-meta-comparison.html) for side-by-side portraits, highlighted substitutions, the Riptide role swap, original graphic panels and expandable evidence notes. It is a portable HTML file with embedded images and needs no network connection to display the comparison.

## Changes from the October infographic

The baseline is the October 24 companion data update, commit `a56bbe2`, checked against all 12 boss panels in the [October artwork](../../../public/images/boss-meta.png). The artwork was committed immediately beforehand in `e0184bf`; the JSON at that earlier commit still contained superseded teams. The saved [October team summary](october-team-summary.json) matches the later companion data and the infographic. Comparing to `e0184bf`'s JSON would overstate the changes.

| Boss and slot | October | Current monthly draft | Assessment |
| --- | --- | --- | --- |
| Dorn ALTERNATE | Exitor-Rho, Tan Gi'da, Anuphet, Vitruvius, Trajann; Reanimator | Exitor-Rho, Tan Gi'da, Actus, Vitruvius, Sho'syl; Biovore | Keep. Stable in the single-replay checks; most supporting evidence is older. |
| Hive Tyrant ALTERNATE | Farsight, Re'vas, Actus, Darkstrider, Lhykhis; PBC | Exitor-Rho, Tan Gi'da, Anuphet, Vitruvius, Âmmuk; Reanimator | Keep provisionally. Only two qualifying L5 replays. |
| Lion META | Laviscus, Kariyan, Trajann, Aesoth, Dante; Biovore | Laviscus, Kariyan, Trajann, Aesoth, Vitruvius; Biovore | Keep, with a specific M3 evidence flag. |
| Magnus META | Kariyan, Trajann, Khârn, Helbrecht, Dante; Biovore | Kariyan, Trajann, Khârn, Ragnar, Helbrecht; Biovore | Keep. The current formula selects Ragnar. |
| Riptide META | Neurothrope, Abraxas, Ahriman, Abaddon, Archimatos; Z'Kar | Exitor-Rho, Tan Gi'da, Anuphet, Âmmuk, Trajann; Reanimator | Keep the formula order, but describe the two archetypes as close options. |
| Riptide ALTERNATE | Exitor-Rho, Tan Gi'da, Anuphet, Âmmuk, Trajann; Reanimator | Neurothrope, Abraxas, Ahriman, Abaddon, Archimatos; Z'Kar | Same two teams; their positions swap. |
| Szarekh ALTERNATE | Exitor-Rho, Tan Gi'da, Actus, Vitruvius, Âmmuk; Biovore | Exitor-Rho, Tan Gi'da, Actus, Vitruvius, Gulgortz; Biovore | Keep, with an older-evidence note. |

The other 17 slots are unchanged. These seven changes reflect the current evidence and current approved method together; they should not all be attributed solely to Raidman. Under the approved method, adding Raidman to today's YouTube pool changes four slots: Hive Tyrant ALTERNATE, Lion META and both Riptide positions. The YouTube-only diagnostic anchors to November 29; the combined calculation anchors to November 30.

## Decisions to carry into the monthly guide

### Riptide is a near tie

AdMech scores **111.0695** from eight qualifying replays; Neuro scores **111.0157** from 44. The gap is 0.0538 ranking points, about 0.048% of the leading score. That is not a measured damage advantage.

Removing one replay at a time from the 174 qualifying Riptide records swaps META and ALTERNATE in 53 trials. A 60-day recency half-life, a 90-day evidence window and a 180-day evidence window also put Neuro first. Both exact teams remain the chosen pair in these checks. The difference does not justify claiming one clearly outperforms the other.

**Recommendation:** keep the existing formula order without adding a boss-specific override. Suggested guide wording: “AdMech and Neuro are effectively tied in the current replay analysis. AdMech takes the META slot by a narrow score lead; Neuro has the larger evidence sample.”

### Hive Tyrant and Tervigon need limited-evidence labels

Hive Tyrant's AdMech ALTERNATE has two L5 recordings: one YouTube and one Raidman. Removing either makes that exact team ineligible and restores the October Battlesuits alternate. The Battlesuits alternative also has only two qualifying records; it is not a better-supported replacement. The seven-record META survives every single-replay removal, but all available qualifying Hive Tyrant evidence is L5.

Tervigon's AdMech META has two L4 recordings, versus four for the Laviscus ALTERNATE. Removing either AdMech recording promotes Laviscus and leaves no eligible different-archetype alternate. Neither selected Tervigon team gains any Raidman support, although nine other Tervigon recordings in the ranking pool come from Raidman. All qualifying Tervigon evidence is L4.

**Recommendation:** retain the current selections and label their evidence as limited. Prioritize new exact-lineup recordings for these slots. Suggested wording: “Current selection from limited replay evidence: Hive Tyrant's alternate and Tervigon's META each have two qualifying runs.” Do not describe the Tyranid choices as demonstrated across Mythic tiers.

### Lion has substantial total evidence but only one M3 run

The Vitruvius META has 81 qualifying replays and scores 120.69 against the Dante variant's 108.47. Its stage counts are L4 **6**, L5 **24**, M1 **50**, M3 **1**. Only three of its 81 recordings are within the last 90 days.

Removing the single M3 recording changes the META to Dante. That record is a reviewed [September 16 replay from Don't Call Me Shirley Tacticus Replays](https://www.youtube.com/watch?v=_0Iz3CfUbwc), showing the Vitruvius lineup on Lion_02 at 1.20M damage. The existing record is accepted evidence; this review checks its recorded metadata and influence, not fresh video playback. The other 507 single-replay removal trials retain Vitruvius.

Both source-only diagnostics select Dante, while the combined evidence selects Vitruvius. Pooling changes stage medians, stage coverage and support; the combined result should not be described as unanimous source agreement.

**Recommendation:** keep Vitruvius under the approved pooled rule. Prioritize corroborating M3 evidence for that exact team and keep Dante visible as a credible variant. A large overall replay count should not conceal the one-record M3 contribution.

### Magnus keeps an explicit editorial alternate

Ragnar/Helbrecht scores **130.25** from 43 replays. Dante/Helbrecht scores **116.97** from 46. The selected Atlacoya/Helbrecht ALTERNATE scores **94.18** from 13 and is fifth among eligible exact teams.

Removing the editorial override while retaining the Magnus same-archetype exception selects Dante/Helbrecht as ALTERNATE. Removing both Magnus exceptions selects Laviscus/Kariyan/Trajann/Khârn/Atlacoya with Biovore at **97.71**. Neither diagnostic changes the current Ragnar META.

**Recommendation:** preserve Dan's approved Atlacoya alternate and its explicit editorial label. Do not call it the formula runner-up. If the monthly guide is intended to show strictly numerical first and second choices, replacing Atlacoya with Dante would be a new editorial decision.

The stale internal reason that said to keep Dante META has been corrected. The policy values, override lineup, numeric scores, ranks and selected teams are unchanged. The generated scoring audit and manifest hashes were updated to carry that explanation consistently.

### Mortarion's Neuro lineup is steadier than its Machine of War choice

The unchanged Z'Kar ALTERNATE has ten YouTube replays, no Raidman replays and no qualifying recording newer than July 26. Seven of the ten come from the same YouTube uploader label. It scores **87.42**; the same five heroes with Exo score **82.06** from 21 replays, latest August 15.

Removing any one of the ten selected Z'Kar recordings changes the alternate to the Exo version. The ten affected trials retain the same Neurothrope/Abraxas/Ahriman/Yazaghor/Roswitha heroes. A 7.5% close-score band or a 90-day staleness grace also selects Exo. Restricting evidence to 180 days instead selects an AdMech alternate, illustrating how much the current Neuro result draws on older evidence.

**Recommendation:** retain Z'Kar under the existing rule, avoid claiming a settled Machine of War advantage, and prioritize fresh recordings for the Neuro lineup. The 262-record Laviscus META is unchanged in all single-replay trials.

### Szarekh's alternate is supported by older runs

The Gulgortz AdMech ALTERNATE has 24 records, latest August 5, and scores **83.81**. It survives all 302 single-replay removals and the tested recency-half-life changes. A 180-day-only pool selects the previous Âmmuk variant; a 90-day-only pool selects Battlesuits.

**Recommendation:** keep Gulgortz in the current draft. Seek newer alternate evidence before describing this as a recent breakthrough. The 170-record Laviscus META remains the clear selection in these tests.

## Review of every boss

“Unchanged trials” shows how often both selected slots stayed identical after removing one qualifying replay from that boss. It is a diagnostic count, not a probability or statistical confidence estimate. The detailed audit retains separate counts for each slot and every changed trial.

| Boss | META score and replays | ALTERNATE score and replays | Both slots unchanged | Monthly disposition |
| --- | ---: | ---: | ---: | --- |
| Avatar | 112.67 / 63 | 84.61 / 17 | 314 / 316 | Keep Aesoth and Neuro. Aesoth is 3.22% below the Vitruvius archetype leader and wins through the approved newer-within-5% rule. Two individual removals select Vitruvius instead. |
| Cawl | 118.16 / 203 | 112.20 / 33 | 435 / 435 | Keep Laviscus/Khârn/Dante and Neuro. Both teams have evidence across all five ranking stages. |
| Dorn | 102.73 / 39 | 99.23 / 28 | 179 / 179 | Keep Laviscus and the Actus/Sho'syl AdMech alternate. The score gap is modest; the alternate has only one replay within 90 days. |
| Ghaz | 120.56 / 16 | 113.39 / 114 | 309 / 309 | Keep Battlesuits and Laviscus. All 16 selected Battlesuits records are within 90 days. The Raidman-only diagnostic differs, so retain both-source context. |
| Hive Tyrant | 112.68 / 7 | 65.18 / 2 | 30 / 32 | Keep provisionally; alternate has minimum support and evidence is L5-only. |
| Lion | 120.69 / 81 | 104.70 / 38 | 507 / 508 | Keep Vitruvius and Neuro; flag the sole M3 META record for corroboration. |
| Magnus | 130.25 / 43 | 94.18 / 13 | 285 / 285 | Keep Ragnar META and the approved Atlacoya editorial ALTERNATE. Stability of a forced editorial slot is not independent evidence that it ranks second. |
| Mortarion | 132.90 / 262 | 87.42 / 10 | 455 / 465 | Keep; prioritize newer Neuro evidence and treat its Z'Kar/Exo choice as sensitive. |
| Riptide | 111.07 / 8 | 111.02 / 44 | 121 / 174 | Keep the formula order, describe a near tie. |
| Screamer | 106.56 / 43 | 86.11 / 14 | 176 / 176 | Keep Laviscus/PBC and AdMech/Reanimator. Both have recent support; the alternate's evidence covers M1 and M2. |
| Szarekh | 114.16 / 170 | 83.81 / 24 | 302 / 302 | Keep; alternate needs fresher evidence. |
| Tervigon | 79.04 / 2 | 77.00 / 4 | 16 / 18 | Keep provisionally; small samples, L4 only. |

## What the checks establish

- Recalculation reproduces the current saved scoring, all 24 teams and their examples. No unclassified contender reaches a selection-changing position.
- **3,199 single-replay removal trials** cover every qualifying record. Each boss-only input was checked against the full production calculation, with an actual other-boss record preserving the common date anchor.
- **16 sensitivity scenarios** examine the two sources separately; 90/180-day evidence windows; 60/120-day recency half-lives; 0%, 3.5% and 7.5% close-score bands; minimum support of three/five; 90/150-day staleness grace; the two Magnus exceptions; and possible cross-platform overlap.
- Omitting all **11 candidate-overlap Raidman recordings** changes no selection under the approved policy. The match rule is deliberately only a review signal: same boss, stage and team; upload zero to 14 days after the battle; damage within the greater of 500 or 0.1%. It does not prove that footage is duplicated.
- Removing the largest source/uploader label for each boss changes selections only for Mortarion, Riptide and Tervigon. These labels do not establish distinct players or independent battles; a YouTube uploader may publish many players' runs.
- Source and production hashes are identical before and after the diagnostic run. The separate Magnus explanation correction changes no computed values. Integration and replay-display checks cover the local metadata correction.

Raw-damage averages remain pooled observations, not investment-adjusted or map-matched predictions. The 5% selection band is an editorial policy threshold, not a confidence interval. A higher ranking score does not express an equivalent percentage damage improvement. These checks review the existing recorded evidence; they do not add new source captures, new gameplay research or independent Raidman damage verification.

## Monthly artwork brief

Use the current 24 saved teams, with the seven substitutions above. Keep all five heroes and the Machine of War together for each slot. Update the month and the evidence credit to cover both YouTube and Raidman. Preserve the existing portrait-order convention.

Recommended compact notes are “Riptide teams closely matched”, “Limited Tyranid replay evidence” and “Magnus alternate is an editorial choice”. Put the fuller explanation on the page, where the supporting replays and sample sizes are available. Do not reinsert the old infographic above the current cards as if it were the latest selection set.

Artwork, public-page copy, scores and published team selections remain unchanged by this review. No commit, push or deployment was performed.

## Evidence and reproducibility

- [Complete analysis and sensitivity results](analysis.json)
- [October companion snapshot](october-team-summary.json)
- [Monthly review script](../../../scripts/review-boss-meta.py)
- [Current team summaries](../../../src/data/BossMeta_TeamSummary.json)
- [Current scoring audit](../../../src/data/BossMeta_Scoring.json)
- [Approved policy](../../../src/data/boss-meta-policy.json)
- [Maintained Boss Meta workflow](../../raidman-integration.md)

Run from the website checkout. Choose a new dated directory for a later review and explicitly select its comparison baseline. The script refuses to overwrite an existing audit without `--overwrite`.

```sh
python3 scripts/review-boss-meta.py \
  --baseline-commit a56bbe2 \
  --output docs/research/boss-meta-2026-11-30
npm run check:raidman
npm run check:replays
```

Rebuild the HTML report from this saved review with `node scripts/build-boss-meta-report.mjs`. Its template is `scripts/templates/boss-meta-report.html`; the report builder embeds the portraits and a compressed copy of the original artwork without modifying the source PNG.

The input hashes and resolved Git commits are recorded in `analysis.json`. The calculator lives in the adjacent ReplayLibrary checkout and is fingerprinted with the evidence. Reusing this command after the source libraries change produces a new analysis; use the saved audit when referring to this November 30 conclusion.
