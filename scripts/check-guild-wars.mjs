import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readReport, normalizeReport, fraction } from './import-guild-wars.mjs';
import { checkObserved } from './check-guild-wars-observed.mjs';
import { percent, ratio } from '../src/lib/guildWarsFormat.mjs';
import { guideBuild, checkGuide, withoutMobileLabels } from './guild-war-guide-checks.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { built, reportPath } = guideBuild(root);
const read = file => readFileSync(resolve(root, file), 'utf8');
const dataText = read('src/data/guild-wars/attackers.json');
const data = JSON.parse(dataText);
const editorial = JSON.parse(read('src/data/guild-wars/editorial.json'));
const page = built('guild-wars/attack/index.html');
const landing = built('guild-wars/index.html');
const strip = html => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const all = (html, regex) => [...html.matchAll(regex)];

assert.equal(percent(fraction(0, 0)), '—');
assert.equal(percent(fraction(0, 12)), '0.0%');
assert.equal(percent(fraction(1705, 2525)), '67.5%');
assert.equal(ratio(2808, 4010), '2,808 / 4,010');
assert.equal(data.teams.length, 10);
assert.equal(new Set(data.teams.flatMap(t => t.core)).size, data.teams.flatMap(t => t.core).length, 'Repeated core heroes');
assert.equal(all(page, /class="panel team-section"/g).length, 10);
assert.equal(all(page, /<h3 id="[^"]+-flex"[^>]*>Flex options<\/h3>/g).length, 10, 'Every attack team uses the shared flex heading');
assert(!/\bALTS\b|Core replacements/i.test(page));
assert.equal(all(landing, /class="card"/g).length, 2);
assert(landing.includes('href="/guild-wars/attack/"'));
assert(landing.includes('Guides to Guild Wars - both Attack and Defense, and Counters'));
assert(landing.includes('Guild War Top 10 Attackers based on meta performance'));
assert(!page.includes('class="outcomes"'));
assert(!/More individual flex options|No recorded buff|is provisional/.test(page));
assert(!/<summary[^>]*>Machine of War results/.test(page));
assert(page.includes('No Meds Buff'));
for (const [html, route] of [[landing, '/guild-wars/'], [page, '/guild-wars/attack/']]) {
  assert(html.includes(`rel="canonical" href="https://terminusmaximus.com${route}"`));
  assert(html.includes('data-ga4-nav-section="guild_wars"'));
  assert(!html.includes('aria-label="Breadcrumb"'));
  for (const [,src] of all(html, /<img[^>]*src="([^"]+)"/g)) assert(existsSync(resolve(root, `public${src}`)), `Missing image ${src}`);
}
assert.equal(data.units.missing_unknown.name, 'MoW not recorded');
assert(!/Heroes exactly|Complete Team exactly|Flex combinations — any four of five|No MoW deployed/.test(page));
assert.equal(data.units.missing_unknown.image, null);
assert.equal(data.units.worldKharn.name, 'Khârn');
assert.equal(data.units.deathRotbone.name, 'Rotbone');
assert(!/[√�]/.test(dataText));
assert(!/\/Users\/|file:\/\/|entry_id|player_id|war_id|source_url|assigned_distribution|boundary_alternatives|snapshot_sha256/.test(dataText + page + landing), 'Private or unneeded source fields leaked');
assert(!page.includes('id="report-data"'));
for (const path of Object.values(editorial.infographic).filter(v => typeof v === 'string')) assert(existsSync(resolve(root, `public${path}`)));
const ranking = checkGuide(page, editorial, data);
assert(!page.includes('Team use tips coming soon.'));
const methods = page.slice(page.indexOf('<details class="methods-definitions"'), page.indexOf('<p class="hero-guide-note"'));
assert(methods, 'Missing Methods & Definitions disclosure');
assert(strip(methods).startsWith('Methods &amp; Definitions'));
assert.deepEqual(all(methods, /<details class="methods-section"[^>]*>\s*<summary[^>]*>(.*?)<\/summary>/g).map(([, heading]) => heading), ['Criteria', 'Data Sources', 'Metrics Explained', 'Methodology']);
assert(!/Methodology Notes|Methodology Explained|Coming soon/.test(methods));
assert(methods.includes('https://www.tacticus.xyz/'));
assert.equal(all(page, /Shares can add up to more than 100%/g).length, 1);
assert(!/class="scope"|class="usage-note"|Methodology notes coming soon\.|All \d characters included in every result below/.test(page));

assert(!page.includes('All flex evidence'));
const mapLabels = { hard: 'Hard map', normal: 'Normal map', unknown: 'Unknown map' };
const medicaeLabels = { up: 'Meds Up', down_provisional: 'No Meds Buff', unknown: 'Unknown' };
const mostUsed = rows => rows.filter(row => row.attempts > 0).sort((a,b) => b.attempts - a.attempts).slice(0, 10);
const evidenceCells = html => all(withoutMobileLabels(html), /<td\b[^>]*>([\s\S]*?)<\/td>/g).map(([,cell]) => strip(cell));
const outcomeCells = row => [
  `${percent(row.clearRate)} ${ratio(row.clears, row.attempts)}${row.attempts < 20 ? ' Limited sample' : ''}`,
  row.wars.toLocaleString('en-US'),
];
let flexCount = 0, lineupCount = 0;

for (const [index, meta] of editorial.teams.entries()) {
  const t = data.teams[index];
  assert.equal(t.id, meta.id);
  assert.deepEqual([...t.core].sort(), [...meta.core].sort());
  if (index) assert(data.teams[index - 1].clearRate >= t.clearRate, 'Attack win-rate order');
  const start = page.indexOf(`id="${meta.anchor}"`);
  assert(start > 0 && page.includes(`href="#${meta.anchor}"`));
  const end = index < 9 ? page.indexOf(`id="${editorial.teams[index + 1].anchor}"`) : page.indexOf('</main>');
  const section = page.slice(start, end);
  const bodyText = strip(section);
  assert(bodyText.includes(meta.title));
  const core = section.match(/<div class="core-lineup"[^>]*>([\s\S]*?)<\/div>/)[1];
  assert.deepEqual(all(core, /data-unit-id="([^"]+)"/g).map(([, id]) => id), meta.core, 'Core portrait order');
  const jump = ranking.match(new RegExp(`<a href="#${meta.anchor}"[^>]*>([\\s\\S]*?)<\\/a>`))[1];
  assert(jump.includes(`src="${data.units[meta.core[0]].image}"`), 'Captain portrait');
  assert.equal(t.clears + t.failures, t.attempts);
  assert.equal(t.perfect + t.withDeaths, t.clears);
  assert.equal(t.clearRate, fraction(t.clears, t.attempts));
  assert.equal(t.metrics.perfect.denominator, t.clears);
  assert.equal(t.metrics.perfect.numerator, t.perfect);
  assert.equal(t.perfectPerAttempt, fraction(t.perfect, t.attempts));
  for (const metric of Object.values(t.metrics)) {
    assert.equal(metric.rate, fraction(metric.numerator, metric.denominator));
    assert(bodyText.includes(ratio(metric.numerator, metric.denominator)));
    assert(bodyText.includes(percent(metric.rate)));
  }
  for (const row of t.flex) assert.equal(row.share, row.attempts / t.attempts);
  assert.equal(t.flex.reduce((n,r) => n + r.attempts,0), (5-t.core.length)*t.attempts);
  const usageLists = all(section, /<ul class="usage-options(?: flex-options)?"[^>]*>([\s\S]*?)<\/ul>/g);
  assert.equal(usageLists.length, 2);
  for (const [listIndex, candidates, minimum, limit] of [[0, t.flexAnalysis?.flex || t.flex, .038, 5], [1, t.mows.rows, .1, 3]]) {
    const displayed = all(usageLists[listIndex][1], /data-unit-id="([^"]+)"/g).map(([, id]) => id);
    const eligible = listIndex === 0 ? (meta.featuredReplacements?.length ? meta.featuredReplacements.map(id => candidates.find(row => row.unit === id)) : candidates.slice(0, 5)) : candidates.filter(row => row.share !== null && row.share >= minimum).slice(0, limit);
    assert.deepEqual(displayed, eligible.map(row => row.unit), `${meta.title} usage cutoff/order differs`);
    for (const row of eligible) {
      assert(strip(usageLists[listIndex][1]).includes(percent(row.share)));
      if (listIndex === 1) assert(strip(usageLists[1][1]).includes(`${row.attempts.toLocaleString('en-US')} attacks`));
    }
  }
  checkObserved(section, t.observed, meta.core, data.units);
  const flexRows = t.flexAnalysis?.flex || t.flex;
  const options = mostUsed(flexRows);
  const evidence = all(section, /<tr data-flex-evidence-id="([^"]+)"[^>]*>([\s\S]*?)<\/tr>/g);
  assert.deepEqual(evidence.map(([,id]) => id), options.map(row => row.unit), `${meta.title} most-used flex heroes`);
  if (options.length === 10) assert(section.includes('>Top 10 flex options</summary>'));
  for (const [i, row] of options.entries()) {
    assert.deepEqual(evidenceCells(evidence[i][2]), [
      `${percent(row.share)} ${ratio(row.attempts, row.denominator)} attacks`, ...outcomeCells(row),
    ], row.unit);
  }
  flexCount += evidence.length;
  const lineups = mostUsed(t.flexAnalysis?.replacementLineups ?? []);
  const nested = section.match(/<details class="replacement-lineups"[^>]*>([\s\S]*?)<\/details>/)?.[1] ?? '';
  const rendered = all(nested, /<tr\b[^>]*>([\s\S]*?)<\/tr>/g).slice(1);
  assert.equal(rendered.length, lineups.length, `${meta.title} most-used replacements`);
  if (lineups.length === 10) assert(nested.includes('>Top 10 replacement lineups</summary>'));
  for (const [i, row] of lineups.entries()) {
    const html = rendered[i][1].replaceAll('&#39;', "'").replaceAll('&#x27;', "'").replaceAll('&amp;', '&');
    const names = ids => ids.map(id => data.units[id].name);
    const heroes = [...meta.core.filter(id => row.team.includes(id)), row.replacement];
    assert.equal(strip(html.match(/<th\b[^>]*>([\s\S]*?)<\/th>/)[1]), `${names(row.omittedCore).join(', ')} → ${data.units[row.replacement].name}`);
    assert.deepEqual(evidenceCells(html), [names(heroes).join(' + '), ...outcomeCells(row)], meta.title);
    assert.equal(all(html, /<a href="\/heroes\//g).length, 5);
  }
  lineupCount += rendered.length;
  // Validate the entire underlying sample, including options outside the top ten.
  for (const row of flexRows) {
    assert.equal(row.share, fraction(row.attempts, row.denominator));
    assert.equal(row.clearRate, fraction(row.clears, row.attempts));
    assert.equal(row.denominator, t.flexAnalysis?.attempts || t.attempts);
  }
  const maps = section.match(/<details class="hard-maps"[^>]*>([\s\S]*?)<\/details>/)?.[1];
  assert(maps?.includes(`id="${meta.anchor}-hard-maps"`));
  const mapRows = all(maps, /<tr\b[^>]*>([\s\S]*?)<\/tr>/g);
  const mapCells = html => all(html, /<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g).map(([,cell]) => strip(cell));
  assert.deepEqual(mapCells(mapRows[0][1]), ['Map', 'Medicae', 'Clear rate', 'Clears / attempts']);
  assert.equal(mapRows.length, t.contexts.length + 1);
  for (const [i, context] of t.contexts.entries()) {
    assert.equal(context.clearRate, fraction(context.clears, context.attempts));
    assert.deepEqual(mapCells(mapRows[i+1][1]), [
      mapLabels[context.map], medicaeLabels[context.medicae],
      percent(context.clearRate), ratio(context.clears, context.attempts),
    ], `${meta.title} map and Medicae results`);
  }
  if (t.flexAnalysis) {
    const f = t.flexAnalysis;
    assert.equal(f.flex.reduce((n,r) => n+r.attempts,0), f.replacementAttempts);
    for (const row of f.flex) assert.equal(row.share,row.attempts/f.attempts);
    assert(bodyText.includes('Each attack counts once.'));
  }
}

if (editorial.edition === 'December 2026') {
  assert.deepEqual(data.scope, { seasons: [27, 28, 29], tiers: [4, 5], wars: 202, eligibleAttacks: 83429 });
  assert.equal(editorial.statsUpdatedOn, '2026-12-28');
  assert.equal(new Set(data.teams.flatMap(t => t.core)).size, 42);
  assert.deepEqual(editorial.teams.map(t => t.title), ['GSC', 'Double Howl', 'Yaz/Abrax', 'Blood Angels', 'Imperial Summons',
    'Z’kar Bomb', 'Revas OW', 'Death Guard', 'Necrons · Thothmek', 'Dark Angels · Ramus']);
  assert.deepEqual(data.teams.map(t => [t.clears, t.attempts]), [
    [2888,3045], [993,1105], [1969,2262], [2388,2752], [405,474], [549,648], [279,330], [2527,3017], [223,272], [145,181],
  ]);
  assert.equal(data.teams.reduce((n, t) => n + t.attempts, 0), 14086);
  const replacement = (anchor, unit) => {
    const team = data.teams.find(t => t.id === editorial.teams.find(m => m.anchor === anchor).id);
    const row = team.flexAnalysis.flex.find(o => o.unit === unit);
    return [row.attempts, row.denominator, row.clears, row.wars];
  };
  assert.deepEqual(replacement('genestealers', 'tyranWingedPrime'), [952, 5325, 915, 189]);
  assert.deepEqual(replacement('blood-angels', 'bloodTerminator'), [899, 4278, 773, 194]);
  assert(!/Z.kar Psykers|Death Guard · Toth|Death Guard v[12]/.test(page));
}

if (editorial.edition === 'November 2026') {
  assert.deepEqual(data.scope, { seasons: [26,27,28], tiers: [4,5], wars: 194, eligibleAttacks: 81960 });
  assert.deepEqual(data.teams.map(t => [t.clears,t.attempts]), [[2713,2865],[932,1034],[2240,2569],[1726,1984],[440,510],[220,256],[394,460],[172,201],[68,81],[2320,2786]]);
  assert.equal(new Set(data.teams.flatMap(t => t.core)).size, 42);
  assert(editorial.teams.some(t => t.core.includes('darkaSternguard')));
  assert(editorial.teams.some(t => t.core.includes('necroChronomancer')));
  assert(!editorial.teams.some(t => t.core.includes('spaceBaldr')));
  const gsc = data.teams[0].flexAnalysis.flex.find(r => r.unit === 'tyranWingedPrime');
  const blood = data.teams[2].flexAnalysis.flex.find(r => r.unit === 'bloodTerminator');
  assert.deepEqual([gsc.attempts,gsc.denominator,gsc.clears,gsc.wars],[948,5032,910,180]);
  assert.deepEqual([blood.attempts,blood.denominator,blood.clears,blood.wars],[763,3997,643,185]);
  assert(!page.includes('October 2026 infographic'));
  assert(!page.includes('3.8% occurrence'));
}

// Accepted October V9: full-core counts and independent four-of-five cohorts.
if (editorial.edition === 'October 2026') {
  assert.equal(new Set(data.teams.flatMap(t => t.core)).size, 41);
  assert.deepEqual(data.scope, { seasons: [25, 26, 27], tiers: [4, 5], wars: 162, eligibleAttacks: 69521 });
  assert.deepEqual(data.teams.map(t => [t.clears, t.attempts]), [[2353,2473],[180,198],[813,897],[305,348],[2086,2381],[1416,1622],[330,388],[1855,2237],[814,1036],[1698,2204]]);
  assert.deepEqual(editorial.teams.filter((_, i) => data.teams[i].flexAnalysis).map(t => t.title), ['GSC', 'Blood Angels', 'Orks']);
  assert.equal(data.units['mow:death_crawler_01'].name, 'PBC');
  assert.equal(data.units.thousSekhetar.name, 'Sekhetar');
}

// September 12 refresh: independently verified raw death states, Medicae buffs and lineups.
// Evidence: V4 exports/validation.json and exports/core_win_metrics.csv.
if (editorial.edition === 'September 2026') {
  const genes = data.teams[0], howl = data.teams[2];
  assert.deepEqual([genes.clears, genes.attempts, genes.perfect, genes.metrics.meds_up.numerator, genes.metrics.meds_up.denominator, genes.metrics.perfect_meds_up.numerator], [2886,3033,2024,1846,1965,1237]);
  const blood = data.teams.find(t => t.core.includes('bloodDante'));
  assert.deepEqual([blood.clears,blood.attempts,blood.perfect,blood.metrics.meds_up.numerator,blood.metrics.meds_up.denominator,blood.metrics.perfect_meds_up.numerator],[1839,2115,982,1134,1348,548]);
  assert.deepEqual([blood.flexAnalysis.attempts,blood.flexAnalysis.clears,blood.flexAnalysis.failures,blood.flexAnalysis.completeCoreAttempts,blood.flexAnalysis.replacementAttempts],[2930,2510,420,2115,815]);
  assert.deepEqual(blood.flexAnalysis.flex[0],{unit:'bloodTerminator',attempts:236,share:236/2930});
  assert.deepEqual(howl.flex.slice(0,3).map(r => [data.units[r.unit].name,r.attempts,r.share]), [['Khârn',1215,1215/2199],['Kariyan',1004,1004/2199],['Bellator',575,575/2199]]);
}

if (reportPath) {
  const report = readReport(resolve(reportPath));
  assert.deepEqual(normalizeReport(report), data, 'Generated dataset differs from the explicit accepted report');
  const bad = { ...report, cards: report.cards.slice(1) };
  assert.throws(() => normalizeReport(bad), /Editorial mapping required/);
  assert.throws(() => normalizeReport({ ...report, cards: [...report.cards, { ...report.cards[0], core_id: 'unexpected_core' }] }), /Editorial mapping required/);
  const badFlex = structuredClone(report);
  badFlex.cards.find(c => c.flex_analysis).flex_analysis.variants[0].attacks *= 5;
  assert.throws(() => normalizeReport(badFlex), 'Counting a full-core battle five times must fail');
  // Check exact co-occurrence and all row metrics directly against source records.
  for (const t of data.teams) {
    const raw = report.cards.find(c => c.core_id === t.id);
    for (const [cohort, sourceCohort] of [[t,raw], ...(t.flexAnalysis ? [[t.flexAnalysis,raw.flex_analysis]] : [])]) {
    for (const row of cohort.flex) {
      const option = sourceCohort.individual_flex.find(r => r.unit === row.unit);
      if (option) assert.deepEqual([row.attempts,row.denominator,row.clears,row.clearRate,row.wars], [option.attacks,sourceCohort.attacks,option.clears,option.clear_rate,option.wars]);
      else assert.deepEqual([row.attempts,row.clears,row.clearRate,row.wars],[0,0,null,0]);
    }
    if (cohort.replacementLineups) {
      assert.equal(cohort.replacementLineups.length, sourceCohort.variants.filter(row => row.omitted_core.length).length);
      for (const row of cohort.replacementLineups) {
        const original = sourceCohort.variants.find(v => JSON.stringify(v.team) === JSON.stringify(row.team));
        assert.deepEqual(row.omittedCore, original.omitted_core);
        assert.deepEqual(row.team.filter(id => !t.core.includes(id)), [row.replacement]);
        assert.deepEqual([row.attempts,row.clears,row.wars],[original.attacks,original.clears,original.wars]);
      }
    }
    for (const [key, sourceKey] of [['combinations','variants'],['mows','mows'],['teamMows','exact']]) {
      const identity = r => JSON.stringify([r.team || [], r.unit || '', r.mow || '']);
      const ordered = [...sourceCohort[sourceKey]].sort((a,b) => b.attacks-a.attacks || (b.clear_rate ?? -1)-(a.clear_rate ?? -1) || (identity(a)<identity(b)?-1:identity(a)>identity(b)?1:0));
      // Source team arrays are canonical. A tie uses unit, team, support; within each table this is the same ordering.
      for (const [i,row] of cohort[key].rows.entries()) {
        const source = ordered[i];
        assert.deepEqual([row.team,row.unit,row.mow,row.attempts,row.clears,row.failures,row.perfect,row.clearRate], [source.team,source.unit,source.mow,source.attacks,source.clears,source.failures,source.outcomes.Perfect,source.clear_rate]);
      }
    }
    }
  }
  console.log('Accepted report reconciled; changed-core rejection and exact co-occurrence checks passed.');
}
console.log(`Guild Wars checks passed: 10 cores, ${new Set(data.teams.flatMap(t => t.core)).size} distinct heroes, ${flexCount} flex heroes, ${lineupCount} replacement lineups, single observed disclosure per core, up to ten rate-ranked configurations, counts, denominators, assets, and labels.`);
