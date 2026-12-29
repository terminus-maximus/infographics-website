# Author a Battle Tip

See the [Academy expansion and research notes](academy-expansion.md) for campaign recommendations, mode paths, placement games and the build-time training library.

One exercise keeps its ID, position, choices, explanations and practice record across the site. The [catalog](../src/components/skill-academy/catalog.ts) joins the existing Campaign and Beginner lessons to the [reviewed relationships](../src/components/skill-academy/originals.ts). New guide stories use [additions](../src/components/skill-academy/additions.ts). The browser fetches one board at `/practice/<id>.json`.

## A two-choice example

Here is the [Parasite of Mortrex exercise](../src/components/skill-academy/lessons/group-16.json) in the format consumed by [scenario](../src/components/skill-academy/scenario.ts). Use a fresh, stable key for new work. This example is already registered.

```json
{
  "key": "mortrex-choose-a-host",
  "unit": "tyranParasite",
  "supporting": [],
  "skill": "summons",
  "difficulty": "Starter",
  "ability": "BarbedOvipositor",
  "rules": ["BarbedOvipositor", "Mechanical"],
  "goal": "Leave a Ripper Swarm behind",
  "question": "Which kill gives the Parasite of Mortrex a Ripper Swarm?",
  "setup": "The Parasite makes a normal melee attack. Either target dies. The Necron Warrior is Mechanical and the Guardsman is living. No revivals.",
  "takeaway": "Save the finishing blow for a non-Mechanical target. The Rippers use the defeated unit’s hex.",
  "pieces": [[0, 0, "tyranParasite"], [1, 0, "warrior"], [-1, 1, "guard"]],
  "choices": [
    [1, 0, "Warrior", "Defeat the Mechanical enemy.", "No Rippers.", "A Mechanical target cannot host Rippers, even when the Parasite itself gets the kill."],
    [-1, 1, "Guardsman", "Defeat the living enemy.", "One Ripper Swarm.", "The Parasite kills the non-Mechanical unit it targeted and summons a swarm in its place."]
  ],
  "answer": 1
}
```

1. State which turn, skill level, assumptions and exclusions decide the outcome. The short adapter assumes level 60 and no relics. Use the shared [Lesson and Frame types](../src/components/battle-tips/position.ts) directly for multi-step sequences or a different setup. Record the supporting source, game version, reasoning and rejected possibilities. Hold an unresolved mechanic and advance other lessons.
2. Each choice gives axial hex coordinates, a label, an accessible description, the result and the reason. The answer index starts at zero. Check reach, occupancy, triggers and consequences for **each** choice. The structural validator cannot adjudicate tactical advice.
3. Register a small group once in [batches](../src/components/skill-academy/batches.ts). The adapter sets the guide owner as primary, the guide as origin, rank 1 and placements `hero` and `academy`. For another rank, a co-lead or a different placement, set the [Addition fields](../src/components/skill-academy/records.ts) explicitly in additions. For a guide exclusive, use `places: ['hero']` and `feature: {tyranParasite: 1}` on its single entry. For Academy alone use `places: ['academy']` and an empty `feature`. Only primary heroes can receive a featured rank. Keep one to three consecutive ranks per guide.
4. List the IDs of **all** supporting heroes, including opponents. Add specific abilities and traits to `rules`. A supporting appearance is searchable under Featuring. Add an optional `replayGuide` only for a reviewed campaign stage. Keep existing source fragments and replay destinations. Assign `family` only to comparable positions.
5. Preserve older IDs in [paths](../src/components/skill-academy/paths.ts) and [daily editions](../src/components/skill-academy/daily.ts). Keep daily lineups and first attempts stable for rounds in progress. Change the pool via a new edition with a future UTC boundary. Keep normal practice, mirrored replays and daily scoring separate. A changed solution needs a fresh identity and a migration plan for old links.

## Finding and resuming games

The [home page](../src/components/skill-academy/AcademyHome.astro) offers one immediate game and a search field. The [directory](../src/components/skill-academy/directory.ts) builds hero, skill and mode lists from a [text index](../src/components/skill-academy/gameIndex.ts). Keep positions out of the index. The picker shows six games or twelve heroes at a time. A result has a normal game URL, so opening it in another tab still works.

The [navigation code](../src/components/skill-academy/navigation.ts) saves the selected control and scroll position in the current history entry. Each new board replaces the same entry. One **Back** returns to the original search, list or guide, even after a change of topic. Search text only lives in the open page. The local bookmark under `tm.academy.resume.v1` holds the practice route. Daily Challenge and Just for Fun leave that bookmark alone.

The [play loop](../src/components/skill-academy/playLoop.ts) supplies both **Next** on the board and **Continue** on the home page. A numbered campaign follows the guide’s Normal, Elite or boss order. The stage suffix distinguishes two battles that share a board. Advancing to an already solved or revealed board starts a fresh attempt once the position loads. The previous clear still counts. An ordinary reload restores the current attempt.

Heroes start with their featured games. Supporting appearances form a separate set. In a hero, mode, skill or filtered search, advance to the next unsolved game across the entire set, including later pages. At the end, offer two direct game links. Give earlier unsolved games priority when someone started partway through. Only claim a set is solved when the player has cleared it.

After a solve, the player can read the next goal and advance in one tap. The player can also move on after **Show me why** without receiving a clear. The browser can preload the next board after a solve. It skips this on data saver, while offline or when a player has a choice of topics. Preloading never records an attempt.

## Review and test

Use Node 22.12 or newer in a clean development copy with the repository dependencies. Use a fresh output directory for an isolated build. Keep the local preview bound to loopback.

```sh
npm run check
npm run check:heroes
npm run check:replays
node --experimental-strip-types --test scripts/battle-tips.test.mjs scripts/bellator-summons.test.mjs scripts/campaign-measurement.test.mjs
node --experimental-strip-types --test scripts/academy-*.test.mjs
OUT="$(mktemp -d)"
npm run build -- --outDir "$OUT"
TM_BUILD_DIR="$OUT" node scripts/check-heroes.mjs --built
npm run check:academy -- --strict --built "$OUT"
node scripts/preview-academy.mjs "$OUT" 4370
```

Try `/heroes/toth/#battle-tips`, `/heroes/toth/?practice=toth-shot#battle-tips` and `/beginner-guide/skill-academy/#arcade`. Check keyboard controls, readouts, narrow phones, motion reduction, retry and assist, the Stats shortcut, Back, reload, storage denial and the fallback text. Confirm the index requests no positions before play.

Open a game from the second page of a search, advance twice and use Back. The original result should have focus even when Continue links to the same game. Check that **Indomitus Elite 37** from a guide returns to its open battle card, **Wave 1** finds only the first wave, and Guild War links return to the original team.

On a fresh profile, play **Indomitus 19** through **20** and continue through **26** and **27**, which share a puzzle. Confirm **75** leads directly to Elite or the bosses. Search for **Kariyan** and play through all 17 lead games. Both **Featuring Kariyan** and **Guild Raid · Laviscus** should start a game. Check the third featured game on his Hero Guide also leads straight to game four.

## Hero updates and patches

The ordinary hero checks and prebuild run the coverage check. Use `npm run --silent check:academy -- --json` for the guide worklist, missing placements and affected map IDs. Pending entries in [academy-pending.json](../src/data/academy-pending.json) request a fresh release check on the specified UTC date. Confirm availability before featuring a hero. A new entry or patch triggers review without blocking unrelated maintenance. Strict acceptance fails on outstanding reviews.

Compare the candidate produced by `npm run --silent check:academy -- --candidate` with [academy-reviewed.json](../src/data/academy-reviewed.json) in a separate file. Inspect every changed lead, supporting hero, rule and affected setup. Raw balance changes can also affect unnamed summons or NPCs. The check flags that uncertainty. Update the verified version only for lessons actually reviewed. Replace the snapshot after the evidence and decisions are recorded, then rerun strict validation. Never generate or approve a new baseline during a build.

A private candidate has no publication authority. Reconcile intervening changes with the site owner, including link changes on the Beginner Guide. Keep the normal site lock, rollback and live verification procedure. Preserve unrelated releases and local answers.

## Measurement

The [v2 adapter](../src/scripts/academyMeasurement.ts) runs once per document on `https://terminusmaximus.com` when the rendered practice area matches the Hero Guide or Skill Academy path. Development and preview hosts stay silent. Campaign and Beginner Guide keep v1. Machine exercises in the Academy send the machine slug in `machine_slug`. Hero exercises retain `hero_slug`. Practice, Daily, Fun and Stats use the existing site tag with its consent and QA handling. Exclude `test / (none) / qa` sessions from reporting. No new storage, tag configuration, choice, typed text or clipboard contents are sent by the adapter.

### From a Campaign Guide into practice

The [journey fields](../src/scripts/academyJourney.ts) use `journey_version=1` alongside the existing campaign and Academy measurement versions.

| Event | When it counts |
| --- | --- |
| `campaign_academy_click` | An Academy link was activated on an individual guide or the Campaigns directory. The event uses the same document ID as that guide's Battle Tips. Navigation clicks can also appear in `nav_click`. Count each activation once. |
| `academy_entry` | One Academy document opened, including arrivals with no play. The Academy creates its own `guide_view_id` and reuses it on subsequent answers in that document. |
| `academy_answer` with `surface=academy` | Someone submitted an answer, right or wrong. Only these answers carry both the entry fields and the step fields. Opening a board, warming the next map, following a link or restoring an answer cannot add a game. |

`entry_campaign` identifies the referring campaign or `hub` for the directory. `entry_placement` distinguishes stage help, difficult stages, investment advice, bosses, strategy tips, hero cards, Battle Tips, the tip continuation button, courses, recommendations, the directory and site navigation. `entry_target` identifies the specific battle, hero, game, course or menu section. The guide adds only a controlled placement to the fragment on activation. The Academy validates the referrer and catalogue destination, then removes that label without adding a history entry. A guide referral without a usable label stays `unknown`. Other arrivals, including reloads, use `other` with no campaign. No cross-page visitor key, internal campaign parameter or new browser storage is required.

### Following an answered game

`step_source` identifies how the answered board opened. Use `next` for the in-game Next action, `manual` for a search result, finder or list, `related` for a suggested next topic, `quick` for Play now or Continue, `entry` for a direct board landing, `history` for history navigation or reload and `replay` for Practise again. Keep the first answer to each step when comparing continuation methods. Preserve retries for accuracy reporting.

For a numbered campaign, group by `topic_id` (for example `campaign-indomitus`), `step_mode` (Normal or Elite) and `step_number` within the same Academy visit. The boss sequence has its own mode. Other games use the visible hero, supporting role, course, set, skill or search position. Search results use the constant topic `search` and filtered lists retain their group ID. Neither includes the player's text.

Keep the original distinct `lesson_id` metric for historical comparison. Indomitus 26 and 27 share a lesson, so answering 26–29 gives four numbered stages and three distinct lessons. Replaying 27 adds neither a stage nor a new lesson. To measure solves, use the correct-answer flag separately. Exclude entire QA sessions, including `academy_release` and `academy_journey_qa`.

Run `node --experimental-strip-types --test scripts/academy-journey.test.mjs scripts/academy-play-loop.test.mjs scripts/academy-measurement.test.mjs scripts/campaign-measurement.test.mjs` with recording tags. To disable the two new signals separately, disconnect `connectAcademyLinks` and `academyMeasurement.enter`. The existing v2 adapter and guide exercises still work independently.
