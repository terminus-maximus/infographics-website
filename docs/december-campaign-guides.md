# Maintaining the eight campaign guides

The directory at `/campaigns/` pairs each original campaign with its Mirror. The cards and investment tables follow the same required trio from `battles.json`. Match a Mirror hero’s ID to the shard reward in the original Normal battles. The order can differ from the lineup. For example, Godswyl, Burchard and Thoread drop on Octarius 30, 15 and 45 respectively. Keep all eight `#investment-…` destinations, the artwork links and dates, and the Skill Academy link.

A guide opens with its title, short tip, infographic, contents, overview and Battle Tips. Keep the “Find a battle” shortcut and the contents link to the form just before Difficult Stages. A link such as `/campaigns/saim-hann-mirror/?mode=elite&stage=elite%3A39#stage-help` opens one plan. The same query at `#campaign-replays` or `#campaign-replay-filters` opens the comparison. A plan can exist without a recording. On all three replay surfaces, `replayCue` treats zero as a link to the beginning of a video. It does not establish the start of that battle. Preserve the separate authoring record of start confidence. With scripts disabled, the Normal and Elite indexes lead to native disclosures.

## Where a claim comes from

| Claim | Source and check |
| --- | --- |
| Who can enter, who they face and what drops | `scripts/build-campaign-battles.py` reads the approved game manifest, checks the balance file hash and writes `src/data/campaigns/battles.json`. The directory uses all 920 battles. Check `build` and `sourceHash` against the supplied manifest. The 1.45.68 lineup already includes Obael. Keep the tutorial exceptions. |
| What to try on a failed attempt | `src/lib/battle-help.ts` selects a threat present in the mission. The guide content files contain the boss advice and difficult-stage sequences. `difficult-failures.json` pairs each custom sequence with a common mistake. `worked.json` supplies each guide’s opening example and stopping rule. The build checks that stage keys agree. |
| How far to build | `required-recs.json` and `equip_recs.json` hold the editorial targets for both difficulties. Cross-check the workbook, hero cards, badges and all artwork before changing a target. Keep rank, rarity, abilities and equipment separate. |
| Who has a link from their profile | `campaign-hero-profiles.ts` provides curated supporting roles. `GuideLinks.astro` fills in missing reverse links for those roles. It leaves hero scoring and the complete legal list independent. |
| What a player actually cleared | The eight slug JSON files are generated from reviewed campaign CSVs. Reconcile the source export with committed records before importing. Preserve the verified Gold I correction for the four heroes in Octarius Elite 24, video `U2ATMIr-biw`. Keep a whole observed team and one key per campaign, mode, stage and video. |
| What counts in a comparison | `src/lib/campaigns.ts` checks identities, timestamps, slots, roles and complete rank costs. `review.json` isolates unavailable video IDs and unresolved observations. Resolve a hold against footage before clearing it. `campaignAudit` aggregates the eight inputs and the eligible observations separately. |
| What Team Energy estimates | The saved August 3, 2026 Planner snapshot estimates farming energy from Stone I with empty inventory, permanent nodes and a 738-energy daily budget. Sum the ranks shown in one run. Exclude gear, abilities, temporary nodes and battle entry. Stone I costs zero. An unknown or incomplete higher target cannot be priced. |
| What belongs in a lesson | `src/components/battle-tips/` holds the authored boards, legal choices, immediate feedback and separate ungraded exploration. Verify mechanics against the current game version and representative footage. Practice positions illustrate a rule. The linked fight can use a different team. |

## Checks for the next edit

Run from the repository root. Supply the approved manifest for the source check and set `OUT` to a fresh absolute directory outside the synced checkout.

```sh
python3 scripts/build-campaign-battles.py "$GAME_MANIFEST" --check
node --experimental-strip-types --test scripts/battle-tips.test.mjs scripts/campaign-guides.test.mjs scripts/campaign-measurement.test.mjs
npm run check
TZ=UTC npm run build -- --outDir "$OUT"
node --experimental-strip-types scripts/check-campaign-directory.mjs --outDir "$OUT"
```

Check Normal 15 and 30 in Indomitus Mirror, then Elite 38 through 40 in Saim-Hann Mirror. Confirm the three-, four- and five-slot teams, a missing example, a tied minimum, one recorded clear and an alternative team. Verify the filters after reload and Back. Open the original PNG and use the keyboard to return. Check the verdict and retry on the smallest phone, with enlarged text and reduced motion.

For art changes use the editable master and regenerate its family together. Preserve prior social versions. Follow [the date policy](infographic-dates.md) for the separate PNG revision record. Replay research and guide review have their own dates.

`src/scripts/campaignMeasurement.ts` carries one selection through the plan, comparison and filter views. A new stage starts another selection. Preserve the current infographic event. Count a click to a video as an outbound action. It cannot establish playback or a win.

For `campaign_stage_view`, `entry_type=finder` identifies the first visible result of an in-guide form selection. `picker` covers a single stage selected in the replay filters or a replay row opened manually. The initial example and a jump to the form alone emit neither. The directory form, its fixed examples and its shard and material links open shared URLs. They count as `direct` alongside other valid shared links. A direct arrival cannot establish that somebody submitted the directory form. Quick examples and Battle Tips keep their own labels. A repeated submission for the same active selection is deduplicated.

To measure uptake, divide distinct eligible guide sessions with a finder result by all eligible guide sessions. Keep campaign and device splits. A result on screen cannot tell us whether it helped. Compare correct task completion with and without the control while holding the advice and page order constant.
