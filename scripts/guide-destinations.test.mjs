import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createReplayLibraryData } from '../src/lib/replayLibrary.ts';
import {
  bossDestination,
  bossSearchEntries,
  currentBossGuide,
  rankingDestination,
} from '../src/lib/guideDestinations.ts';
import { createSearchMeasurement, destinationType, matchGuides } from '../src/lib/guideSearch.ts';
import { topRows } from '../src/lib/hero-scoring.mjs';
import { coverSections, guildRaidCrumb, heroFilter } from '../src/lib/coverBreadcrumbs.ts';

const read = (path) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const data = (file) => JSON.parse(read('data/' + file + '.json'));
const replayData = (name) => data('replay-library/' + name);
const bosses = replayData('bosses');
const bossKeys = bosses.map((b) => b.Boss);
const youtube = read('lib/replayLibraryData.ts').match(
  /import replayRows from ['"]..\/data\/(.+?)\.json['"]/,
)[1];
const library = createReplayLibraryData(
  [...data(youtube), ...replayData('raidman-replays')],
  bosses,
  replayData('characters'),
  replayData('maps_directory'),
  replayData('team_templates'),
);
const { currentSeason } = data('guild-raid/website-season');
const pathsFor = (season) => ['/guild-raid/s' + season + '/'];
const guide = currentBossGuide(String(currentSeason), pathsFor(currentSeason));
const deepLinks = bossSearchEntries(guide);

test('Horde searches distinguish Survival events from general guides and boards', () => {
  for (const event of data('horde/archive').events)
    assert.equal(destinationType([event.name, '/horde/survival/' + event.slug + '/', '']), 'event');
  for (const path of ['', 'onslaught/', 'onslaught/scoring/', 'survival/', 'survival/tiers/'])
    assert.equal(destinationType(['Horde', '/horde/' + path, '']), 'guide');
});

test('Boss Meta and season covers link home and to the Guild Raid section', () => {
  assert.equal(coverSections.Tacticus, '/');
  assert.deepEqual(guildRaidCrumb, { label: 'Guild Raid', href: '/guild-raid/' });
  assert.equal(coverSections[guildRaidCrumb.label], guildRaidCrumb.href);
});

test('cover links preserve directory filters and default rating order', () => {
  for (const [field, label] of [['alliance', 'Xenos'], ['faction', "T'au Empire"], ['faction', "Emperor's Children"]]) {
    const crumb = heroFilter(field, label);
    assert.equal(crumb.label, label);
    const url = new URL(crumb.href, 'https://example.test/');
    assert.equal(url.pathname, '/heroes/');
    assert.deepEqual(Object.fromEntries(new URLSearchParams(url.hash.slice(1))), {
      [field]: label, sort: 'overall', direction: 'desc',
    });
  }
});

test('Boss Meta, replay controls, catalog and current lineup agree on canonical boss keys', () => {
  const canonical = new Set(bossKeys);
  assert.equal(bossKeys.length, canonical.size);
  assert.deepEqual(new Set(Object.keys(data('BossMeta_Scoring').picks)), canonical);
  assert.deepEqual(new Set(library.replays.map((r) => r.boss)), canonical);
  assert.deepEqual(new Set(library.bosses.map((b) => b.value)), canonical);
  assert.ok(guide);
  for (const slot of guide.slots) assert.ok(canonical.has(slot.boss), 'Unmapped boss: ' + slot.boss);
  assert.throws(() => bossDestination('Not in catalog', library.bosses), /mapping/);
  assert.throws(() => bossDestination(bossKeys[0], []), /mapping/);
});

// Exercise the page's actual query parsing and filter implementation without loading the DOM.
const source = read('pages/replay-library/index.astro');
function section(start, end) {
  const i = source.indexOf('const ' + start + ' =');
  const j = source.indexOf('const ' + end + ' =', i);
  assert.ok(i >= 0 && j > i, 'Replay Library filter section: ' + start);
  return source.slice(i, j);
}
const filters = runInNewContext(
  [
    section('FILTER_QUERY_PARAMS', 'sortState'),
    section('getAvailableMaps', 'applyFiltersToControls'),
    section('getActiveFilters', 'writeFiltersToUrl'),
    section('parseDateFilterTimestamp', 'updateMinimumDamageLabel'),
    section('filterReplays', 'getSortValue'),
    'href => { window.location.href = href; readFiltersFromUrl(); return { ...state, rows:filterReplays(), shared:addActiveFiltersToUrl(new URL(href)) }; }',
  ].join('\n'),
  { URL, window: { location: {} }, defaultBoss: 'Avatar', replayLibraryData: library },
);
const visit = (path) => filters(new URL(path, 'https://example.test/').href);

test('each boss-only link preserves all matching rows and leaves the other filters open', () => {
  for (const key of bossKeys) {
    const { teamsHref, replayHref } = bossDestination(key, library.bosses);
    const url = new URL(replayHref, 'https://example.test/');
    assert.equal(teamsHref, '/guild-raid/boss-meta/#' + key.toLowerCase().replaceAll(' ', '-'));
    assert.equal(url.pathname, '/replay-library/');
    assert.equal(url.hash, '#replay-results-heading');
    assert.deepEqual([...url.searchParams], [['boss', key]]);
    const result = visit(replayHref);
    assert.equal(result.boss, key);
    assert.equal(result.shared.href, url.href);
    assert.deepEqual(
      result.rows,
      library.replays.filter((row) => row.boss === key),
    );
  }
});

test('direct entry, valid empty, unknown, duplicate, team and all-boss scopes remain distinct', () => {
  assert.equal(visit('/replay-library/').boss, 'Avatar');
  const unknown = visit('?boss=Unrecognized');
  assert.equal(unknown.unknownBoss, true);
  assert.equal(unknown.rows.length, 0);
  assert.equal(visit(unknown.shared).unknownBoss, true);
  assert.equal(visit('?boss=Unrecognized&boss=Cawl').boss, 'Cawl');
  assert.equal(visit('?boss=all').rows.length, library.replays.length);
  assert.equal(visit('?source=raidman').boss, '');
  assert.equal(visit('?team=' + encodeURIComponent(library.teams[0])).boss, '');
  const validEmpty = visit('?boss=Cawl&minDate=9999-12-31');
  assert.equal(validEmpty.boss, 'Cawl');
  assert.equal(validEmpty.unknownBoss, false);
  assert.equal(validEmpty.rows.length, 0);
});

test('all short names, full names and listed aliases find precise, unique boss destinations', () => {
  assert.equal(new Set(deepLinks.map((entry) => entry[1])).size, deepLinks.length);
  assert.equal(deepLinks.length, 2 * bossKeys.length + new Set(guide.slots.map((s) => s.boss)).size);
  for (const row of bosses) {
    const { teamsHref, replayHref } = bossDestination(row.Boss);
    const names = [
      row.Boss,
      row['Long Name'],
      row['Common Abbreviations'],
      row['Common Misspellings / Variants'],
    ];
    for (const alias of names.flatMap((s) => s?.split(',') ?? []).filter(Boolean)) {
      const matches = matchGuides(deepLinks, alias.trim().toUpperCase());
      assert.ok(
        matches.some((e) => e[1] === teamsHref && destinationType(e) === 'boss_teams'),
        alias,
      );
      assert.ok(
        matches.some((e) => e[1] === replayHref && destinationType(e) === 'boss_replays'),
        alias,
      );
      if (guide.slots.some((slot) => slot.boss === row.Boss)) {
        assert.ok(
          matches.some((e) => e[0].startsWith(row.Boss + ' ·') && destinationType(e) === 'raid_season'),
          alias,
        );
      }
    }
  }
  const teams = (q) =>
    matchGuides(deepLinks, q)
      .filter((e) => e[3] === 'boss_teams')
      .map((e) => e[0]);
  assert.deepEqual(teams('Nid').sort(), ['Hive Tyrant teams', 'Tervigon teams']);
  assert.deepEqual(teams('SK'), ['Screamer teams']);
  assert.deepEqual(teams('HT'), ['Hive Tyrant teams']);
  assert.deepEqual(teams('Bélisarius-Cawl'), ['Cawl teams']);
  assert.deepEqual(teams('mortari'), ['Mortarion teams']);
  assert.equal(matchGuides(deepLinks, 'Boss Meta').length, 0);
  assert.equal(matchGuides(deepLinks, 'L.R.E.').length, 0);
  assert.equal(matchGuides(deepLinks, 'Cawl re')[0][0], 'Cawl replays');
  assert.deepEqual(teams('The Lion'), ['Lion teams']);
  assert.equal(matchGuides(deepLinks, 'zzz-nomatch').length, 0);
});

test('rollover changes the season link, omits absent bosses and does not invent unavailable destinations', () => {
  for (const season of [115, 116]) {
    const links = bossSearchEntries(currentBossGuide(String(season), pathsFor(season)));
    const href = (name) => matchGuides(links, name).find((e) => e[3] === 'raid_season')?.[1];
    assert.equal(href('Cawl'), season === 115 ? '/guild-raid/s115/#boss-m1' : '/guild-raid/s116/#boss-m2');
    assert.equal(href('Mortarion'), season === 115 ? undefined : '/guild-raid/s116/#boss-l5');
    assert.equal(href('Lion'), season === 115 ? '/guild-raid/s115/#boss-m3' : undefined);
  }
  assert.equal(currentBossGuide('115', []), undefined);
  assert.ok(!bossSearchEntries().some((e) => e[3] === 'raid_season'));
});

test('the featured rankings enter at rank one across publications, independently of the featured portrait', () => {
  for (const month of ['2026-11', '2026-12']) {
    const edition = data('heroes/releases/' + month);
    const ranked = topRows(edition.heroes, edition.cutoff_count, edition.include_cutoff_ties);
    assert.equal(ranked[0].rank, 1);
    assert.equal(rankingDestination(ranked), '/heroes/top-10/#rankings');
  }
  assert.equal(rankingDestination([{ slug: 'someone-else' }]), '/heroes/top-10/#rankings');
  assert.equal(rankingDestination([]), '/heroes/');
});

test('search views settle once, suppress hidden, empty and intermediate edits, and flush immediate selections', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sent = [];
  let visible = true;
  const m = createSearchMeasurement(
    () => visible,
    (view) => {
      sent.push(view);
      return true;
    },
  );
  m.update('C', 45);
  t.mock.timers.tick(250);
  m.update('Ca', 10);
  m.update('Cawl', 3);
  t.mock.timers.tick(449);
  assert.equal(sent.length, 0);
  const immediate = m.flush();
  assert.ok(immediate);
  assert.equal(m.flush(), immediate);
  m.update('Cäw-L', 3);
  t.mock.timers.tick(600);
  assert.deepEqual(sent, [{ search_state_id: immediate, result_count: 3, search_version: 1 }]);
  m.update('zzz', 0);
  visible = false;
  m.schedule();
  t.mock.timers.tick(800);
  assert.equal(sent.length, 1);
  visible = true;
  m.schedule();
  t.mock.timers.tick(450);
  assert.equal(sent.length, 2);
  assert.equal(sent[1].result_count, 0);
  assert.notEqual(sent[1].search_state_id, immediate);
  m.update('   ', 199);
  assert.equal(m.flush(), undefined);
  m.update('Cawl', 3);
  m.reset();
  t.mock.timers.tick(1000);
  assert.equal(sent.length, 2);
  const blocked = createSearchMeasurement(
    () => true,
    () => {
      throw new Error('blocked');
    },
  );
  blocked.update('Cawl', 3);
  assert.equal(blocked.flush(), undefined);
});
