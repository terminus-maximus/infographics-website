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

## Boss Meta rule

`src/data/boss-meta-policy.json` is the versioned policy. The reusable calculation
lives in the adjacent ReplayLibrary checkout's `src/boss_meta.py`.

- Normalize damage against the median for that boss and stage.
- Within each exact team and stage, use a recency-weighted average with a 90-day
  half-life, dividing by the sum of weights.
- Retain stage importance, stage coverage, minimum two replays and the existing
  support multiplier, capped at ten replays.
- After 120 days without a new qualifying replay, apply a gradual score penalty
  with a 365-day half-life beyond the grace period.
- Within each archetype, choose the newest variant scoring at least 95% of the
  leader. Break equal dates by score, then team identity. Keep its actual score.
- Rank the archetype representatives for Meta and Alternate selections.

The newest complete qualifying replay supplies the common date anchor. There is
no Avatar-specific override. The pre-existing Magnus Atlacoya editorial alternate
is preserved and disclosed separately. Unclassified contenders that could alter
the selected archetypes stop export for review.

The November 30 result reproduces all 24 choices and scores from the preferred
comparison. Avatar uses Laviscus/Kariyan/Trajann/Gulgortz/Aesoth with Biovore, and
Neurothrope/Abraxas/Ahriman/Abaddon/Archimatos with Z'Kar as Alternate. Cawl keeps
Laviscus ahead of Neuro. The Aesoth variant's score is below Vitruvius's but within
the general 5% band; its score is not artificially increased.

`BossMeta_Scoring.json` contains the full audit. Summary cards display raw damage
statistics, with the ranking score and source counts labeled separately. The
older infographic is collapsed and explicitly labeled as previous selections.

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

## Validation recorded November 30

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
