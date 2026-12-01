> **Archived editorial draft, superseded by the rules study.** See [the current review](README.md).

# Boss Meta monthly review — revised after Dan’s feedback

November 30, 2026. This local editorial draft supersedes the initial recommendation to adopt all 24 formula selections. The live website and production selection policy have not been changed by this revision.

[Open the revised interactive report](boss-meta-comparison.html). It opens on the four revisited slots. Each card compares the October graphic with the retained draft, then expands to show the rejected formula lineup and both teams’ evidence. The “Artwork changes” view shows the three remaining changes, across two bosses. All portraits and the original artwork are embedded for offline use.

## Revised decisions

Dan accepted Hive Tyrant and Riptide, rejected the Dorn, Lion, Magnus and Szarekh substitutions as steps backwards, and explicitly requested retaining Lion’s Aesoth + Dante team. The October retentions for the other three are proposed holding choices; Dan has not separately confirmed those exact replacement lineups as the final monthly selections.

| Slot | Website / formula pick withdrawn from this draft | Revised local draft | Status |
| --- | --- | --- | --- |
| Dorn ALTERNATE | Exitor-Rho, Tan Gi’da, Actus, Vitruvius, Sho’syl; Biovore | Exitor-Rho, Tan Gi’da, Anuphet, Vitruvius, Trajann; Reanimator | Proposed October retention; recent Mythic evidence needed |
| Lion META | Laviscus, Kariyan, Trajann, Aesoth, Vitruvius; Biovore | Laviscus, Kariyan, Trajann, Aesoth, Dante; Biovore | Retain at Dan’s explicit request |
| Magnus META | Kariyan, Trajann, Khârn, Ragnar, Helbrecht; Biovore | Kariyan, Trajann, Khârn, Helbrecht, Dante; Biovore | Proposed October retention; review current Dante / Atlacoya variants |
| Szarekh ALTERNATE | Exitor-Rho, Tan Gi’da, Actus, Vitruvius, Gulgortz; Biovore | Exitor-Rho, Tan Gi’da, Actus, Vitruvius, Âmmuk; Biovore | Proposed October retention; review current AdMech and Battlesuits |

The Magnus Atlacoya/Helbrecht ALTERNATE remains the existing editorial choice. These retentions leave **21 of 24 October slots unchanged**. The remaining three artwork changes are:

- **Hive Tyrant ALTERNATE:** Battlesuits/PBC becomes Exitor-Rho, Tan Gi’da, Anuphet, Vitruvius, Âmmuk with Reanimator. Keep the limited-evidence label: only two qualifying runs, both L5.
- **Riptide META:** the October AdMech ALTERNATE moves to META.
- **Riptide ALTERNATE:** the October Neuro META moves to ALTERNATE. The pair is unchanged and effectively tied by the ranking method, 111.0695 versus 111.0157; no meaningful damage advantage is established.

## Why the four selections were reconsidered

All numbers below use the same frozen November 30 inputs and unchanged scoring method. Recent counts mean recorded dates within 90 days of the November 30 anchor. YouTube dates are upload dates; Raidman dates are battle dates. These are observations of recorded evidence, not a verified adoption survey or a character-investment-adjusted performance comparison.

| Slot | Formula score → retained score | Total runs, formula → retained | Within 90 days, formula → retained | What matters |
| --- | --- | --- | --- | --- |
| Dorn ALTERNATE | 99.23 → 45.51 | 28 → 3 | 1 → 3 | Older team covers four tiers; retained team has only three L4 runs. The large score gap cannot establish the winner at Mythic tiers. Retention is provisional, not a calculated win. |
| Lion META | 120.69 → 108.47 | 81 → 121 | 3 → 80 | Dante has 26 M3 runs versus one. Removing the sole Vitruvius M3 run selects Dante; both source-only diagnostics also select Dante. |
| Magnus META | 130.25 → 116.97 | 43 → 46 | 3 → 7 | Dante has 25 M2/M3 runs versus seven for Ragnar. Ragnar’s stable score does not establish that the older lineup belongs in the current guide. The wider current-team comparison remains open. |
| Szarekh ALTERNATE | 83.81 → 73.33 | 24 → 5 | 0 → 2 | Gulgortz’s latest evidence is August 5; Âmmuk’s is November 8. The 180-day diagnostic selects Âmmuk, but the 90-day diagnostic selects Battlesuits. Five total Âmmuk runs remain limited support. |

Lion has the strongest direct case for withdrawing the proposed substitution. Dorn has the largest evidence gap. Keeping these distinctions visible avoids treating all four editorial retentions as equally established by the data.

## What the initial review got wrong

The original review established that the implementation reproduced its policy and that many selections survived small input changes. It then treated that numerical stability as sufficient reason to put those selections into the monthly guide. That recommendation was too strong. Stability under a formula is not evidence that the formula identifies the current meta.

The existing 90-day half-life acts on observations **inside each exact team and tier**. Performance is a normalized weighted mean, `sum(index × freshness) / sum(freshness)`. If all evidence in that group ages together, its numerator and denominator decline by the same factor. The group’s mean does not fall just because the whole group is old. Older runs can still affect relative performance within a group, but a tier represented only by old runs retains its stage importance.

Coverage counts every observed tier, regardless of the age or volume of its evidence. Support uses lifetime raw replay count, capped at ten. The separate staleness factor only starts 120 days after the team’s newest record. One recent record can therefore keep a team with a mostly old evidence mix inside that grace period. The newer-within-5% preference applies only after those scores are calculated and cannot bridge a larger historical score advantage.

This is a structural limitation for a monthly guide. Merely lowering the half-life or widening the 5% band should not be tuned to force four preferred outcomes. A higher score also does not mean an equivalent percentage damage improvement.

## Further analysis and proposed monthly workflow

1. **Review recent contenders across all 12 bosses.** Compare exact lineups on common tiers and a common recent period, report older evidence separately, and retain explicit “insufficient evidence” results. Prioritize Dorn Mythic coverage, Magnus Dante / Atlacoya variants and Szarekh AdMech versus Battlesuits. The present review has not collected new replays or verified current game mechanics.
2. **Evaluate age in support and coverage.** Prototype recent effective support and evidence-age-aware tier coverage, then examine every changed boss. Avoid giving a full tier’s influence to one isolated record without making that limitation explicit. Stage baselines should be evaluated on a compatible time period too.
3. **Keep recommendations separate from raw rankings.** A dated editorial selection should record its exact team, rationale, evidence and review trigger. Do not inflate scores to make a retained choice look like the formula winner. This is a proposal, not a new production policy.
4. **Make monthly choices persistent before release.** The current nightly importer recalculates formula picks. Any future website change must encode the reviewed selection policy or explicit decisions in the production workflow; changing the displayed summaries alone would be overwritten. Nightly challenger flags rather than silent replacement of retained editorial teams are a proposed workflow change, not an implemented automation change.

A blanket 90-day cutoff is not ready to adopt: the existing sensitivity run leaves Hive Tyrant and Tervigon without eligible selections and changes the Magnus and Szarekh archetypes. Likewise, these four provisional decisions do not complete a fresh current-meta search across all 24 slots.

## Sources, history and reproducibility

The complete library contains 3,985 entries. The frozen ranking audit uses 3,199 qualifying L4–M3 recordings: 1,747 YouTube and 1,452 Raidman. Its 3,199 single-replay removal trials and 16 sensitivity scenarios remain unchanged. Those trials describe the original formula selections, not the newly retained editorial draft teams.

The October baseline is commit `a56bbe2`, visually checked against all 12 panels of the October 24 artwork. The earlier artwork commit `e0184bf` still had stale companion JSON, so its JSON is not used as the baseline.

- [Editorial decisions and frozen candidate evidence](editorial-review.json): binds to the analysis SHA-256; contains the four pairs, actual scores, counts, dates and tier evidence.
- [Unchanged computational audit](analysis.json) and [October snapshot](october-team-summary.json).
- [Superseded initial written recommendation](initial-formula-review.md) and [archived initial HTML comparison](initial-formula-comparison.html).
- [Audit script](../../../scripts/review-boss-meta.py), [report builder](../../../scripts/build-boss-meta-report.mjs), [HTML template](../../../scripts/templates/boss-meta-report.html).
- [Current production policy](../../../src/data/boss-meta-policy.json) and [maintained integration workflow](../../raidman-integration.md).

The candidate evidence in `editorial-review.json` was extracted from the saved scoring audit and exact replay IDs after checking its source hashes against `analysis.json`. Counts within 90 days were calculated from those replay dates. The HTML builder checks the analysis binding, policy and graphic hashes before embedding the saved data; it does not recalculate recommendations or alter production inputs.

Rebuild the report from this saved review:

```sh
node scripts/build-boss-meta-report.mjs
```

For a new monthly computational audit, choose a new output folder and explicit baseline:

```sh
python3 scripts/review-boss-meta.py --baseline-commit a56bbe2 --output docs/research/NEW-REVIEW-DIRECTORY
```

The report builder also requires that month’s explicit `editorial-review.json` decisions; generating an audit alone does not produce an editorial recommendation. The original audit refuses to overwrite an existing analysis without `--overwrite`.

An earlier local cleanup corrected only the explanatory Magnus override text in the policy, generated scoring audit and manifest. That text describes the current production formula’s Ragnar META; it does not authorize the revised draft. This editorial revision changes only local research/report files. No numeric score, production team selection, hero rating, source replay, artwork, nightly automation or published page was changed; no commit, push or deployment was performed.
