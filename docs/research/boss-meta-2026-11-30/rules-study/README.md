> **Subsequent decision:** Dan approved the 90-day tier-support variant. It is implemented locally with the uniform different-archetype rule and labelled 365-day fallback. See [the adoption record](../README.md). The original study conclusions and historical test numbers below are preserved, not rewritten to imply that the approved variant won the historical comparison.

# Boss Meta: general rules study — November 30, 2026

[Open the interactive comparison](../boss-meta-comparison.html). It contains three primary models, six parameter checks, two universal alternate definitions, website/October baselines and evidence for all 24 slots. The initial view shows the new support model as an experimental candidate, not an adopted recommendation.

## Result and recommendation

We can generate all 24 choices with **zero named-team overrides and zero boss-specific alternate exceptions**. The new support model automatically selects Aesoth + Dante for Lion and Dante + Helbrecht for Magnus. It still selects the older Actus/Sho’syl alternate for Dorn and selects Battlesuits/Biovore for Szarekh. It does not reproduce all four editorial retentions, and we have not tuned it to do so.

**Do not adopt a replacement scoring policy on this evidence alone.** The simple 180-day version of the existing formula has the best next-month ordering agreement in this study, while the support model directly addresses thin or old tier evidence. Those are different strengths. Matching preferred Lion/Magnus outcomes is not sufficient validation. The complete candidate is available for review; the live site, importer, nightly automation, source libraries and hero scores are unchanged.

Use a **different-archetype alternate for every boss** as the default study definition, consistent with the guide’s general two-archetype design. If the desired product is instead the next-best different five heroes, the report shows that choice uniformly too. It brings Ragnar back as the Magnus alternate under the new model and replaces Neuro with another Laviscus variant on Avatar. There is no hidden Magnus carve-out.

## Models specified before calculating the outputs

1. **General control:** production formula, with its manual override and Magnus same-archetype exception removed. Reproduces the exception-free shared calculator’s scores and selections. The 90-day half-life, lifetime support/coverage and newer-within-5% preference remain.
2. **Recent 180:** the same general formula, but using only records within 180 days of the common anchor. Baselines, support and coverage all use that window. No named overrides.
3. **Supported 180:** 180-day evidence, a 90-day half-life, freshness-weighted stage medians and performance, and a tier-support discount. No separate lifetime support multiplier, staleness grace or newer-within-band preference.

All three preserve the same L4–M3 importance weights and minimum of two exact-team records. The two existing invalid-record exclusions remain data-quality exclusions, not team preferences. Unclassified lineups can inform stage baselines, but cannot be selected until classified; none reaches a primary model’s selection-changing threshold.

For model 3, within each team and tier:

```text
freshness = 2 ** (-age_days / 90)
effective_support = sum(freshness)
tier_support = effective_support / (effective_support + 2)
relative_damage = freshness-weighted mean(damage / weighted stage median)
score = 100 * sum(stage_importance * tier_support * relative_damage)
              / sum(stage_importance for boss tiers observed in the window)
```

Missing team tiers contribute zero. Two fresh-equivalent observations give half a tier’s weight. That prior is a transparent research assumption; checks use one and four as alternatives. The score is an evidence-discounted ranking index, not a damage prediction or calibrated confidence probability. Do not compare absolute scores across the three models.

If a finite-window model cannot fill a slot, it tries the same method over 365 days and labels the result **historical fallback**. An already selected current-window META remains in place; the fallback only fills a missing slot. If evidence is still insufficient, no team is selected. None of the three primary models needs a fallback on November 30. The 90-day sensitivity case uses the fallback for both Hive Tyrant and Tervigon slots.

## Historical check

Training cutoffs are June 30, July 31, August 31, September 30 and October 31. Only recorded dates on or before a cutoff enter training; the next calendar month supplies the comparison. These are retrospective archive tests, not claims that every record had actually been ingested by those dates. YouTube dates refer to upload, not necessarily battle, time.

Pairs must be eligible and classified in every primary model and have at least two future replays per team on a shared tier. Future performance is compared only on those common tiers, normalized within the future boss-tier pool. The metric measures whether each model’s training score orders the pair in the same direction. Accuracy is averaged equally across boss-month cells, not weighted by how many pairs a heavily recorded boss contributes.

**228 pair cases, 38 boss-month cells, 10 bosses.** Hive Tyrant and Tervigon have no usable pair cases.

| Model | Next-month ordering agreement |
| --- | ---: |
| Existing formula, no exceptions | 69.8% |
| Existing formula, 180-day evidence | 75.1% |
| Recent evidence with tier support | 71.2% |

These percentages are descriptive. Repeated teams and pairs are correlated; maps and investment are not adjusted; upload dates differ from battle dates; team choice determines which future recordings exist. Missing future recordings are not failures. These results neither establish statistical superiority nor certify a current meta. The support model’s coverage/reliability objective is also broader than predicting pairwise raw damage order.

Selected teams with at least two follow-up records in the next month: control **56/112**, recent-180 **59/112**, support **61/112**. This is evidence availability, not a win rate or performance metric.

## What changes under the support model

It changes **11 website slots**, or **nine slots compared with the October graphic**. All 24 selections come from general rules. The four provisional/manual retentions from the previous local draft are not inputs.

- **Lion META:** Aesoth + Dante automatically. Its 26 M3 recordings and broad recent evidence replace the Vitruvius team’s one-record M3 contribution as the winning evidence profile.
- **Magnus META:** Dante + Helbrecht automatically. **ALTERNATE:** Laviscus, Kariyan, Trajann, Khârn, Atlacoya with Biovore, under the same different-archetype rule used elsewhere. The previously forced Helbrecht/Atlacoya team is no longer selected.
- **Dorn ALTERNATE:** still Exitor-Rho, Tan Gi’da, Actus, Vitruvius, Sho’syl with Biovore (**28.49**). Neuro is close (**27.25**). The October Anuphet/Trajann/Reanimator team is **19.93**, with only three L4 runs. A 60-day half-life or 90-day window selects Neuro. Do not label the October retention a rules-derived result.
- **Szarekh ALTERNATE:** Battlesuits with Biovore, with five of six runs within 90 days. The simpler recent-180 model selects Âmmuk instead. Neither outcome is forced.
- **Ghaz, Riptide and Tervigon:** the selected pair is retained relative to the website but META/ALTERNATE order swaps. The larger new score gaps reflect evidence discounting, not measured equivalent damage gaps.
- **Mortarion ALTERNATE:** Exitor-Rho, Tan Gi’da, Actus, Helbrecht, Aleph-Null with Biovore replaces Neuro. Only three of its 13 runs fall within 90 days.

## Every candidate slot

Counts below use the 180-day candidate window, not lifetime counts.

| Boss | META | ALTERNATE |
| --- | --- | --- |
| Avatar | Laviscus / Kariyan / Trajann / Gulgortz / Aesoth; Biovore — 50 runs, 27 within 90 days | Neurothrope / Abraxas / Ahriman / Abaddon / Archimatos; Z’Kar — 15 runs, 3 within 90 days |
| Cawl | Laviscus / Kariyan / Trajann / Khârn / Dante; Biovore — 181 runs, 76 within 90 days | Neurothrope / Abraxas / Ahriman / Abaddon / Archimatos; Z’Kar — 27 runs, 12 within 90 days |
| Dorn | Laviscus / Kariyan / Trajann / Gulgortz / Vitruvius; Biovore — 32 runs, 16 within 90 days | Exitor-Rho / Tan Gi'da / Actus / Vitruvius / Sho'syl; Biovore — 12 runs, 1 within 90 days |
| Ghaz | Laviscus / Kariyan / Trajann / Aesoth / Vitruvius; Biovore — 98 runs, 35 within 90 days | Farsight / Re'vas / Actus / Darkstrider / Lhykhis; Plagueburst Crawler — 16 runs, 16 within 90 days |
| Hive Tyrant | Laviscus / Kariyan / Trajann / Gulgortz / Atlacoya; Plagueburst Crawler — 7 runs, 1 within 90 days | Exitor-Rho / Tan Gi'da / Anuphet / Vitruvius / Âmmuk; Reanimator — 2 runs, 1 within 90 days |
| Lion | Laviscus / Kariyan / Trajann / Aesoth / Dante; Biovore — 121 runs, 80 within 90 days | Neurothrope / Abraxas / Ahriman / Abaddon / Archimatos; Z’Kar — 38 runs, 11 within 90 days |
| Magnus | Kariyan / Trajann / Khârn / Helbrecht / Dante; Biovore — 26 runs, 7 within 90 days | Laviscus / Kariyan / Trajann / Khârn / Atlacoya; Biovore — 22 runs, 9 within 90 days |
| Mortarion | Laviscus / Kariyan / Trajann / Gulgortz / Atlacoya; Biovore — 223 runs, 57 within 90 days | Exitor-Rho / Tan Gi'da / Actus / Helbrecht / Aleph-Null; Biovore — 13 runs, 3 within 90 days |
| Riptide | Neurothrope / Abraxas / Ahriman / Abaddon / Archimatos; Z’Kar — 36 runs, 22 within 90 days | Exitor-Rho / Tan Gi'da / Anuphet / Âmmuk / Trajann; Reanimator — 8 runs, 6 within 90 days |
| Screamer | Laviscus / Kariyan / Trajann / Gulgortz / Aesoth; Plagueburst Crawler — 41 runs, 34 within 90 days | Exitor-Rho / Tan Gi'da / Anuphet / Vitruvius / Âmmuk; Reanimator — 14 runs, 9 within 90 days |
| Szarekh | Laviscus / Kariyan / Trajann / Gulgortz / Aesoth; Biovore — 127 runs, 50 within 90 days | Farsight / Re'vas / Actus / Darkstrider / Lhykhis; Biovore — 6 runs, 5 within 90 days |
| Tervigon | Laviscus / Kariyan / Trajann / Gulgortz / Atlacoya; Plagueburst Crawler — 4 runs, 1 within 90 days | Exitor-Rho / Tan Gi'da / Anuphet / Vitruvius / Helbrecht; Reanimator — 2 runs, 0 within 90 days |

## Robustness and limitations

- **3,195 single-replay removals:** all potentially influential records inside the 365-day fallback horizon. Every candidate slot is unchanged in every trial except Dorn ALTERNATE (173/179), Hive Tyrant ALTERNATE (30/32), and both Tervigon slots (META 15/18, ALTERNATE 13/18). Removing either of Tervigon’s two AdMech runs leaves no eligible different-archetype alternate. These are stability counts, not probabilities.
- **Six parameter checks:** 60/120-day half-lives, 90/270-day windows and stage priors of one/four. Half-life 60 changes Dorn ALTERNATE. Window 90 changes Dorn and Magnus ALTERNATE and uses Tyranid historical fallbacks. Prior one swaps Tervigon’s order. The other three checks do not change identities.
- **Source-only checks:** YouTube-only changes Dorn ALTERNATE, Hive Tyrant ALTERNATE and Magnus META; Raidman-only changes 13 slots. Magnus’s YouTube-only META is Ragnar/Helbrecht; Raidman-only is Dante/Atlacoya. Combined-source stability does not imply cross-source consensus.
- **Possible overlap:** removing the 11 previously identified Raidman overlap candidates changes no choice. They are review signals, not proven duplicate footage.
- **30 days without new records:** Dorn ALTERNATE changes to Neuro. Other selected identities stay. The effective-support factor ages evidence even when no newer run enters its tier; the shared window can also drop older records.
- **Seven invariant tests:** weighted-median behavior, explicit age decay, no future-record leakage, fallback preserving a current META, boss-name invariance, exclusion of MoW-only alternates and no invented team when evidence is absent.

The sparse-data fallback and universal alternate rule make the process executable without editorial picks. They do not manufacture evidence for under-recorded teams. More current Mythic recordings for Dorn, comparable Magnus variants and the Tyranid bosses would help decide whether a replacement model is better grounded.

## Reproduce and inspect

Run from the website checkout:

```sh
python3 scripts/test-boss-meta-rules.py
python3 scripts/study-boss-meta-rules.py --overwrite
node scripts/build-boss-meta-rules-report.mjs
```

The study refuses to replace results unless `--overwrite` is supplied. It checks all protected source hashes against the frozen November audit before and after analysis. Use a new dated study directory and compatible saved audit when evidence changes. The existing nightly process is unchanged.

- [Pre-specified design](design.json)
- [Full model, sensitivity and temporal results](results.json)
- [Research calculator](../../../../scripts/study-boss-meta-rules.py)
- [Numerical/selection invariants](../../../../scripts/test-boss-meta-rules.py)
- [Report builder](../../../../scripts/build-boss-meta-rules-report.mjs)
- [Unchanged original audit](../analysis.json)
- [Archived editorial retention review](../editorial-retention-review.md)

No score, production choice, replay source, hero rating, artwork, automation, commit or deployment was changed by this study. The earlier pending Magnus explanatory-text correction remains separate and unchanged.
