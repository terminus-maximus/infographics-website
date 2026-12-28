import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readReport, fraction } from './import-guild-wars.mjs';
import { normalizeDefendReport, recordsPathFor } from './import-guild-wars-defend.mjs';
import { checkObserved } from './check-guild-wars-observed.mjs';
import { percent, ratio } from '../src/lib/guildWarsFormat.mjs';
import { guideBuild, checkGuide, checkMatchups, withoutMobileLabels } from './guild-war-guide-checks.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { built, reportPath } = guideBuild(root);
const read = file => readFileSync(resolve(root, file), 'utf8');
const dataText = read('src/data/guild-wars/defenders.json'), data = JSON.parse(dataText);
const meta = JSON.parse(read('src/data/guild-wars/defend-editorial.json'));
const attackMeta = JSON.parse(read('src/data/guild-wars/editorial.json'));
const page = built('guild-wars/defend/index.html');
const attack = built('guild-wars/attack/index.html');
const landing = built('guild-wars/index.html'), home = built('index.html');
const all = (html, re) => [...html.matchAll(re)];
const strip = html => withoutMobileLabels(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
assert(page.includes(meta.title) && page.includes(meta.description));
assert.equal(data.units['mow:death_crawler_01'].name, 'PBC');
assert(!page.includes('Foetid Bloat-Drone'));
assert(page.includes('rel="canonical" href="https://terminusmaximus.com/guild-wars/defend/"'));
assert(!/Heroes exactly|Complete Team exactly|Hard Maps|Popular flex options|Flex choices/.test(page));
assert(!page.includes('Team Tips coming soon'));
const ranking = checkGuide(page, meta, data, true);
checkMatchups(attack, page, attackMeta, meta, data);
assert.equal(data.teams.length, 10);
assert.equal(data.teams.reduce((n, t) => n + t.attempts, 0), data.scope.exactDefenseAttempts);
if (meta.edition === 'December 2026') {
  assert.equal(new Set(data.teams.flatMap(t => t.heroes)).size, 36);
  assert.equal(meta.statsUpdatedOn, '2026-12-28');
  assert.deepEqual(data.scope, { seasons: [27, 28, 29], tiers: [4, 5], wars: 202, records: 109475, eligibleAttacks: 83429, exactDefenseAttempts: 4224 });
  assert.deepEqual(data.support, { attacks: 100, wars: 10, guilds: 5, max_war_share: .2, max_guild_share: .5 });
  assert.deepEqual(meta.teams.map(t => t.title), ['Z’kar Bomb', 'Death Guard · Volk', 'GSC', 'Mech Medley', 'CRIMJ',
    'Orks/T’au', 'Death Guard · Typhus', 'Necrons', 'Blood Angels', 'Orks']);
  assert.deepEqual(data.teams.map(t => [t.failures, t.attempts]), [
    [165,419], [41,111], [322,965], [76,243], [467,1650], [40,143], [28,106], [32,136], [25,136], [50,315],
  ]);
  assert.deepEqual(data.teams.map(t => t.flex.length), [1,3,2,0,0,0,4,0,0,0]);
  assert.deepEqual(meta.counterTeams, attackMeta.teams.map(({ id, title, anchor, core }) => ({ id, title, anchor, core })));
  const cells = data.teams.flatMap(t => t.counters);
  // A single battle can match several defenses. This is a sum of cell counts.
  assert.equal(cells.reduce((n, c) => n + c.attempts, 0), 9159);
  assert.deepEqual(['Supported', 'Low support', 'No data'].map(label => cells.filter(c => c.evidence === label).length), [49, 51, 0]);
  assert(!/Z.kar Psykers|Death Guard · Toth|Death Guard v[12]/.test(page));
  assert(strip(page).includes('10 complete teams, 36 distinct heroes.'));
  assert(strip(page).includes('at least 100 attempts, 10 wars and 5 known defending guilds'));
} else if (meta.edition === 'November 2026') {
  assert.equal(new Set(data.teams.flatMap(t => t.heroes)).size, 36);
  assert.deepEqual(data.scope, { seasons: [26, 27, 28], tiers: [4, 5], wars: 194, records: 105806, eligibleAttacks: 81960, exactDefenseAttempts: 3747 });
  assert.deepEqual(data.support, { attacks: 100, wars: 10, guilds: 5, max_war_share: .2, max_guild_share: .5 });
  assert.deepEqual(data.teams.map(t => [t.failures, t.attempts]), [[42,107],[157,402],[46,126],[320,948],[398,1355],[35,121],[33,129],[27,113],[27,114],[51,332]]);
  assert.deepEqual(meta.teams.map(t => t.title), ['Death Guard v1','Z’kar Psykers','Mech Medley','GSC','CRIMJ','Necrons','Orks/T’au','Blood Angels','Death Guard v2','Orks']);
  assert.equal(data.teams.flatMap(t => t.counters).reduce((n, c) => n + c.attempts, 0), 8234);
  assert.deepEqual(data.teams.map(t => t.flex.length), [7,1,0,2,0,0,0,0,3,0]);
  const evidenceCounts = Object.fromEntries(['Supported', 'Low support', 'No data'].map(label => [label, data.teams.flatMap(t => t.counters).filter(c => c.evidence === label).length]));
  assert.deepEqual(evidenceCounts, { Supported: 46, 'Low support': 53, 'No data': 1 });
  assert(strip(page).includes('10 complete teams, 36 distinct heroes.'));
  assert(strip(page).includes('at least 100 attempts, 10 wars and 5 known defending guilds'));
  assert(!/Graphic coming soon/i.test(page));
} else if (meta.edition === 'October 2026') {
  assert.equal(new Set(data.teams.flatMap(t => t.heroes)).size, 35);
  assert.deepEqual(data.scope, { seasons: [25, 26, 27], tiers: [4, 5], wars: 162, records: 89116, eligibleAttacks: 69521, exactDefenseAttempts: 2275 });
  assert.deepEqual(data.teams.map(t => [t.failures, t.attempts]), [[127,274],[44,109],[30,95],[294,983],[28,99],[24,89],[32,141],[43,277],[12,103],[3,105]]);
  assert.deepEqual(meta.teams.map(t => t.title), ['Z’kar Psykers','Death Guard','GSC','CRIMJ','DG Ranged','Blood Angels','Mechs','Orks','Custodes','AdMech']);
  // Broader counter populations overlap even though no ranked pair shares a trio.
  assert.equal(data.teams.flatMap(t => t.counters).reduce((n, c) => n + c.attempts, 0), 9614);
  assert.deepEqual(data.teams.map(t => t.flex.length), [1,5,2,0,8,0,2,0,0,2]);
  const gscFlex = data.teams[2].flex.find(f => f.addedHero === 'genesPatriarch');
  assert.equal(gscFlex.removedHero, 'emperLucius');
  assert.deepEqual([gscFlex.failures, gscFlex.attempts], [274,903]);
} else if (meta.edition === 'September 2026') {
  assert.equal(new Set(data.teams.flatMap(t => t.heroes)).size, 50);
  assert.equal(data.scope.exactDefenseAttempts, 3494);
  assert.deepEqual(data.teams.map(t => t.id), ['D1', 'D2', 'D4', 'D5', 'D3', 'D6', 'D7', 'D8', 'D9', 'D10']);
  assert.equal(data.teams.find(t => t.id === 'D7').failureRate, 42 / 195);
  assert.equal(data.teams.find(t => t.id === 'D7').medsUp.failureRate, 34 / 133);
}
assert(!/\/Users\/|file:\/\/|entry_id|player_id|war_id|source_url|snapshot_id|portrait_source|[√�]/.test(dataText + page), 'Private/unneeded fields or broken text');
for (const [, src] of all(page, /<img[^>]*src="([^"]+)"/g)) assert(existsSync(resolve(root, `public${src}`)), `Missing image ${src}`);
for (const path of Object.values(meta.infographic).filter(v => typeof v === 'string')) assert(existsSync(resolve(root, `public${path}`)));

for (const [index, team] of data.teams.entries()) {
  const editorial = meta.teams.find(t => t.id === team.id);
  const start = page.indexOf(`id="${editorial.anchor}"`);
  const next = index < 9 ? meta.teams.find(t => t.id === data.teams[index + 1].id).anchor : null;
  const section = page.slice(start, next ? page.indexOf(`id="${next}"`) : page.indexOf('</main>'));
  assert(start > 0 && page.includes(`href="#${editorial.anchor}"`));
  assert.equal(team.heroes.length, 5);
  if (index) assert(data.teams[index - 1].failureRate >= team.failureRate, 'Defense failure-rate order');
  assert.equal(team.attempts, team.failures + team.clears);
  assert.equal(team.failureRate, fraction(team.failures, team.attempts));
  const grid = section.match(/<dl class="rate-grid"[^>]*>([\s\S]*?)<\/dl>/)[1];
  assert.equal(all(grid, /<dt\b/g).length, 3);
  assert(strip(grid).includes(percent(team.failureRate)) && strip(grid).includes(ratio(team.failures, team.attempts)));
  assert(strip(grid).includes(percent(team.medsUp.failureRate)) && strip(grid).includes(ratio(team.medsUp.failures, team.medsUp.attempts)));
  const tiers = [...team.tiers].sort((a, b) => a.tier - b.tier);
  const commonTier = [...tiers].sort((a, b) => b.attempts - a.attempts || a.tier - b.tier)[0];
  assert(strip(grid).includes(`BF${commonTier.tier} ${percent(commonTier.share)}`));
  const core = section.match(/<div class="core-lineup"[^>]*>([\s\S]*?)<\/div>/)[1];
  assert.deepEqual(all(core, /data-unit-id="([^"]+)"/g).map(([, id]) => id), editorial.heroes);
  const jump = ranking.match(new RegExp(`<a href="#${editorial.anchor}"[^>]*>([\\s\\S]*?)<\\/a>`))[1];
  assert(jump.includes(`src="${data.units[editorial.heroes[0]].image}"`), 'Defender captain portrait');
  const overlapping = meta.teams.filter(m => m.id !== editorial.id && m.heroes.some(hero => editorial.heroes.includes(hero)));
  if (overlapping.length) {
    const shared = section.split(`id="${editorial.anchor}-tips"`)[1].split('</details>')[0];
    assert(shared.includes('Shared heroes'));
    for (const other of overlapping) assert(shared.includes(`href="#${other.anchor}"`));
  }
  const usage = section.match(/<ul class="usage-options"[^>]*>([\s\S]*?)<\/ul>/)[1];
  const options = team.mows.filter(m => m.share >= .05);
  assert.deepEqual(all(usage, /data-unit-id="([^"]+)"/g).map(([, id]) => id), options.map(m => m.unit));
  for (const option of options) {
    assert.equal(option.share, fraction(option.attempts, team.mowOccurrences));
    assert(strip(usage).includes(percent(option.share)));
  }
  assert.equal(team.mows.reduce((n, m) => n + m.attempts, team.unknownMows), team.mowOccurrences);
  checkObserved(section, team.observed, editorial.heroes, data.units, true);
  const tables = all(section, /<tbody[^>]*>([\s\S]*?)<\/tbody>/g);
  assert.equal(tables.length, 3);
  const tableBody = name => section.split(`<table class="${name}"`)[1].match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/)[1];
  const counterRows = all(tableBody('counter-table'), /<tr\b[^>]*>([\s\S]*?)<\/tr>/g);
  assert.equal(counterRows.length, 10);
  for (const [i, counter] of team.counters.entries()) {
    if (i) assert(team.counters[i - 1].clears >= counter.clears, 'Counter clear-count order');
    const row = counterRows[i][0];
    assert(row.includes(`data-counter-id="${counter.id}"`));
    const linked = attackMeta.teams.find(t => t.id === counter.id);
    const historical = meta.counterTeams.find(t => t.id === counter.id);
    assert(historical, 'Historical counter identity must survive Attack refreshes');
    if (linked) {
      assert(row.includes(`href="/guild-wars/attack/#${linked.anchor}"`));
      assert(attack.includes(`id="${linked.anchor}"`));
    } else assert(!row.includes('href="/guild-wars/attack/#'), 'Removed cores must not link to a missing section');
    assert.deepEqual(all(row, /<img[^>]*src="([^"]+)"/g).map(([, src]) => src), historical.core.map(id => data.units[id].image), 'Counter portrait order');
    assert(row.includes(`>${counter.evidence}</span>`));
    assert.equal(counter.perfectPerAttempt, fraction(counter.perfect, counter.attempts));
    assert.equal(counter.perfectPerClear, fraction(counter.perfect, counter.clears));
    assert.deepEqual(all(row, /<td[^>]*>([\s\S]*?)<\/td>/g).map(([, cell]) => strip(cell)), [
      `${percent(counter.clearRate)} ${counter.attempts ? ratio(counter.clears, counter.attempts) : 'No attempts'}`,
      `${percent(counter.medsUp.clearRate)} ${counter.medsUp.attempts ? ratio(counter.medsUp.clears, counter.medsUp.attempts) : 'No attempts'}`,
      `${percent(counter.perfectPerAttempt)} ${counter.attempts ? ratio(counter.perfect, counter.attempts) : 'No attempts'}`,
      `${percent(counter.perfectPerClear)} ${counter.clears ? ratio(counter.perfect, counter.clears) : 'No clears'}`,
    ]);
  }
  const tierRows = all(tableBody('battlefield-table'), /<tr\b[^>]*>([\s\S]*?)<\/tr>/g);
  assert.equal(tierRows.length, data.scope.tiers.length);
  assert.deepEqual(tiers.map(t => t.tier), data.scope.tiers);
  for (const key of ['attempts', 'failures', 'clears', 'perfect', 'withDeaths']) {
    assert.equal(tiers.reduce((n, t) => n + t[key], 0), team[key]);
    assert.equal(tiers.reduce((n, t) => n + t.medsUp[key], 0), team.medsUp[key]);
  }
  for (const [i, tier] of tiers.entries()) {
    const row = tierRows[i][0];
    assert(row.includes(`data-tier="${tier.tier}"`));
    assert.equal(tier.share, fraction(tier.attempts, team.attempts));
    assert.equal(tier.medsUp.failureRate, fraction(tier.medsUp.failures, tier.medsUp.attempts));
    assert.deepEqual(all(row, /<td[^>]*>([\s\S]*?)<\/td>/g).map(([, cell]) => strip(cell)), [
      `${percent(tier.share)} ${ratio(tier.attempts, team.attempts)} attempts`,
      `${percent(tier.failureRate)} ${ratio(tier.failures, tier.attempts)} failures / attempts`,
      `${percent(tier.medsUp.failureRate)} ${ratio(tier.medsUp.failures, tier.medsUp.attempts)} failures / Meds Up attempts`,
    ]);
  }
}
for (const counter of data.teams.flatMap(t => t.counters)) {
  assert.equal(counter.evidence === 'No data', counter.attempts === 0);
  for (const sample of [counter, counter.medsUp]) {
    assert.equal(sample.clearRate, fraction(sample.clears, sample.attempts));
    if (!sample.attempts) assert.equal(percent(sample.clearRate), '—');
  }
}
assert.equal(percent(fraction(0, 0)), '—');
assert.equal(percent(0), '0.0%');
const methods = page.slice(page.indexOf('<details class="methods-definitions"'), page.indexOf('<p class="hero-guide-note"'));
assert.deepEqual(all(methods, /<summary[^>]*>(.*?)<\/summary>/g).map(([, heading]) => heading), ['Methods &amp; Definitions', 'Criteria', 'Data Sources', 'Metrics Explained', 'Methodology']);
assert.deepEqual(all(landing, /class="card" href="([^"]+)"/g).map(([, href]) => href), ['/guild-wars/attack/', '/guild-wars/defend/']);
const homeWars = home.match(/<h2[^>]*>Guild Wars<\/h2>([\s\S]*?)<\/section>/)[1];
assert.deepEqual(all(homeWars, /class="card" href="([^"]+)"/g).slice(0, 2).map(([, href]) => href), ['/guild-wars/attack/', '/guild-wars/defend/']);
const menu = home.match(/id="guild-wars-menu"[^>]*>([\s\S]*?)<\/div>/)[1];
assert.deepEqual(all(menu, /href="([^"]+)"/g).map(([, href]) => href), ['/guild-wars/attack/', '/guild-wars/defend/']);
assert(attack.includes('data-recommendation-route="/guild-wars/defend/"'));
assert(!page.includes('data-recommendation-route="/guild-wars/defend/"'));
if (reportPath) {
  const sourcePath = resolve(reportPath);
  const report = readReport(sourcePath), recordsPath = recordsPathFor(sourcePath);
  assert.deepEqual(data, await normalizeDefendReport(report, recordsPath));
  const badSwap = structuredClone(report);
  const withFlex = badSwap.defenders.find(d => d.flex_alternatives?.length);
  if (withFlex) {
    withFlex.flex_alternatives[0].added_hero = withFlex.heroes[0];
    await assert.rejects(() => normalizeDefendReport(badSwap, recordsPath), /Incorrect incoming flex hero/);
  }
}
console.log(`Defend checks passed: 10 teams, 100 linked counters with four rates, 10 observed-defense disclosures with exact lineups and single-hero swaps, ${data.teams.length * data.scope.tiers.length} Battlefield/Medicae rows, usage cutoffs, all navigation placements and source reconciliation when supplied.`);
