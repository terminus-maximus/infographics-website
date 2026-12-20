# Author a Battle Tip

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

## Review and test

Use Node 22.12 or newer in a clean development copy with the repository dependencies. Use a fresh output directory for an isolated build. Keep the local preview bound to loopback.

```sh
npm run check
npm run check:heroes
npm run check:replays
node --experimental-strip-types --test scripts/battle-tips.test.mjs scripts/bellator-summons.test.mjs scripts/campaign-measurement.test.mjs
node --experimental-strip-types --test scripts/toth-finale.test.mjs scripts/academy-*.test.mjs
OUT="$(mktemp -d)"
npm run build -- --outDir "$OUT"
TM_BUILD_DIR="$OUT" node scripts/check-heroes.mjs --built
npm run check:academy -- --strict --built "$OUT"
node scripts/preview-academy.mjs "$OUT" 4370
```

Try `/heroes/toth/#battle-tips`, `/heroes/toth/?practice=toth-finale#battle-tips` and `/beginner-guide/skill-academy/#arcade`. Check keyboard controls, readouts, narrow phones, motion reduction, retry and assist, the Stats shortcut, Back, reload, storage denial and the fallback text. Confirm the index requests no positions before play.

## Hero updates and patches

The ordinary hero checks and prebuild run the coverage check. Use `npm run --silent check:academy -- --json` for the guide worklist, missing placements and affected map IDs. Pending entries in [academy-pending.json](../src/data/academy-pending.json) request a fresh release check on the specified UTC date. Confirm availability before featuring a hero. A new entry or patch triggers review without blocking unrelated maintenance. Strict acceptance fails on outstanding reviews.

Compare the candidate produced by `npm run --silent check:academy -- --candidate` with [academy-reviewed.json](../src/data/academy-reviewed.json) in a separate file. Inspect every changed lead, supporting hero, rule and affected setup. Raw balance changes can also affect unnamed summons or NPCs. The check flags that uncertainty. Update the verified version only for lessons actually reviewed. Replace the snapshot after the evidence and decisions are recorded, then rerun strict validation. Never generate or approve a new baseline during a build.

A private candidate has no publication authority. Reconcile intervening changes with the site owner, including link changes on the Beginner Guide. Keep the normal site lock, rollback and live verification procedure. Preserve unrelated releases and local answers.

## Measurement

The [v2 adapter](../src/scripts/academyMeasurement.ts) runs once per document on `https://terminusmaximus.com` when the rendered practice area matches the Hero Guide or Skill Academy path. Development and preview hosts stay silent. Campaign and Beginner Guide keep v1. Practice, Daily, Fun and Stats use the existing site tag with its consent and QA handling. Exclude `test / (none) / qa` sessions from reporting. No new storage, tag configuration, choice, typed text or clipboard contents are sent by the adapter.

Run `node --experimental-strip-types --test scripts/academy-measurement.test.mjs scripts/campaign-measurement.test.mjs` with recording tags. To disable v2 separately, restore the `academyMeasurement` export to `disabled` and verify practice and Stats with the sender disconnected.
