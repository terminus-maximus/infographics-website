# Raidman integration and Boss Meta

Implemented and approved for publication on November 30, 2026.

## Scope and evidence

The Replay Library combines its reviewed YouTube export with public Raidman
metadata from Shattered Legions, Iron Forks and Public Library. Only main Guild
Raid bosses are integrated. Side bosses are excluded at intake and export.
The initial catalog contains 1,694 distinct main-boss recordings, bringing the
combined website library to 3,983 replays. Four hashes appear in two libraries
and are counted once. The 284 side-boss records in the research capture are not
part of the integrated catalog.

Raidman entries use `raidman:<hash>` identities, a separate source catalog and
`SOURCE_REPLAY` status. They never enter the YouTube master or acquire its manual
review status. The public website receives metadata and original viewer links;
it does not host battle recordings. Source metadata includes recorded battle
date, rather than YouTube's upload date. Damage remains source-reported.
The replay-link logo is Raidman's original blue helmet SVG, copied unchanged
from `https://tacticus-raidman.com/helmet-svgrepo-com.svg` on November 30, 2026.
It is also the logo used in Raidman's site header; its embedded SVG Repo
attribution is preserved in `public/images/replay-library/RaidmanLogo.svg`.
The preceding 30-record pilot validated raw replay identity/date; it did not
independently recompute damage. Cross-platform footage overlap remains unresolved.

No damage, age, team or tier threshold filters the imported main-boss catalog.
Unmatched five-hero compositions remain Unclassified. Boss Meta retains its
separate completeness, stage and minimum-support eligibility requirements.

## Hero icon display order

`src/lib/replayHeroOrder.ts` learns the presentation order from all complete
five-hero `VALID_REPLAY` YouTube rows in the current website export. Raidman
never supplies ordering votes. The Replay Library and Boss Meta cards/examples
use the same resolver; source catalogs, scoring inputs, classifications and
Machines of War are unchanged.

- For an exact five-hero lineup, use its most frequent full YouTube order,
  regardless of boss, tier or Machine of War. Resolve equal vote counts
  lexically, never by source arrival order.
- For an unseen lineup, use the nearest YouTube lineups by shared hero count,
  within its existing archetype when available. Unclassified teams need at
  least three shared heroes; borrowing an order does not classify them.
- Choose the five-hero order that agrees with the most observed pairwise
  precedences in those examples. Resolve ties by mean YouTube slot, then name.
  Heroes absent from those examples follow the known heroes alphabetically.
  With insufficient reference overlap, alphabetize the entire lineup.

This runs at build time, so subsequent YouTube exports and nightly Raidman
additions automatically receive the rule without rewriting either source.
The shared display model also resolves occasional conflicting YouTube orders.
On November 30, all 1,696 Raidman rows change display order: 1,523 use exact
YouTube templates, 148 use related templates, and 25 use the alphabetical
fallback. Eleven of 2,289 YouTube rows adopt their lineup's majority convention:
seven Aesoth/Kharn, three Kharn/Dante, and one Vit/Dante. In particular, the
Laviscus/Aesoth/Kharn lineup reads Lav, Kari, Traj, Aesoth, Kharn. All 24 current
Boss Meta cards already match their modal YouTube order, and every linked replay
now matches its card. No team selections or scores change.

`npm run check:replays` covers source isolation, exact and inferred orders,
conflicts, deterministic fallbacks, complete catalog membership preservation,
and ordering agreement between every Boss Meta card and replay example.

## Boss Meta rule

Dan approved `2026-11-30-recent90-v1` after the monthly rules study. This
supersedes the initial November 30 recency/5% policy and both Magnus exceptions.
Dan approved `2026-11-30-recent90-v2`, reducing the support prior from 2 to
1.25 following his Ghaz review. The only selected
team changes on the November 30 snapshot are Ghaz's META/ALTERNATE swap;
the other 22 selections retain their exact heroes and Machines of War.

Dan approved `2026-12-29-recent90-v3` on December 29. It uses a universal
support prior of 0.15 and tier weights of 0.80, 0.90, 1.00, 1.10 and 1.20
from L4 through M3. Replay eligibility, windows and Alternate rules stay the same.
`src/data/boss-meta-policy.json` is authoritative. ReplayLibrary's
`src/boss_meta.py` dispatches to `src/boss_meta_recent.py`; its legacy calculator
remains available only to reproduce archived research policies.

- Use complete L4–M3 main-boss records within 90 days of the common source-date
  anchor. An exact five-hero/MoW team needs at least two records in that window.
- Normalize damage against the freshness-weighted median of the same boss and
  stage within the same window. Freshness halves every 90 days.
- Calculate the team's freshness-weighted average relative damage for each tier.
  Its tier-support factor is `sum(freshness) / (sum(freshness) + 0.15)`.
- Score `100 * sum(tier importance * tier support * relative damage) / sum(tier
  importance for all boss tiers observed in the window)`. Missing team tiers
  contribute zero. Read the five weights from the policy.
- Select the highest score as META, then the highest score from a different
  classified archetype as ALTERNATE. Break ties by exact identity. Apply this
  rule to every boss with no named-team or boss-specific exceptions.
- Fill only a missing slot with the same method over 365 days. Preserve an
  existing 90-day META and require a different-archetype alternate. Retain
  historical provenance in the exports and show the window beside the replay
  count. Hive Tyrant and Tervigon omit the additional fallback callout at Dan's
  request; this is a display preference, not a scoring exception. If no team qualifies, leave the
  slot empty. Never fill missing evidence through a manual team choice.

The newest complete qualifying source record supplies the common anchor before
known data-quality exclusions. Explicit anchors are supported for reproducible
checks; the nightly no-change path does not advance the anchor without new data.
Unclassified contenders that could change a current or fallback selection stop
export for review. Replay counts are recordings, not independent players.

`BossMeta_Scoring.json` records every score, window, tier-support value, selection
and fallback. Its distinct ranking-record/source totals deduplicate overlap
between the 90- and 365-day computations. Summary statistics and ranking examples
use the selected team's window. Supplemental L1–L3 examples also stay in that
window and never affect statistics. The full Replay Library is not date-filtered.

At adoption, all 24 choices, scores and evidence counts match the study's
90-day case: 20 current slots and four historical slots (both Hive Tyrant and
Tervigon choices). There are 910 recent records and 39 additional records used
by the fallback calculations, with the full 3,985-entry library preserved.
These numbers are an adoption record, not constraints on future imports.

The previous policy, calculator and source snapshots are checksum-verified under
`../LocalDatabase/research/boss-meta-90-day-2026-11-30/before/`. The monthly report
and machine-readable approval record are in `docs/research/boss-meta-2026-11-30/`.

The Ghaz follow-up is recorded separately under
`../LocalDatabase/research/boss-meta-ghaz-weighting-2026-11-30/`. It compares
shared support-prior settings and single-replay removals on the same snapshot.
This is sensitivity analysis, not an independent predictive backtest. Maximum
damage remains a descriptive statistic; a single best run does not receive an
extra ranking weight. No calculator code or boss-specific scoring rule changed.

## Local refresh

From the adjacent ReplayLibrary checkout, reuse a captured source snapshot:

```sh
python3 -m src.raidman_ingest --capture data/pilots/raidman-impact-2026-11-30
```

For an explicitly requested later source refresh:

```sh
python3 -m src.raidman_ingest --refresh
```

Intake saves source response receipts and verifies capture hashes before writing
`data/raidman/replays.json` and its manifest. It currently reuses the source
constants and capture helpers in `src/raidman_pilot.py`; retain that module.

Then, from this website checkout:

```sh
npm run import:raidman
npm run check:raidman
npm run check:replays
npm run check
npm run build
```

The website importer rebuilds the catalog, all Boss Meta selections, examples and
audit, then refreshes only Raid-category hero guide appearances. It preserves
hero scores and all other guide relationships. It creates first-write backups
under ReplayLibrary's `backups/raidman-integration-2026-11-30` directory.

These commands never commit, push, deploy or change the YouTube master. Regular
YouTube release exports do not automatically recalculate Boss Meta: run the
explicit importer when a ranking refresh is intended. The deployed site builds
from checked-in JSON; the adjacent ReplayLibrary checkout is needed only for
local intake, recalculation and source validation.

## Nightly refresh

The Codex automation runs at 3 AM in America/Los_Angeles every day, using this
main checkout and the adjacent ReplayLibrary checkout. It checks all three
public libraries, adds new main-boss recordings, recalculates Boss Meta using
the published policy, and publishes validated changes through the existing
GitHub and Cloudflare Pages release process. It never adds side bosses, changes
the policy, or edits the YouTube master or hero scores.

Coordinate with the 2:30 AM YouTube job using ReplayLibrary's existing
`SupervisorRunLock` at `data/staging/supervisor/supervisor.lock`. Hold the lock
through the source snapshot, import, validation and Git transaction. A lock
probe followed by an unlocked write is insufficient. If the lock stays busy,
defer the run without changing either schedule.

Before refreshing, save the current catalog, manifest, generated website data,
source hashes, Git state and selected teams in a dated run directory under
ReplayLibrary's `data/staging/raidman-nightly/`. Keep source capture receipts.
Compare identities across all three libraries, count shared hashes once, and
preserve the existing catalog if a capture is incomplete, conflicting, or would
remove an archived recording. Dan approved one narrow exception on December 3:
`src.raidman_ingest` may accept a capitalization-only `player_name` difference
when the replay hash and nonempty underlying player ID match in both
receipt-verified captures, and all other substantive metadata agrees. Preserve
the entire archived row, including its accepted spelling and source links;
record the observed spelling in the local manifest's
`accepted_name_case_variants`. Missing identity evidence, other name changes,
source loss and other metadata changes remain blocking errors. The collector
checks these conditions before replacing its catalog or manifest. Exercise the
rule with `python3 -B -m unittest discover -s tests -p test_raidman_reconcile.py`
from ReplayLibrary. A creator may have entries on both YouTube and Raidman;
matching a creator name alone never merges or proves duplicate battles.

Ignore receipt timestamps and evidence checksum
churn when deciding whether new replay content exists. If nothing new is found,
preserve the existing published files and record a successful no-change run.

For new records, run the documented intake and importer, then `check:raidman`,
`check:replays`, Astro checks and the production build with `TZ=UTC`. Confirm all
replay examples resolve, required artwork exists, and only Raid guide
appearances changed in hero research. The integration tests exercise freshness, tier support, fixed date anchors,
window boundaries, distinct source counts, historical fallback and universal
alternate selection using controlled examples. The November 30 selections are
an adoption record, not a permanent constraint on later evidence.
Unclassified contenders or unknown mappings need review, never invented data
or a silently changed formula.

Stage only the Raidman catalog/export manifest, three generated Boss Meta JSON
files, necessary Raid guide appearance changes, and any verified new replay
portraits. Preserve unrelated work and never broadly stage, reset, or stash.
On a pre-commit failure, restore only this run's unchanged-since-write outputs
from their backups. Retain a successful local commit if pushing fails, and
reconcile it before retrying. Confirm the exact remote commit, Cloudflare
deployment and live content before counting additions as published. Save the
new replay counts by library, selected-team changes, checks and release evidence
with the run record.

## Initial integration validation (before the 90-day rule)

- All 24 preferred selections and scores reproduced to ten decimal places.
- Seven integration tests: source boundaries, references, artwork, weighted
  average, support eligibility, staleness and the general Avatar selection rule.
- Four Replay Library client tests passed; full Library suite: 191 passed.
- Astro: 261 files checked, zero errors, warnings or hints.
- Production prebuild checks and the 198-page build passed.
- Browser verified source filtering, Avatar and Cawl team cards, and mixed-source
  replay examples.
- Original YouTube master SHA-256 remains
  `af9c4140a3c4302dc5799a62295e38794dfb111c3bc11a50b199da5d06af6d33`.

The existing full hero importer also picks up unrelated current guide changes;
it is deliberately not part of this narrowly scoped refresh.

## Approved 90-day rule validation

Run `npm run check:raidman`, `npm run check:replays`, `npm run check`,
`TZ=UTC npm run build` and `node scripts/check-heroes.mjs --built` after a policy
refresh. Validate all selected-window examples, evidence-window labels and hero guide
appearances. Keep the YouTube master, Raidman catalog, hero scores and non-Raid
relationships unchanged during a rule-only update.

The Raidman automation prompt now defers to this versioned policy and describes
the 90-day rule without the obsolete 5%/Magnus instructions. Its schedule and
reporting preferences are unchanged. The 02:30 YouTube job does not write Boss
Meta selections; the explicit website importer recalculates both-source evidence.
