// Compare the public HTML to the maintained lists, including the original News guide.
// Usage: node scripts/check-horde.mjs --outDir "$OUT"
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { minimumTier, onslaughtBoard, roleCutoffs } from '../src/lib/onslaught-tiers.mjs';
import { hordePreview } from '../src/lib/horde-preview.mjs';

const { values } = parseArgs({ options: { outDir: { type: 'string' } } });
assert(values.outDir, 'Supply the directory from the UTC build with --outDir');
const read = (name) => readFileSync(resolve(values.outDir, name), 'utf8');
const page = (route) => read(route.slice(1) + 'index.html');
const source = (name) =>
  JSON.parse(readFileSync(new URL('../src/data/horde/' + name + '.json', import.meta.url)));
const { heroes } = source('tiers');
const { events, machines } = source('archive');
const all = (html, regex) => Array.from(html.matchAll(regex), (m) => m[1]);
function unique(items, label) {
  assert.equal(new Set(items).size, items.length, 'Duplicates in ' + label);
}
const home = '/horde/',
  survival = home + 'survival/',
  onslaught = home + 'onslaught/',
  scoring = onslaught + 'scoring/',
  general = survival + 'tiers/';
const slugs = events.map((e) => e.slug);
const routes = [
  home,
  survival,
  onslaught,
  scoring,
  general,
  ...slugs.map((slug) => survival + slug + '/'),
].sort();
unique(routes, 'Horde routes');
const search = JSON.parse(read('guide-index.json')).map(([, url]) => url);
const site = all(read('sitemap.xml'), /<loc>([^<]+)<\/loc>/g).map((loc) => new URL(loc).pathname);
for (const list of [search, site])
  assert.deepEqual(list.filter((url) => url.startsWith(home)).sort(), routes, 'Horde discovery routes');
for (const url of [survival, onslaught, '/lre/'])
  assert(page(home).includes('href="' + url + '"'), 'Missing choice ' + url);
assert(page(onslaught).includes('href="' + scoring + '"'), 'Missing Onslaught scoring link');
const scoringPage = page(scoring);
assert(scoringPage.includes('href="' + onslaught + '"'), 'Missing return to Onslaught tiers');
const model = JSON.parse(scoringPage.match(/<script[^>]*id="study"[^>]*>([^]*?)<\/script>/)[1]);
assert.equal(model.heroes.length, heroes.length);
assert.equal(model.enemies.length, 17);
assert.equal(model.waves.length, 40);
assert.equal(Object.keys(model.kit.relics).length, 38);
assert.equal(Object.keys(model.kit.byHero).length, 71);
const { bySlug, counts, studies } = onslaughtBoard();
const cutoffs = scoringPage.match(/<table class="tier-cutoffs">([^]*?)<\/table>/)?.[1] ?? '';
for (const [tab, floor] of Object.entries(minimumTier)) {
  const row = cutoffs.split('href="#' + tab + '"')[1]?.split('</tr>')[0] ?? '';
  const cells = all(row, /<td>([^]*?)<\/td>/g).map((cell) => cell.replace(/<[^>]*>/g, '').trim());
  assert.deepEqual(
    cells,
    ['A', 'B', 'C', 'D'].map((g) => (g === floor ? 'Min' : (roleCutoffs[tab][g]?.toFixed(3) ?? '—'))),
    tab + ' tier minimum and earned cutoffs',
  );
}
unique(all(scoringPage, /\sid="([^"]+)"/g), 'Onslaught scoring IDs');
assert.deepEqual(all(scoringPage.match(/<nav id="nav"[^]*?<\/nav>/)[0], /href="#([^"]+)"/g), [
  'wave-clear',
  'healing',
  'summons',
  'support',
  'matrix',
  'a3',
]);
assert.match(scoringPage, /id="a3"[^]*?id="matchups"[^]*?id="enemies"[^]*?id="enemySort"/);
const legacy = onslaught + 'matchups/';
assert.match(page(legacy), /name="robots" content="noindex"/);
for (const path of [legacy.slice(0, -1), legacy])
  assert(read('_redirects').includes(path + ' ' + scoring + ' 301'));
assert(page(onslaught).includes('href="' + scoring + '#tiers"'));
const section = (tab, next) =>
  scoringPage.split('<section id="' + tab + '"')[1].split('<section id="' + next + '"')[0];
const healingPage = section('healing', 'summons'),
  summonsPage = section('summons', 'support'),
  supportPage = section('support', 'matrix');
for (const [tab, next, n] of [
  ['wave-clear', 'healing', 50],
  ['healing', 'summons', 13],
  ['summons', 'support', 19],
  ['support', 'matrix', 37],
]) {
  const content = section(tab, next);
  const study = studies[tab];
  const rows = study.rows;
  assert.equal(rows.length, n);
  assert(!/\b(NaN|undefined|Infinity)\b/.test(content), 'Invalid number in ' + tab);
  const slugs = rows.map((r) => r.hero.slug);
  assert.deepEqual(all(content, /id="score-([^"]+)"/g), slugs, tab + ' deep links');
  assert.deepEqual(
    all(content, /data-(?:wave|healing|support|summons)-rank="([^"]+)"/g),
    slugs,
    tab + ' order',
  );
  assert.deepEqual(
    all(content.split('<table class="role-ranks"')[1].split('</table>')[0], /href="#a3\/([^"]+)"/g),
    slugs,
    tab + ' tests',
  );
  assert.deepEqual(
    all(content, /class="role-total">\s*(?:<small[^>]*>Role score<\/small>)?\s*<strong>([0-9.]+)<\/strong>/g),
    rows.map((r) => r.score.toFixed(3)),
    tab + ' scores',
  );
  for (const key of Object.keys(rows[0].factors))
    assert.deepEqual(
      all(content, new RegExp('data-factor="' + key + '">([0-9.]+)</span>', 'g')),
      rows.map((r) => r.factors[key].toFixed(2)),
      tab + ' ' + key,
    );
  if (tab !== 'healing')
    assert.equal(all(content, /class="(role-condition)"/g).length, rows.length, tab + ' conditions');
}
const { rows: ranked, survived, adjacentDeathWaves, finalThreats } = studies.healing;
assert.equal(survived, 12);
assert.equal(adjacentDeathWaves, 6);
assert.equal(finalThreats, 1);
for (const id of ['survivedAttacks', 'adjacentDeathWaves', 'finalThreats'])
  assert(healingPage.includes('id="' + id + '"'), id);
assert(healingPage.includes('id="baldrTotal">1</b>'), 'One use of Rites of Morkai');
assert(healingPage.includes('id="chaliceTotal">10,488 HP'), 'Chalice across all four allies');
assert.deepEqual(
  all(healingPage, /class="expected-revives">([0-9.]+) \/ run<\/small>/g),
  ranked.filter((r) => r.revive.expected > 0).map((r) => String(r.revive.expected)),
  'Expected saves in one A3 run',
);
assert.match(healingPage, /Healing\s*<small>50%<\/small>/);
assert.match(healingPage, /Revive\s*<small>20%<\/small>/);
assert.doesNotMatch(healingPage, /Atk kept|Attack kept/);
assert.deepEqual(
  all(healingPage, /class="recovered-hp">([0-9,]+) HP<\/small>/g),
  ranked.map((r) => Math.round(r.restored).toLocaleString('en-US')),
  'Average recovery per wave',
);
for (const part of ['turns', 'revives'])
  assert(
    healingPage.includes('href="#healing/' + part + '"') && healingPage.includes('id="' + part + '"'),
    'Missing Heal & repair section ' + part,
  );
assert.deepEqual(
  all(healingPage, /data-recovery="([^"]+)"/g).sort(),
  heroes
    .filter((h) => h.role === 'Heal & repair')
    .map((h) => h.slug)
    .sort(),
  'Match every healer and mechanic once',
);
assert.deepEqual(all(healingPage, /data-return="([^"]+)"/g).sort(), [
  'baldr',
  'incisus',
  'isabella',
  'nauseous',
]);
const { rows: support } = studies.support;
assert.deepEqual(
  all(supportPage, /class="extra-hp">([0-9,]+) HP<\/small>/g),
  support.map((r) => Math.round(r.extra).toLocaleString('en-US')),
  'Extra damage',
);
assert.deepEqual(
  all(supportPage, /class="saved-hp">([0-9,]+) HP<\/small>/g),
  support.map((r) => Math.round(r.saved).toLocaleString('en-US')),
  'Damage prevented',
);
const { rows: summons } = studies.summons;
assert.doesNotMatch(summonsPage, /data-factor="screen"/);
const count = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
assert.deepEqual(
  all(summonsPage, /class="summon-waves">([^<]+)<\/small>/g),
  summons.map((r) => count(r.deployed) + (r.deployed === 1 ? ' wave' : ' waves')),
  'Waves with reinforcements',
);
assert.deepEqual(
  all(summonsPage, /class="summon-count">([^<]+)<\/small>/g),
  summons.map((r) => count(r.fighters) + ' / run'),
  'New summons per run',
);
assert.deepEqual(
  all(summonsPage, /Field presence · ([0-9.]+) \/ 12/g),
  summons.map((r) => count(r.turns)),
);
assert.deepEqual(
  all(supportPage, /Ideal ([0-9.]+) · Mixed/g),
  support.map((r) => r.support.toFixed(2)),
);
assert.deepEqual(
  all(supportPage, /· Mixed ([0-9.]+)/g),
  support.map((r) => r.team.mixed.toFixed(2)),
);
assert.deepEqual(model.adjustments, studies.healing.adjustments);
assert(!model.run, 'Keep long-run simulation inputs out of the browser');
for (const { rows } of Object.values(studies))
  for (const row of rows) {
    const hero = model.heroes.find((h) => h.slug === row.hero.slug);
    assert.deepEqual(hero.combat, [row.factors.attack, row.factors.toughness], hero.slug + ' matrix');
  }
const drawerLinks = [onslaught, scoring, '/lre/', survival, general, home + '#scores'];
for (const route of ['/', ...routes]) {
  const drawer = page(route).match(/<details[^>]+id="horde-menu"[^]*?<\/details>/)?.[0] || '';
  assert.deepEqual(all(drawer, /href="([^"]+)"/g), drawerLinks, 'Horde drawer on ' + route);
  assert.equal(all(drawer, /data-ga4-nav-section="(horde)"/g).length, drawerLinks.length);
}
assert(page(home).includes('id="scores"'));
assert(
  JSON.parse(read('guide-index.json')).some(
    ([, url, tags]) => url === home && tags.toLowerCase().includes('horde scores'),
  ),
);
for (const tab of ['wave-clear', 'healing', 'summons', 'support'])
  assert.doesNotMatch(
    scoringPage,
    new RegExp('<section id="' + tab + '"[^>]* hidden'),
    'Read each ranking without scripts',
  );
const preview = hordePreview(heroes, bySlug);
const labels = new Map(heroes.map((h) => [h.slug, h.short.replaceAll("'", '’')]));
const byName = (a, b) => labels.get(a.slug).localeCompare(labels.get(b.slug), 'en');
const components = (r) => [r.onslaught, r.lre, r.survival, r.horde];
const pickerValues = (r) => components(r).map((score, i) => score.toFixed(i === 3 ? 2 : 3));
const picker = page(home).match(/<select id="score-hero"[^]*?<\/select>/)?.[0] ?? '';
const options = [
  ...picker.matchAll(/<option value="([^"]+)"[^>]*data-values="([^"]+)"[^>]*data-tier="([^"]+)"/g),
];
assert.deepEqual(
  options.map((m) => m.slice(1)),
  preview.toSorted(byName).map((r) => [r.slug, pickerValues(r).join(','), bySlug[r.slug].grade]),
  'January picker',
);
const hordeRanking = preview.toSorted((a, b) => b.horde - a.horde || byName(a, b));
const hub = page(home);
assert.doesNotMatch(hub, /How the preview works|<details[^>]*id="compare-horde"/);
assert.match(hub, /<section[^>]*id="compare-horde"/);
assert.deepEqual(
  all(hub, /data-leader="([^"]+)"/g),
  hordeRanking.slice(0, 3).map((r) => r.slug),
  'Horde leaders',
);
assert.equal(all(hub, /id="(horde-search)"/g).length, 1);
const comparison = Array.from(hub.matchAll(/<tr data-preview="([^"]+)"[^]*?<\/tr>/g), (m) => [
  m[1],
  ...all(m[0], /<td[^>]*>\s*(?:<a[^>]*>)?([0-9.]+)(?:<\/a>)?\s*<\/td>/g),
]);
assert.deepEqual(
  comparison,
  hordeRanking.map((r) => [r.slug, ...components(r).map((score) => score.toFixed(3))]),
  'Sortable January preview',
);
assert.deepEqual(
  all(page(home).split('id="compare-horde"')[1].split('</table>')[0], /data-score="([^"]+)"/g).map(Number),
  hordeRanking.flatMap(components),
  'Sorting uses full-precision scores',
);
for (const h of heroes) {
  const testHero = model.heroes.find((candidate) => candidate.id === h.unitId);
  assert.equal(testHero.slug, h.slug);
  assert.equal(testHero.grade, bySlug[h.slug]?.grade ?? '');
  assert.deepEqual(testHero.placement, bySlug[h.slug]);
  assert.equal(testHero.score, h.scores?.onslaught ?? null);
  assert.equal(testHero.role, h.role || '');
  assert.equal(testHero.abilities.length, 2);
}
for (const path of [...model.enemies, ...model.heroes]
  .map((h) => h.portrait)
  .concat(Object.values(model.kit.relics).map((r) => r.icon)))
  assert(readFileSync(resolve(values.outDir, path.slice(1))).length > 0, 'Missing asset ' + path);
assert(!scoringPage.includes('/Users/') && !scoringPage.includes('localhost:'), 'Local data in scoring');
assert.deepEqual(all(page(survival), /data-archive="([^"]+)"/g), slugs, 'Event display order');
assert.deepEqual(
  events.map((e) => e.start),
  events
    .map((e) => e.start)
    .sort()
    .reverse(),
  'Newest event first',
);

const known = new Set(heroes.map((h) => h.slug));
unique(
  heroes.map((h) => h.slug),
  'hero slugs',
);
unique(
  heroes.map((h) => h.unitId),
  'hero IDs',
);
for (const h of heroes) {
  if (h.status === 'pending') {
    for (const key of ['horde', 'scores', 'onslaught', 'survival'])
      assert.equal(h[key], undefined, h.slug + ' pending ' + key);
    continue;
  }
  const { survival, lre, onslaught } = h.scores;
  assert([survival, lre, onslaught].every(Number.isFinite), h.slug + ' component scores');
  assert.equal(h.horde, Math.round(((survival + lre + onslaught) * 2) / 3) / 2, h.slug + ' Horde score');
  assert(h.role && h.survival && h.onslaught, h.slug + ' missing placement');
}
for (const [mode, route] of [
  ['onslaught', onslaught],
  ['survival', general],
]) {
  const board = page(route);
  const lanes = board.split('<section class="lane" data-tier="').slice(1);
  assert.deepEqual(
    lanes.map((section) => section.split('"')[0]),
    mode === 'onslaught' ? [...Object.keys(counts), '–'] : ['S', 'A', 'B', 'C', '–'],
    mode + ' lanes',
  );
  for (const lane of lanes) {
    const grade = lane.split('"')[0];
    const expected = heroes
      .filter((h) => ((mode === 'onslaught' ? bySlug[h.slug]?.grade : h.survival) ?? '–') === grade)
      .map((h) => h.slug);
    assert.deepEqual(all(lane, /data-hero="([^"]+)"/g), expected, mode + ' ' + grade);
  }
}

// A job opens in place, with exactly the same S heroes as its Onslaught filter.
const decodeRole = (s) => s.replaceAll('&amp;', '&').replaceAll('&#38;', '&');
const roles = all(page(onslaught), /data-role="([^"]+)"/g)
  .slice(1)
  .map(decodeRole);
const jobs = all(page(home), /<details class="job">([^]*?)<\/details>/g);
assert.equal(roles.length, 4, 'Four Onslaught roles');
for (const pattern of [/data-track="([^"]+)"/g, /data-role="([^"]+)"/g])
  assert.deepEqual(all(hub, pattern), all(page(onslaught), pattern), 'Horde and Onslaught filters');
const byHero = new Map(heroes.map((h) => [h.slug, h]));
assert.deepEqual(
  Array.from(
    hub.matchAll(/<tr data-preview="([^"]+)"[^>]*data-alliance="([^"]+)" data-job="([^"]+)"/g),
    ([, slug, alliance, role]) => [slug, alliance, decodeRole(role)],
  ),
  hordeRanking.map(({ slug }) => [slug, byHero.get(slug).alliance, byHero.get(slug).role]),
  'Filterable Horde roster in full score order',
);
assert.deepEqual(
  jobs.map((job) => decodeRole(job.match(/<summary>[^]*?<strong>([^<]+)<\/strong>/)[1])),
  roles,
);
for (const [index, job] of jobs.entries()) {
  const role = roles[index];
  const examples = heroes.filter((h) => h.role === role && bySlug[h.slug]?.grade === 'S');
  assert.deepEqual(
    all(job, /href="([^"]+)"/g),
    examples.map((h) => '/heroes/' + h.slug + '/'),
    role,
  );
  assert.deepEqual(
    all(job.split('</summary>')[1], /<img src="([^"]+)"/g),
    examples.map((h) => h.face),
    role,
  );
  assert.equal(job.includes('class="job-empty"'), examples.length === 0, role + ' empty state');
}
assert.equal(
  all(jobs.join(''), /href="([^"]+)"/g).length,
  heroes.filter((h) => bySlug[h.slug]?.grade === 'S').length,
);

// Check the same partners and tier order players see on the original guide.
const news = page('/news/machine-spirit-resurgent/');
const partners = Array.from(
  news.matchAll(
    /class="spirit-tier-letter" aria-label="([SABC]) tier"[^]*?<ul class="spirit-portraits"[^>]*>([^]*?)<\/ul>/g,
  ),
  ([, grade, group]) => ({
    label: grade.toUpperCase(),
    heroes: all(group, /href="#pick-([^"]+)"/g),
    machines: [],
  }),
);
assert.equal(partners.flatMap((r) => r.heroes).length, 34, 'Actus partners in News');
let charts = 0,
  placements = 0,
  units = 0;
for (const event of events) {
  const html = page(survival + event.slug + '/');
  const sources = [...event.sources];
  if (event.slug === 'actus') {
    sources.unshift({ key: 'tm', rows: partners });
    for (const trigger of ['cover', 'image', 'caption']) {
      assert.equal(
        html.split('data-ga4-link-source="' + trigger + '"').length,
        2,
        'Artwork entry ' + trigger,
      );
    }
    assert.equal(all(html, /data-row="([^"]+)"/g).length, 35, 'Actus comparison');
    assert.equal(all(html, /data-split="(true)"/g).length, 14, 'Actus differences');
  }
  const sections = html.split('data-chart="').slice(1);
  const keys = sources.map((s) => s.key);
  unique(keys, event.slug + ' sources');
  if (sources.length > 1) keys.push('compare');
  assert.deepEqual(
    sections.map((s) => s.split('"')[0]),
    keys,
    event.slug + ' charts',
  );
  for (const [i, source] of sources.entries()) {
    const label = event.slug + ' ' + source.key;
    const section = sections[i];
    if (source.key !== 'tm') {
      assert.equal(new URL(source.url).searchParams.get('t'), source.at + 's', label + ' timestamp');
      assert(section.replaceAll('&amp;', '&').includes('href="' + source.url + '"'), label + ' source link');
    }
    const bands = section.split('data-band="').slice(1);
    const members = source.rows.flatMap((row) => row.heroes);
    unique(members, label);
    assert(
      members.every((slug) => known.has(slug)),
      label + ' unknown hero',
    );
    assert.deepEqual(
      bands.map((b) => b.split('"')[0]),
      source.rows.map((r) => r.label),
      label + ' labels',
    );
    for (const [r, row] of source.rows.entries()) {
      const tiles = bands[r].split('class="tiles"')[1].split('</div>')[0];
      assert.deepEqual(all(tiles, /data-person="([^"]+)"/g), row.heroes, label + ' ' + row.label);
    }
    const expected = source.rows.flatMap((r) => r.machines);
    assert(
      expected.every((key) => machines[key]),
      label + ' unknown machine',
    );
    assert.deepEqual(all(section, /data-machine="([^"]+)"/g), expected, label + ' machines');
    charts++;
    placements += members.length;
    units += expected.length;
  }
}
console.log(
  routes.length +
    ' Horde pages, ' +
    heroes.length +
    ' heroes on both boards, ' +
    charts +
    ' charts, ' +
    placements +
    ' hero placements and ' +
    units +
    ' machines verified.',
);
