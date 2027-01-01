import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { assembleCampaignEvents, contentDigest, parseRequiredHeroes, requiredHeroColumns } from '../src/lib/campaign-events-editorial.mjs';
import { classifySupportHero, lowestSeenSupportIds, investmentSupportIds, observationCoverage, qualifiesForThreshold, qualifiesForE30Team, qualifiesForE30Target, validateCampaignEvents } from '../src/lib/campaign-events-validation.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const base = JSON.parse(read('src/data/campaign-events/guides.json'));
const csv = read('src/data/campaign-events/required-heroes.csv');
const rewardIcons = JSON.parse(read('src/data/campaign-events/reward-icons.json'));
const ruleIcons = ['path-lock', 'borrow-hero', 'own-trio', 'three-medals'].map(key => '/images/campaign-events/basics/' + key + '.webp');
const data = assembleCampaignEvents(base, csv);
const infographicRevisions = JSON.parse(read('src/data/infographicRevisions.json'));
const canonical = JSON.parse(read('src/data/lre/fabius.json'));
const livePortraits = JSON.parse(read('src/data/heroes/round-portraits.json'));
// Frozen rule-manifest identities; these are distinct from ordinary campaign requirements.
const requiredByEvent = {
  'dark-angels': ['necroSpyder', 'necroDestroyer', 'necroPlasmancer'],
  sisters: ['worldTerminator', 'worldEightbound', 'worldExecutions'],
  'death-guard': ['adeptRetributor', 'adeptHospitaller', 'adeptCanoness'],
  admech: ['deathBlightlord', 'deathBlightbringer', 'deathPutrifier'],
  tyranids: ['ultraInceptorSgt', 'ultraApothecary', 'ultraTitus'],
  tau: ['genesBiophagus', 'genesMagus', 'genesKelermorph'],
  'blood-angels': ['orksRuntherd', 'orksNob', 'orksWeirdboy'],
};
assert.deepEqual(validateCampaignEvents(data), [], 'Public guide content must satisfy the evidence contract');
assert.equal(data.snapshot.characterBuild, canonical.characterBuild, 'Roster must identify its canonical character build');
// Repeatable Legendary materials on the current seven paths. Gold medals award separate equipment.
for (const { slug, rewards } of data.events) {
  assert.deepEqual(rewards.legendaryFarms.map(item => [item.stage, item.normalStage]),
    [['13B', undefined], ['23', '29'], ['25B', undefined]], slug + ' Legendary farming stages');
  assert.equal(new Set(rewards.legendaryFarms.map(item => item.name)).size, 3);
  for (const { name } of rewards.legendaryFarms) {
    assert.ok(rewardIcons[name] && existsSync(resolve(root, 'public' + rewardIcons[name])), slug + ' icon for ' + name);
  }
}
assert.deepEqual(data.events.filter(g => g.rewards.legendaryFarms.some(i =>
  i.stage === '25B' && i.name === 'Archeotech Bionics')).map(g => g.slug).sort(), ['admech', 'death-guard']);
assert.equal(data.events.find(g => g.slug === 'tyranids').rewards.legendaryFarms.find(i => i.stage === '23').name,
  'Synaptic Augmentation');
// Hash editorial content only: approval state and later artwork metadata do not alter copy.
assert.equal(data.snapshot.contentHash, contentDigest(data), 'Content hash covers the assembled CSV and guide data');
const researchBuilds = data.events.flatMap(event => event.research.builds);
assert.equal(researchBuilds.filter(build => build.kind === 'clear').length, 22, 'All reviewed attempts remain available, including the new cpunerd replay');
assert.equal(researchBuilds.filter(build => build.kind === 'clear').flatMap(build => build.heroes).length, 100, 'All visually recovered hero observations remain available');
const creatorRecommendations = researchBuilds.filter(build => build.kind === 'recommendation');
assert.equal(creatorRecommendations.length, 6, 'One infographic panel per event, without duplicate source records');
assert.equal(creatorRecommendations.flatMap(build => build.heroes).length, 31, 'All infographic rows remain available, including the Tyranid support pool');
assert.equal(creatorRecommendations.filter(build => qualifiesForE30Team(build, [])).length, 5, 'Five complete infographic teams are accepted under Dan’s explicit assumption');
assert.equal(creatorRecommendations.filter(build => qualifiesForE30Target(build, [])).length, 5, 'Only the five complete infographic teams can set Lowest Seen');
assert.ok(creatorRecommendations.every(build => build.resultBasis === 'editorial_assumption'), 'Editorial acceptance does not turn an infographic into an observed result');
const tyranidPool = data.events.find(event => event.id === 'tyranids').research.builds.find(build => build.kind === 'recommendation');
assert.equal(tyranidPool.teamComplete, false, 'A six-hero recommendation cannot invent a particular five-hero team');
assert.equal(qualifiesForE30Target(tyranidPool, []), false, 'The six-hero investment pool is an alternative, not Lowest Seen');
assert.ok(researchBuilds.filter(build => build.kind !== 'configuration').flatMap(build => build.heroes).length >= 109, 'Existing reports and profiles remain alongside the packet additions');
for (const event of data.events) {
  assert.ok(event.research.lowestSeen.recordIds.every(id => {
    const build = event.research.builds.find(build => build.id === id);
    return qualifiesForE30Target(build, event.requiredHeroIds);
  }), `${event.id}: headline must use three-medal E30 evidence`);
}
assert.ok(!JSON.stringify(data).includes('Stone 1'), 'The excluded ordinary Stone 1 Azkor victory must not be imported');
const tauResearch = data.events.find(event => event.id === 'tau').research;
assert.equal(tauResearch.builds.find(build => build.stageId === '24').outcome, 'win_only');
assert.ok(tauResearch.lowestSeen.recordIds.every(id => id.includes('e30')), 'Ordinary E24 win cannot become the T’au three-medal benchmark');
const judh = tauResearch.builds.find(build => build.stageId === '30').heroes.find(hero => hero.heroId === 'genesKelermorph');
assert.equal(judh.rank.value, 'D2');
assert.equal(judh.active.value, null, 'An unordered ability pair must not be assigned an active value');
assert.match(judh.unassignedAbilities, /47\/44/);
const xybia = tauResearch.builds.find(build => build.stageId === '30').heroes.find(hero => hero.heroId === 'genesMagus');
assert.equal(xybia.rank.value, 'D2');
assert.equal(xybia.reportedRank.value, 'D1', 'Conflicting written rank stays separately attributed');

// Launch previews preserve unknown thresholds and never manufacture clear-backed tiers.
const bloodAngels = data.events.find(event => event.id === 'blood-angels');
assert.equal(bloodAngels.evidenceStatus, 'awaiting-clears');
assert.deepEqual(lowestSeenSupportIds(bloodAngels), []);
assert.deepEqual(investmentSupportIds(bloodAngels), ['orksWarboss', 'orksBigMek']);
assert.deepEqual(bloodAngels.research.builds, []);
assert.deepEqual(bloodAngels.observations, []);
assert.ok([...bloodAngels.requiredHeroes, ...bloodAngels.supportingHeroes].every(hero => Object.values(hero.lowestSeen).every(field => field.value === null)));
assert.ok(bloodAngels.supportingHeroes.every(hero => hero.tier === 'C' && hero.tierRecordIds.length === 0));
assert.ok(bloodAngels.requiredHeroes.every(hero => hero.safeBetScenarios[0].provisional));
assert.deepEqual(bloodAngels.requiredHeroes.map(hero => [hero.heroId, ...['rank', 'active', 'passive'].map(key => hero.safeBetScenarios[0].investment[key].value)]), [
  ['orksRuntherd', 'D3', 50, 50], ['orksNob', 'D3', 1, 36], ['orksWeirdboy', 'D3', 50, 50],
]);
assert.equal(bloodAngels.rewards.source.gameVersion, '1.45.68');
assert.equal(bloodAngels.rewards.source.preview, false);
assert.deepEqual(bloodAngels.rewards.chestShards, [{ hero: 'Mephiston', initialTotal: 290, repeatQuantity: 10 }]);
assert.deepEqual(bloodAngels.rewards.equipment.map(item => [item.name, item.stage]), [['Relic Power Fist', '25B'], ['Vitarus', '30']]);
assert.equal(bloodAngels.stageRules.find(stage => stage.stageId === '23').deploymentLimit, 3);
assert.equal(bloodAngels.stageRules.find(stage => stage.stageId === '24').deploymentLimit, 5);
assert.equal(bloodAngels.stageRules.find(stage => stage.stageId === '26').deploymentLimit, 3);
assert.equal(bloodAngels.stageRules.find(stage => stage.stageId === '30').lightningVictoryRounds, 5);

// Source format does not change tier eligibility; E30 still requires three medals.
const tierCase = structuredClone(data.events.find(event => event.id === 'tau'));
const earlierVideo = tierCase.research.builds.find(build => build.id === 'tau-e24-e2D-4AcrIwY-attempt1');
assert.equal(classifySupportHero(tierCase, 'tyranParasite').tier, 'B', 'Reddit E6 three-medal report promotes Parasite');
assert.ok(classifySupportHero(tierCase, 'tyranParasite').tierRecordIds.includes('tau-e6-mochifujicat'));
assert.equal(classifySupportHero(tierCase, 'tyranTyrantGuard').tier, 'B', 'Attributed progression use retains its unnumbered-stage scope');
assert.equal(classifySupportHero(tierCase, 'tyranWingedPrime').tier, 'B');
assert.equal(classifySupportHero(tierCase, 'genesPrimus').tier, 'S', 'Lowest Seen membership takes precedence over other stages');
// Isolate this record so other genuine Winged Prime reports cannot mask a failed control.
tierCase.research.builds = [earlierVideo];
earlierVideo.kind = 'player_report';
assert.equal(classifySupportHero(tierCase, 'tyranWingedPrime').tier, 'B', 'An attributed report qualifies alongside creator video');
earlierVideo.kind = 'clear'; earlierVideo.outcome = 'unknown';
assert.equal(classifySupportHero(tierCase, 'tyranWingedPrime').tier, 'C');
earlierVideo.outcome = 'win_only'; earlierVideo.stageId = '30';
assert.equal(classifySupportHero(tierCase, 'tyranWingedPrime').tier, 'C', 'An ordinary E30 win is neither A nor B');
earlierVideo.outcome = 'three_medal';
assert.equal(classifySupportHero(tierCase, 'tyranWingedPrime').tier, 'A', 'Another complete E30 three-medal team qualifies for A');
earlierVideo.kind = 'player_report'; earlierVideo.teamComplete = false;
earlierVideo.heroes = earlierVideo.heroes.filter(hero => hero.heroId === 'tyranWingedPrime');
assert.equal(classifySupportHero(tierCase, 'tyranWingedPrime').tier, 'A', 'An explicit E30 three-medal support report need not transcribe all five heroes');
earlierVideo.outcome = 'unknown'; earlierVideo.resultBasis = null;
assert.equal(classifySupportHero(tierCase, 'tyranWingedPrime').tier, 'C', 'A failed or unestablished result cannot create an A tier');
const tyranidTierCase = structuredClone(data.events.find(event => event.id === 'tyranids'));
assert.equal(classifySupportHero(tyranidTierCase, 'ultraCalgar').tier, 'A', 'Calgar remains an E30 alternative outside the five-hero Lowest Seen team');
assert.equal(classifySupportHero(tyranidTierCase, 'bloodIntercessor').tier, 'B', 'Historical community use is retained without assigning a current stage');
assert.deepEqual(tyranidTierCase.research.lowestSeen.recordIds, ['tyranids-e30-mtz3r0']);
tyranidTierCase.research.builds = [tyranidPool];
assert.equal(classifySupportHero(tyranidTierCase, 'ultraCalgar').tier, 'A', 'The accepted infographic pool alone supports A, never S');
assert.match(classifySupportHero(tyranidTierCase, 'ultraCalgar').rationale, /pair is unspecified/);
assert.equal(classifySupportHero(data.events.find(event => event.id === 'admech'), 'worldTerminator').tier, 'C', 'Wrask’s unresolved campaign difficulty does not establish Extremis use');

// CSV owns the required trio and Lowest Seen support pair; edits and blanks survive.
const serialize = rows => [requiredHeroColumns, ...rows.map(row => requiredHeroColumns.map(key => row[key]))].map(row => row.map(value => /[",\r\n]/.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value).join(',')).join('\r\n') + '\r\n';
const rows = parseRequiredHeroes(csv);
assert.equal(rows.length, 35);
const updatedBenchmarks = {
  'death-guard': {
    primary: 'death-guard-e30-cpunerd-gold1', previous: 'forgotten-saber-2026-08-death-guard',
    alternatives: ['forgotten-saber-2026-08-death-guard', 'death-guard-e30-nVUWrm03pmM-attempt1', 'death-guard-e30-T4dIqaN1gQM-attempt1', 'death-guard-e30-packet-DG-01'],
    values: [['Vindicta', 'D3', '50', '50'], ['Isabella', 'D3', '44', '50'], ['Roswitha', 'G1', '48', '35'], ['Celestine', 'G1', '35', '35'], ['Helbrecht', 'D3', '44', '50']],
  },
  tyranids: {
    primary: 'tyranids-e30-mtz3r0', previous: 'tyranids-e30-131Zxf-1b_E-attempt1',
    alternatives: ['tyranids-e30-131Zxf-1b_E-attempt1', 'tyranids-e30-seventhsolar', 'tyranids-e30-tinuva450', 'forgotten-saber-2026-08-tyranids'],
    values: [['Bellator', 'D3', '50', '36'], ['Incisus', 'D3', '45', '44'], ['Titus', 'G2', '41', '41'], ['Dante', 'D3', '44', '53'], ['Mephiston', 'D3', '44', '50']],
  },
};
for (const [id, update] of Object.entries(updatedBenchmarks)) {
  const guide = data.events.find(event => event.id === id);
  assert.deepEqual(guide.research.lowestSeen.recordIds, [update.primary]);
  assert.deepEqual(guide.research.previousLowestSeenRecordIds, [update.previous]);
  const build = guide.research.builds.find(build => build.id === update.primary);
  assert.deepEqual(build.heroes.map(hero => [data.characters[hero.heroId].name, hero.rank.value, hero.active.value, hero.passive.value]), update.values, `${id}: preserve the submitted five-hero build`);
  for (const [name, rank, active, passive] of update.values) {
    const row = rows.find(row => row.Campaign === guide.displayTitle && row.Hero === name);
    assert.deepEqual([row.LowestSeenRank, row.LowestSeenActive, row.LowestSeenPassive, row.LowestSeenSource], [rank, active, passive, build.sourceUrl], `${id}/${name}: maintained values match the new evidence`);
  }
}
for (const event of data.events) {
  const supportIds = investmentSupportIds(event);
  const eventRows = rows.filter(row => row.Campaign === event.displayTitle);
  assert.equal(supportIds.length, 2);
  assert.equal(eventRows.length, 5, `${event.id}: three required plus two Lowest Seen supports`);
  assert.deepEqual(eventRows.map(row => row.Hero).sort(), [...event.requiredHeroIds, ...supportIds].map(id => data.characters[id].name).sort());
  for (const id of supportIds) {
    const hero = event.supportingHeroes.find(hero => hero.heroId === id);
    const row = eventRows.find(row => row.Hero === data.characters[id].name);
    for (const field of ['rank', 'active', 'passive']) {
      const suffix = field[0].toUpperCase() + field.slice(1);
      assert.equal(String(hero.lowestSeen[field].value ?? ''), row[`LowestSeen${suffix}`], `${event.id}/${id}: CSV owns the support field`);
      assert.equal(String(hero.safeBetScenarios[0]?.investment[field].value ?? ''), row[`SafeBet${suffix}`], `${event.id}/${id}: CSV owns the support estimate`);
    }
  }
}
const supportEdit = structuredClone(rows);
const firstSupport = supportEdit.find(row => row.Campaign === 'Dark Angels' && row.Hero === 'Thothmek');
Object.assign(firstSupport, {LowestSeenRank:'D2', LowestSeenActive:'', SafeBetRank:'A1', SafeBetActive:'51', SafeBetPassive:'', SafeBetNotes:'Use with Anuphet.'});
const supportEdited = assembleCampaignEvents(base, serialize(supportEdit));
const changedSupport = supportEdited.events[0].supportingHeroes.find(hero => hero.heroId === 'necroChronomancer');
assert.equal(changedSupport.lowestSeen.rank.value,'D2');
assert.equal(changedSupport.lowestSeen.active.value,null,'A blank support field must not fall back to research');
assert.equal(changedSupport.safeBetScenarios[0].investment.rank.value,'A1');
assert.equal(changedSupport.safeBetScenarios[0].investment.active.value,51);
assert.equal(changedSupport.safeBetScenarios[0].investment.passive.value,null);
assert.equal(changedSupport.safeBetScenarios[0].provisional,false,'Edited support values replace inferred seeds');
assert.deepEqual(supportEdited.events[0].requiredHeroes,data.events[0].requiredHeroes,'Support edits preserve required-hero values');
assert.deepEqual(validateCampaignEvents(supportEdited),[]);
assert.notEqual(supportEdited.snapshot.contentHash,data.snapshot.contentHash);
assert.equal(assembleCampaignEvents(base, serialize([...rows].reverse())).snapshot.contentHash,data.snapshot.contentHash,'CSV row order must not change the assembled result');
assert.throws(() => assembleCampaignEvents(base, serialize(rows.filter(row => row.Hero !== 'Thothmek'))), /Missing CSV hero/);
assert.throws(() => assembleCampaignEvents(base, serialize([...rows,{...firstSupport,Hero:'Makhotep'}])), /Unknown campaign\/hero/);
const edit = structuredClone(rows);
edit[0].SafeBetRank = 'Gold 1';
edit[0].SafeBetActive = '35+';
edit[0].SafeBetPassive = '26';
edit[0].SafeBetNotes = 'With Anuphet, use \"summons\"\nthen repair.';
const edited = assembleCampaignEvents(base, serialize(edit));
const scenario = edited.events[0].requiredHeroes[0].safeBetScenarios[0];
assert.equal(scenario.investment.rank.value, 'Gold 1');
assert.equal(scenario.investment.active.value, '35+');
assert.equal(scenario.investment.passive.value, 26);
assert.equal(scenario.conditions[0], edit[0].SafeBetNotes);
assert.deepEqual(validateCampaignEvents(edited), []);
assert.deepEqual(edited.events[0].requiredHeroes[1].safeBetScenarios, data.events[0].requiredHeroes[1].safeBetScenarios, 'Editing one hero preserves the others');
assert.equal(scenario.provisional, false, 'Changed CSV values replace the initial inferred placeholders');
assert.equal(data.events[0].requiredHeroes[0].safeBetScenarios[0].provisional, true, 'Unedited inferred placeholders remain distinguishable from approved values');
assert.notEqual(edited.snapshot.contentHash, data.snapshot.contentHash);
const cleared = structuredClone(rows);
for (const row of cleared) for (const field of ['LowestSeenRank','LowestSeenActive','LowestSeenPassive']) row[field] = '';
assert.ok(assembleCampaignEvents(base, serialize(cleared)).events.every(event => event.requiredHeroes.every(hero => Object.values(hero.lowestSeen).every(field => field.value === null))));
assert.throws(() => assembleCampaignEvents(base, serialize([...rows, rows[0]])), /Duplicate CSV/);
assert.throws(() => assembleCampaignEvents(base, serialize(rows.slice(1))), /Missing CSV/);
const invalid = structuredClone(rows); invalid[0].SafeBetActive = '0';
assert.throws(() => assembleCampaignEvents(base, serialize(invalid)), /positive whole number/);
const incomplete = structuredClone(rows); incomplete[0].LowestSeenRank = 'Gold 1'; incomplete[0].LowestSeenScope = '';
assert.throws(() => assembleCampaignEvents(base, serialize(incomplete)), /LowestSeenScope/);
const multiSource = structuredClone(rows); multiSource[0].LowestSeenSource += ' ; https://example.com/other';
assert.throws(() => assembleCampaignEvents(base, serialize(multiSource)), /one public HTTPS URL/);

const asset = (path) => {
  assert.match(path, /^\/images\/[a-zA-Z0-9_./-]+$/, `Asset must use a local public image path: ${path}`);
  assert.ok(!path.includes('..') && existsSync(resolve(root, `public${path}`)), `Missing asset: ${path}`);
};
for (const hero of Object.values(data.characters)) {
  const source = canonical.characters.find((item) => item.id === hero.id);
  assert.ok(source, `Unknown canonical hero ${hero.id}`);
  for (const key of ['name', 'faction']) assert.equal(hero[key], source[key], `${hero.id}: canonical ${key}`);
  assert.equal(hero.portrait, livePortraits[hero.id].src, `${hero.id}: production portrait`);
  asset(hero.portrait);
}
for (const guide of data.events) {
  assert.deepEqual([...guide.requiredHeroIds].sort(), [...requiredByEvent[guide.id]].sort(), `${guide.id}: required heroes must match the event rule manifest`);
  const expected = canonical.characters.filter((hero) => guide.playableFactions.includes(hero.faction)).map((hero) => hero.id).sort();
  assert.deepEqual([...guide.requiredHeroIds, ...guide.supportingHeroIds].sort(), expected, `${guide.id}: complete eligible roster`);
  if (guide.infographic) {
    asset(guide.infographic.src);
    asset(guide.infographic.fullSizeSrc);
    assert.ok(guide.infographic.width > 0 && guide.infographic.height > 0, 'Infographic dimensions required');
  }
}
for (const path of ruleIcons) asset(path);
asset('/images/campaign-event.png');
asset('/images/web/campaign-event.webp');

// Negative controls guard evidence failures that would produce misleading guidance.
const rejected = (label, mutate, pattern) => {
  const copy = structuredClone(data);
  mutate(copy);
  assert.ok(validateCampaignEvents(copy).some((message) => pattern.test(message)), label);
};
rejected('A launch preview cannot acquire a made-up Lowest Seen value', copy => {
  const guide = copy.events.find(event => event.id === 'blood-angels');
  Object.assign(guide.requiredHeroes[0].lowestSeen.rank, { value: 'D3', status: 'editorial', scope: 'E30' });
}, /awaiting-clears Lowest Seen must stay blank/);
rejected('A planned support pair must remain eligible', copy => {
  copy.events.find(event => event.id === 'blood-angels').plannedSupportHeroIds[0] = 'ultraCalgar';
}, /two eligible planned supports/);
rejected('A required hero cannot come from an enemy faction', (copy) => copy.events[0].requiredHeroIds[0] = 'ultraInceptorSgt', /ineligible|eligibility|exactly match/);
for (const tier of ['D', 'F', null]) rejected(`Support tier ${tier} is not allowed`, copy => {
  copy.events[0].supportingHeroes[0].tier = tier;
}, /invalid support tier/);
rejected('A local research path cannot leak into public data', (copy) => copy.events[0].ruleNote = '/Users/research/private/frame.png', /local\/private/);
rejected('A private Discord channel cannot become a public source', (copy) => copy.events[0].sources[0].url = 'https://discord.com/channels/1/2/3', /public HTTPS/);
rejected('A creator recommendation cannot masquerade as an observed rank', copy => {
  copy.events[0].research.builds.find(build => build.kind === 'recommendation').heroes[0].rank.basis = 'observed';
}, /independent field provenance/);
rejected('Removing editorial acceptance disqualifies an infographic target', copy => {
  delete copy.events[0].research.builds.find(build => build.kind === 'recommendation').e30Acceptance;
}, /three-medal E30/);
rejected('An accepted six-hero pool cannot become a complete alternate team', copy => {
  const guide = copy.events.find(event => event.id === 'tyranids');
  const pool = guide.research.builds.find(build => build.kind === 'recommendation');
  pool.teamComplete = true;
  guide.research.e30Teams[0].recordIds.push(pool.id);
}, /three-medal final-stage|support pool/);
rejected('An accepted six-hero pool cannot set Lowest Seen', copy => {
  const guide = copy.events.find(event => event.id === 'tyranids');
  guide.research.lowestSeen.recordIds = [tyranidPool.id];
}, /target must retain a three-medal E30 source/);
rejected('Adding a result label cannot promote an infographic into an E30 clear', copy => {
  const guide = copy.events[0];
  const recommendation = guide.research.builds.find(build => build.kind === 'recommendation');
  Object.assign(recommendation, { stageId: '30', stageBasis: 'observed', outcome: 'three_medal', resultBasis: 'observed' });
  guide.research.e30Teams[0].recordIds.push(recommendation.id);
}, /three-medal final-stage/);
rejected('A populated ability cannot lack field provenance', copy => {
  Object.assign(copy.events[0].requiredHeroes[0].lowestSeen.active, { value: 35, status: 'observed', scope: null, scopeKind: null, stageIds: [], sourceIds: [], clearIds: [] });
}, /scope and provenance/);
rejected('An inferred Safe Bet needs its reasoning', copy => {
  delete copy.events[0].research.safeBetProposal.heroes[0].active.rationale;
}, /adjustment with rationale/);
for (const outcome of ['win_only', 'lightning_only', 'unknown']) rejected(`${outcome} cannot qualify as an E30 target or alternate team`, copy => {
  const guide = copy.events.find(event => event.id === 'tyranids');
  guide.research.builds.find(build => build.id === guide.research.lowestSeen.recordIds[0]).outcome = outcome;
}, /three-medal.*E30|three-medal final-stage/);
rejected('An earlier-stage three-medal clear cannot set the E30 headline', copy => {
  const guide = copy.events.find(event => event.id === 'tyranids');
  guide.research.builds.find(build => build.id === guide.research.lowestSeen.recordIds[0]).stageId = '24';
}, /three-medal.*E30|three-medal final-stage/);
rejected('A recommendation buffer cannot be presented as an observed source value', copy => {
  const guide = copy.events.find(event => event.id === 'admech');
  const hero = guide.research.safeBetProposal.heroes.find(hero => hero.heroId === 'deathPutrifier');
  hero.rank.basis = 'observed';
}, /target field must match/);
rejected('Different team minima cannot form an alleged intact Lowest Seen build', copy => {
  const guide = copy.events.find(event => event.id === 'tyranids');
  const other = guide.research.builds.find(build => build.id === 'tyranids-e30-seventhsolar');
  guide.research.lowestSeen.recordIds.push(other.id);
  guide.research.lowestSeen.heroes.find(hero => hero.heroId === 'ultraApothecary').active = structuredClone(other.heroes.find(hero => hero.heroId === 'ultraApothecary').active);
}, /cannot combine minima/);
const pilotField = (copy, outcome) => {
  const guide = copy.events.find((event) => event.id === 'tau');
  // Isolate the regression fixture from future production observation ordering.
  const pilot = { id: 'regression-win-only', originalClearId: 'regression-win-only', creatorId: 'regression-creator', stageId: '24', scope: 'Extremis 24 only', basis: 'observed', stageIdentity: 'observed', thresholdEligible: false, exclusionReason: null, outcome, lightning: null, requiredHeroesDeployed: true, requiredHeroesSurvived: false, teamIds: guide.requiredHeroIds, sourceIds: [guide.sources[0].id], summary: 'Synthetic regression case', conditions: [] };
  guide.observations = [pilot];
  guide.requiredHeroes[0].lowestSeen.rank = { value: 'Gold 2', status: 'observed', scope: 'Extremis 24 only', scopeKind: 'stage', stageIds: ['24'], sourceIds: pilot.sourceIds, clearIds: [pilot.id], note: null };
};
// The known pilot is a win-only clear with required-hero deaths.
rejected('Win-only clear cannot become Lowest Seen', (copy) => pilotField(copy, 'win_only'), /cannot support lowestSeen/);
rejected('Lightning-only clear cannot become Lowest Seen', (copy) => pilotField(copy, 'lightning_only'), /cannot support lowestSeen/);
rejected('Three-medal label cannot hide required-hero deaths', (copy) => pilotField(copy, 'three_medal'), /cannot support lowestSeen/);
rejected('A single stage cannot establish full-event investment', (copy) => {
  pilotField(copy, 'three_medal');
  const guide = copy.events.find((event) => event.id === 'tau');
  guide.observations[0].requiredHeroesSurvived = true;
  guide.observations[0].thresholdEligible = true;
  guide.requiredHeroes[0].lowestSeen.rank.scopeKind = 'full_event';
}, /full-event scope/);
rejected('Duplicate uploads cannot inflate the clear sample', (copy) => {
  pilotField(copy, 'win_only');
  const guide = copy.events.find((event) => event.id === 'tau');
  guide.observations.push({ ...guide.observations[0], id: 'cross-post' });
}, /cross-posts/);

const eligibleCase = (copy) => {
  pilotField(copy, 'three_medal');
  const guide = copy.events.find((event) => event.id === 'tau');
  guide.observations[0].requiredHeroesSurvived = true;
  guide.observations[0].thresholdEligible = true;
  return guide;
};
rejected('Missing stage identity cannot establish Lowest Seen', (copy) => {
  const guide = eligibleCase(copy);
  delete guide.observations[0].stageIdentity;
}, /cannot support lowestSeen/);
rejected('False threshold eligibility cannot establish Lowest Seen', (copy) => {
  eligibleCase(copy).observations[0].thresholdEligible = false;
}, /cannot support lowestSeen/);
rejected('Missing threshold eligibility cannot establish Lowest Seen', (copy) => {
  delete eligibleCase(copy).observations[0].thresholdEligible;
}, /cannot support lowestSeen/);
// Positive and coverage controls distinguish visible result review from target eligibility.
const evidenceCase = structuredClone(data);
const evidenceGuide = eligibleCase(evidenceCase);
const observation = evidenceGuide.observations[0];
assert.deepEqual(validateCampaignEvents(evidenceCase), [], 'An explicitly eligible, observed exact-stage clear supports Lowest Seen');
assert.equal(observationCoverage(evidenceGuide).threeMedalClears, 1);
observation.stageIdentity = 'player_reported';
assert.equal(observationCoverage(evidenceGuide).reviewedClears, 1, 'Visually reviewed result with reported stage remains in reviewed count');
assert.equal(observationCoverage(evidenceGuide).threeMedalClears, 1, 'Eligible reports share Lowest Seen');
assert.equal(qualifiesForThreshold(observation, evidenceGuide.requiredHeroIds), true);
evidenceGuide.requiredHeroes[0].lowestSeen.rank.status = 'player_reported';
assert.deepEqual(validateCampaignEvents(evidenceCase), [], 'Eligible reported evidence uses the same Lowest Seen category');
observation.stageIdentity = 'inferred';
assert.ok(validateCampaignEvents(evidenceCase).some(error => /cannot support lowestSeen/.test(error)), 'An inferred stage is still not an attributed report');
observation.stageIdentity = 'player_reported';
observation.thresholdEligible = false;
assert.ok(validateCampaignEvents(evidenceCase).some(error => /cannot support lowestSeen/.test(error)));
// Legacy pilot defaults are adapted in memory only; the lead-owned JSON is never written.
const legacyCase = structuredClone(data);
pilotField(legacyCase, 'win_only');
const legacyGuide = legacyCase.events.find((event) => event.id === 'tau');
assert.equal(legacyGuide.observations[0].stageIdentity, 'observed');
assert.equal(legacyGuide.observations[0].thresholdEligible, false);
assert.equal(observationCoverage(legacyGuide).reviewedClears, 1);
assert.equal(observationCoverage(legacyGuide).threeMedalClears, 0);

if (process.argv.includes('--built')) {
  const outputFlag = process.argv.indexOf('--outDir');
  const outDir = outputFlag === -1 ? 'dist' : process.argv[outputFlag + 1];
  assert.ok(outDir && !outDir.startsWith('--'), '--outDir requires a build directory');
  const built = path => read(resolve(root, outDir, path));
  const hub = built('campaign-event/index.html');
  const directory = built('events/index.html');
  const alphabetical = [...data.events].sort((a, b) => a.displayTitle.localeCompare(b.displayTitle, 'en'));
  const paths = alphabetical.map(guide => '/campaign-event/' + guide.slug + '/');
  for (const id of ['game-events', 'ce-events']) assert.ok(directory.includes('id="' + id + '"'), 'Events anchor ' + id);
  const roster = [...directory.matchAll(/<a\b[^>]*class="path"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  assert.deepEqual(roster.map(m => m[1]), paths, 'Events links directly to every path in catalog order');
  for (const id of ['overview', 'guides', 'basics']) assert.ok(hub.includes('id="' + id + '"'), 'Hub anchor ' + id);
  const basics = hub.match(/<section id="basics"[^>]*>([\s\S]+?)<\/section>/)?.[1] || '';
  assert.deepEqual([...basics.matchAll(/<img src="([^"]+)"/g)].map(m => m[1]), ruleIcons);
  assert.ok(!hub.includes('Provisional E30 targets') && !hub.includes('Chest shards'), 'Keep guide-specific details off the hub');
  const shortcuts = [...hub.matchAll(/<a\b[^>]*class="guide-shortcut"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  assert.deepEqual(shortcuts.map(m => m[1]), paths, 'All seven hub shortcuts in catalog order');
  const comparison = [...hub.matchAll(/<a\b[^>]*class="path-line path-row"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  const rewardPaths = paths.map(path => path + '#rewards');
  assert.deepEqual(comparison.map(m => m[1]), [...paths, ...rewardPaths, ...rewardPaths]);
  assert.deepEqual([...hub.matchAll(/name="path-view" value="([^"]+)"[^>]*>([^<]*)<\/label>/g)].map(m => m.slice(1)),
    [['teams', 'Required heroes'], ['farms', 'Shard farms'], ['resources', 'Resources']]);
  assert.deepEqual([...hub.matchAll(/class="path-list" data-view="([^"]+)"/g)].map(m => m[1]), ['teams', 'farms', 'resources']);
  for (const [i, guide] of alphabetical.entries()) {
    const team = comparison[i][2];
    const farms = comparison[i + paths.length][2].replaceAll('&#39;', "'");
    const resources = comparison[i + 2 * paths.length][2].replaceAll('&#39;', "'");
    const names = guide.requiredHeroIds.map(id => data.characters[id].name);
    for (const name of [...names, ...guide.playableFactions]) assert.ok(team.includes(name), guide.slug + ' team ' + name);
    const pathName = guide.slug === 'blood-angels' ? 'Armageddon' : guide.displayTitle;
    const rosterRow = roster[i][2].replaceAll('&#39;', "'");
    assert.ok(rosterRow.includes(pathName) && rosterRow.includes('Play as ' + guide.playableFactions.join(' + ')), guide.slug + ' playable factions');
    assert.equal(rosterRow.includes('Provisional E30 targets'), guide.evidenceStatus === 'awaiting-clears', guide.slug + ' evidence status');
    const portraits = [...rosterRow.matchAll(/<img\b[^>]*src="([^"]+)"[^>]*>([^<]+)/g)];
    assert.deepEqual(
      portraits.map(m => [m[1], m[2].trim()]).filter(([, name]) => name),
      guide.requiredHeroIds.map(id => [data.characters[id].portrait, data.characters[id].name]),
      guide.slug + ' required heroes',
    );
    assert.equal(shortcuts[i][2].match(/<strong\b[^>]*>([^<]+)<\/strong>/)?.[1], pathName, guide.slug + ' shortcut');
    for (const row of [team, farms, resources]) {
      assert.ok(row.includes('<h3>' + pathName + '</h3>'), guide.slug + ' path name');
      if (guide.slug === 'blood-angels') assert.ok(row.includes('/images/faction-game/BloodAngels.webp'));
    }
    assert.doesNotMatch(team + farms, /path-rewards|reward-slot|1-time Relics|Legendary materials|Mythic material/);
    assert.doesNotMatch(resources, /class="(?:path-farms|hub-trio)"/);
    const expected = [
      ['material', 'Mythic material', [{ name: guide.rewards.finalUpgrade, stage: '30' }]],
      ['legendary', 'Legendary materials', guide.rewards.legendaryFarms],
      ['relic', '1-time Relics', guide.rewards.equipment.filter(item => item.kind === 'relic')],
    ];
    const groups = resources.split('class="reward-group"').slice(1);
    assert.equal(groups.length, expected.length);
    for (const [index, [key, label, items]] of expected.entries()) {
      const group = groups[index];
      assert.ok(group.includes('data-reward="' + key + '"') && group.includes('>' + label + '</span>'));
      const slots = group.split('class="reward-slot"').slice(1);
      assert.equal(slots.length, items.length, guide.slug + ' ' + label);
      for (const [j, { name, stage, normalStage }] of items.entries()) {
        assert.ok(slots[j].includes('src="' + rewardIcons[name] + '"') && slots[j].includes('>' + name + '</span>'), name);
        assert.equal(slots[j].match(/<b>E([^<]+)<\/b>/)?.[1], stage, name);
        assert.equal(slots[j].match(/<span>Normal (\d+)<\/span>/)?.[1], normalStage, name);
        assert.ok(existsSync(resolve(root, outDir, '.' + rewardIcons[name])), name + ' built image');
      }
    }
    assert.doesNotMatch(team + resources, /class="path-chests"|Chest rewards/);
    const chestParts = farms.split('class="path-chests"');
    assert.equal(chestParts.length, 2, guide.slug + ' has one Chest rewards row');
    const [farmList, chestRow] = chestParts;
    assert.match(chestRow, /class="chest-label">Chest rewards<\/span>/);
    assert.doesNotMatch(chestRow, /class="path-farm"|class="farm-stage"/);
    const shardCells = farmList.split('class="path-farm"').slice(1);
    assert.equal(shardCells.length, guide.rewards.shardFarms.length);
    for (const [index, farm] of guide.rewards.shardFarms.entries()) {
      const cell = shardCells[index];
      assert.ok(cell.includes(farm.hero), guide.slug + ' farm ' + farm.hero);
      assert.deepEqual([...cell.matchAll(/<\/span>E(\d+B?)<\/span>/g)].map(m => m[1]),
        [farm.regularStage, farm.mythicStage], guide.slug + ' regular and Mythic stages for ' + farm.hero);
    }
    const recipients = [...chestRow.matchAll(/class="chest-hero">\s*<img src="([^"]+)"[^>]*>\s*<span>([^<]+)<\/span>/g)];
    assert.deepEqual(recipients.map(m => m[2]), guide.rewards.chestShards.map(item => item.hero),
      guide.slug + ' chest recipients in game order');
    for (const [, portrait, name] of recipients) {
      const farm = shardCells.find(cell => cell.includes('>' + name + '</span>'));
      assert.ok(farm?.includes('src="' + portrait + '"'), guide.slug + ' chest portrait for ' + name);
    }
  }
  const menu = hub.match(/id="ce-guides-menu"[^>]*>([\s\S]*?)<\/div>/)?.[1] || '';
  const menuLinks = [...menu.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((match) => [match[1], match[2].trim()]);
  assert.deepEqual(menuLinks, [
    ['/campaign-event/admech/', 'AdMech'],
    ['/campaign-event/blood-angels/', 'Blood Angels'],
    ['/campaign-event/tyranids/', 'Tyranids'],
    ['/campaign-event/', 'Explore All Guides'],
  ]);
  const homepageCards = built('index.html').match(/id="ce-guides"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
  assert.deepEqual([...homepageCards.matchAll(/<a[^>]+href="([^"]+)"/g)].map(match => match[1]), [
    '/campaign-event/blood-angels/', '/campaign-event/tyranids/', '/campaign-event',
  ]);
  for (const guide of alphabetical) {
    const html = built(`campaign-event/${guide.slug}/index.html`);
    const ruleTable = html.match(new RegExp(`<table aria-label="${guide.displayTitle} configured Extremis stage rules"[^>]*>([\\s\\S]*?)</table>`))?.[1] || '';
    const ruleRows = [...ruleTable.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].slice(1).map(match =>
      [...match[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map(cell => cell[1].replace(/<[^>]+>/g, '').trim()));
    assert.deepEqual(ruleRows, guide.stageRules.map(rule => [`E${rule.stageId}`, rule.rarityCap, String(rule.deploymentLimit), String(rule.lightningVictoryRounds)]), `${guide.id}: every live stage rule is rendered`);
    for (const id of ['lowest-seen', 'alternates', 'alternates-heading', 'replays', 'replays-heading', 'supports', 'tactics', 'rewards']) assert.ok(html.includes(`id="${id}"`), `${guide.id}: section ${id}`);
    assert.ok(html.includes(`/images/web/ce-${guide.slug}.webp`), `${guide.id}: event artwork`);
    assert.ok(html.includes(`/images/ce-${guide.slug}.png`), `${guide.id}: original artwork`);
    const revision = infographicRevisions[`/images/ce-${guide.slug}.png`];
    if (revision.status === 'unverified') {
      assert.ok(html.includes('Infographic update date unverified'), `${guide.id}: uncommitted artwork stays unverified`);
    } else {
      assert.ok(html.includes(`Infographic updated on <time datetime="${revision.updatedOn}"`), `${guide.id}: date follows the committed PNG revision`);
      assert.ok(!html.includes('Infographic update date unverified'), `${guide.id}: committed artwork has a verified date`);
    }
    assert.ok(!html.includes('noindex'), `${guide.id}: ready for site discovery`);
    assert.equal(html.split('data-investment-hero=').length - 1, 5, `${guide.id}: exactly five maintained heroes`);
    for (const hero of [...guide.requiredHeroes, ...investmentSupportIds(guide).map(id => guide.supportingHeroes.find(hero => hero.heroId === id))]) {
      const row = html.split(`data-investment-hero="${hero.heroId}"`)[1]?.split('data-investment-hero=')[0];
      assert.ok(row, `${guide.id}: hero ${hero.heroId}`);
      for (const [column, investment] of [['lowest', hero.lowestSeen], ['safe', hero.safeBetScenarios[0].investment]]) {
        const cell = row.match(new RegExp(`data-investment="${column}"[^>]*>([\\s\\S]*?)</div>`))?.[1] || '';
        const values = [...cell.matchAll(/<strong[^>]*>([^<]*)<\/strong>/g)].map(match => match[1]);
        assert.deepEqual(values, ['rank', 'active', 'passive'].map(field => String(investment[field].value ?? '—')), `${guide.id}/${hero.heroId}: exact ${column} rank and abilities`);
      }
    }
    const primaryBuild = guide.research.builds.find(build => guide.research.lowestSeen.recordIds.includes(build.id));
    if (updatedBenchmarks[guide.id]) {
      const update = updatedBenchmarks[guide.id];
      const alternates = html.match(/id="alternates"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
      const cards = [...alternates.matchAll(/data-build="([^"]+)"/g)].map(match => match[1]);
      assert.equal(cards[0], update.previous, `${guide.id}: previous benchmark is the first alternate`);
      assert.deepEqual([...cards].sort(), [...update.alternatives].sort(), `${guide.id}: every existing alternate remains alongside the previous benchmark`);
      assert.ok(alternates.includes('Previous Lowest Seen'), `${guide.id}: former benchmark is labelled`);
      assert.ok(html.includes('Team evidence updated') && html.includes('datetime="2026-11-07"'), `${guide.id}: date the team evidence independently of the artwork`);
    }
    if (guide.evidenceStatus === 'awaiting-clears') {
      assert.ok(html.includes('No E30 clear recorded yet') && html.includes('No replays are available yet'));
      assert.ok(html.includes('Safe Bet · provisional'));
      assert.ok(!/\bmarketing\b|\bdatamin/i.test(html), 'Blood Angels public copy omits private-source labels');
      assert.ok(!html.includes('Watch replay') && !html.includes('Forgotten Saber'));
      assert.ok(!html.includes('Lowest Seen E30 team') && !html.includes('Other E30 three-medal options'));
      assert.ok(html.includes('Relic Power Fist') && html.includes('Vitarus'));
    }
    const primaryCredit = html.match(/class="team-credit"[^>]*>([\s\S]*?)<\/div>/)?.[1] || '';
    const encodedHref = build => (build.resultSourceUrl || build.sourceUrl).replaceAll('&', '&amp;');
    if (primaryBuild) assert.ok(primaryCredit.includes(`href="${encodedHref(primaryBuild)}"`), `${guide.id}: main team links to the clear`);
    const artLinks = html.match(/<a\b[^>]*data-ga4-infographic-open[^>]*>/g) || [];
    assert.deepEqual(artLinks.map(link => link.match(/data-ga4-link-source="([^"]+)"/)?.[1]),
      ['cover', 'image', 'full-size-link'], `${guide.id}: three distinct infographic entry points`);
    for (const [i, link] of artLinks.entries()) {
      assert.ok(link.includes(`href="/images/ce-${guide.slug}.png"`) && link.includes(`data-ga4-infographic-title="${guide.displayTitle} CE Guide"`));
      assert.equal(link.includes('data-tm-view'), i < 2, 'Cover and preview use the viewer. The caption links directly to the PNG.');
    }
    assert.ok(html.includes('id="stage-rules"') && html.includes('href="#stage-rules"'));
    assert.ok(!/Lowest Seen(?:shows|uses)|\.Safe Bet|infographic shows the previous benchmark/.test(html));
    const replayIds = [...html.matchAll(/data-replay="([^"]+)"/g)].map(match => match[1]);
    const recordings = guide.research.builds.filter(build => build.kind === 'clear');
    assert.deepEqual([...replayIds].sort(), recordings.map(build => build.id).sort(), `${guide.id}: one listing per replay`);
    const stages = replayIds.map(id => guide.research.builds.find(build => build.id === id).stageId);
    assert.deepEqual(stages, guide.stageRules.flatMap(rule => recordings.filter(build => build.stageId === rule.stageId).map(() => rule.stageId)));
    for (const build of recordings) {
      const replay = html.split(`data-replay="${build.id}"`)[1].split('</article>')[0];
      const rule = guide.stageRules.find(rule => rule.stageId === build.stageId);
      assert.ok(replay.includes(`href="${encodedHref(build)}"`) && replay.includes(`Watch E${build.stageId}`), `${build.id}: exact replay link`);
      assert.ok(replay.includes(`Lightning limit · ${rule.lightningVictoryRounds} rounds`), `${build.id}: configured limit`);
      assert.equal(replay.includes(' · Lightning'), Boolean(build.lightning), `${build.id}: Lightning result`);
      assert.equal(replay.includes('Three medals'), build.outcome === 'three_medal', `${build.id}: medal result`);
      assert.equal(replay.includes('QA footage'), build.environmentKind === 'qa');
      assert.equal(replay.includes('Test server'), build.environmentKind === 'test_server');
    }
    const alternates = new Set(guide.research.e30Teams.flatMap(team => team.recordIds));
    const otherBuilds = guide.research.builds.filter(build => build !== primaryBuild &&
      (alternates.has(build.id) || build.recommendation?.supportPool || build.kind === 'clear'));
    assert.deepEqual([...html.matchAll(/data-build="([^"]+)"/g)].map(match => match[1]).sort(),
      otherBuilds.map(build => build.id).sort(), `${guide.id}: each alternate and earlier battle appears once`);
    for (const build of otherBuilds) {
      const card = html.split(`data-build="${build.id}"`)[1].split('</article>')[0];
      const ids = [...card.matchAll(/data-build-hero="([^"]+)"/g)].map(match => match[1]);
      assert.deepEqual([...ids].sort(), build.heroes.map(hero => hero.heroId).sort(), `${build.id}: original lineup`);
      assert.deepEqual(ids.slice(0, guide.requiredHeroIds.length), guide.requiredHeroIds, `${build.id}: align required heroes`);
      const mainTeam = [...guide.requiredHeroIds, ...investmentSupportIds(guide)];
      for (const [index, heroId] of mainTeam.entries()) {
        if (ids.includes(heroId)) assert.equal(ids[index], heroId, `${build.id}: align shared hero ${heroId}`);
      }
      assert.ok(card.includes(`href="${encodedHref(build)}"`), `${build.id}: original source`);
      for (const hero of build.heroes) {
        const row = card.split(`data-build-hero="${hero.heroId}"`)[1].split('data-build-hero=')[0];
        const values = [...row.matchAll(/<strong[^>]*>([^<]*)<\/strong>/g)].map(match => match[1]);
        assert.deepEqual(values, ['rank', 'active', 'passive'].map(field => String(hero[field].value ?? '—')),
          `${build.id}/${hero.heroId}: original ranks and abilities including unknowns`);
      }
    }
    const related = html.match(/<section id="related-guides"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
    assert.deepEqual([...related.matchAll(/data-recommendation-route="([^"]+)"/g)].map(match => match[1]), ['/campaign-event', ...alphabetical.filter(other => other.slug !== guide.slug).map(other => `/campaign-event/${other.slug}/`)], `${guide.id}: overview and six alphabetical CE guides`);
    assert.ok(!/<section[^>]*data-recommendation-section="more-to-explore"/.test(html), `${guide.id}: no extra discovery section`);
    assert.equal(html.split('data-reward="character-shards"').length - 1, 5);
    for (const match of html.matchAll(/(?:src|href)="(\/images\/[^"#?]+)"/g)) asset(decodeURI(match[1]));
    for (const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${match[1]}"`), `${guide.id}: broken anchor ${match[1]}`);
    assert.ok(!/file:\/\/|\/Users\/|\/private\//i.test(html), `${guide.id}: private reference`);
    assert.ok(hub.includes(`/campaign-event/${guide.slug}/`));
    assert.ok(built('beginner-guide/index.html').includes(`data-recommendation-route="/campaign-event/${guide.slug}/"`));
  }
}
console.log('Campaign Events: research invariants, 35 maintained heroes, complete teams, artwork, navigation, discovery, and built-page checks passed.');
