// Compare the public HTML to the maintained lists, including the original News guide.
// Usage: node scripts/check-horde.mjs --outDir "$OUT"
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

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
  general = survival + 'tiers/';
const slugs = events.map((e) => e.slug);
const routes = [home, survival, onslaught, general, ...slugs.map((slug) => survival + slug + '/')].sort();
unique(routes, 'Horde routes');
const search = JSON.parse(read('guide-index.json')).map(([, url]) => url);
const site = all(read('sitemap.xml'), /<loc>([^<]+)<\/loc>/g).map((loc) => new URL(loc).pathname);
for (const list of [search, site])
  assert.deepEqual(list.filter((url) => url.startsWith(home)).sort(), routes, 'Horde discovery routes');
for (const url of [survival, onslaught, '/lre/'])
  assert(page(home).includes('href="' + url + '"'), 'Missing choice ' + url);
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
    ['S', 'A', 'B', 'C', '–'],
    mode + ' lanes',
  );
  for (const lane of lanes) {
    const grade = lane.split('"')[0];
    const expected = heroes.filter((h) => (h[mode] ?? '–') === grade).map((h) => h.slug);
    assert.deepEqual(all(lane, /data-hero="([^"]+)"/g), expected, mode + ' ' + grade);
  }
}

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
