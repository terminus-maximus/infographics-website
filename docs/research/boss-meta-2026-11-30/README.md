# Boss Meta monthly update — approved 90-day rule

Dan approved the 90-day tier-support recommendation on November 30, 2026. It is implemented in the shared ReplayLibrary calculator and was published in commit `eba5734`. Cloudflare deployment succeeded; 48 live pages and the sitemap matched the verified build.

[Open the approved comparison report](boss-meta-comparison.html). It defaults to the approved rule, shows all 24 choices against the previous website or October graphic, and retains the earlier models for comparison.

The policy uses two qualifying exact-team runs within 90 days, freshness-weighted tier baselines and performance, and a tier-support discount. META is the highest-scoring team and ALTERNATE the highest-scoring different archetype for every boss. A missing slot can use the same rules over 365 days, explicitly labelled historical; unsupported slots remain empty. There are no named-team overrides or Magnus exception.

The adopted results include Neuro/Z’Kar on Dorn ALTERNATE, Aesoth/Dante on Lion META, Dante/Helbrecht on Magnus META, Battlesuits/Reanimator on Magnus ALTERNATE and Battlesuits/Biovore on Szarekh ALTERNATE. Riptide is Neuro META and AdMech ALTERNATE.

Twenty slots use current evidence. Both Hive Tyrant and Tervigon slots use historical fallback. All 24 choices, scores and counts match the tested 90-day study. The complete 3,985-entry library remains intact; ranking uses 910 current records plus 39 additional fallback records.

The earlier historical test favoured the simpler 180-day formula for next-month damage ordering. Dan chose the 90-day tier-support policy to prioritise current evidence. This approval supersedes the study’s earlier recommendation to hold the policy decision; it does not change the recorded test results.

## Current artifacts

- [Approved HTML comparison](boss-meta-comparison.html)
- [Approval and implementation binding](approved-rule.json)
- [Production policy](../../../src/data/boss-meta-policy.json)
- [Maintained import/nightly workflow](../../raidman-integration.md)
- [Research results and limitations](rules-study/README.md)

Rebuild the active report with `node scripts/build-boss-meta-rules-report.mjs`. Recalculate production with `npm run import:raidman`. The report is bound to this adoption snapshot and must be rebound deliberately after a later refresh.

## Preserved research history

The original audit, model results and editorial drafts remain unchanged as historical evidence. Their original policy, calculator and data files were checksum-archived under `../LocalDatabase/research/boss-meta-90-day-2026-11-30/before/`; `rules-study/frozen-inputs.json` maps those files. Research rebuilds use these snapshots after production changes.

- [Original formula review](initial-formula-review.md)
- [Superseded editorial-retention draft](editorial-retention-review.md)
- [Pre-specified model design](rules-study/design.json) and [results](rules-study/results.json)
- [October baseline](october-team-summary.json)

The nightly Raidman automation now references the approved method; its schedule is unchanged. The 02:30 YouTube job does not write Boss Meta selections. Hero ratings, non-Raid guide relationships, source recordings and artwork are preserved.
