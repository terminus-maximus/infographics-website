// Run after npm run build. Add a backend index path for full source reconciliation.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eligibleCharacters, highPointsCombinations, selectedPoints } from '../src/lib/lrePlanner.ts';
import { eventRoutes, readBackend, normalizeEvent, sourceRecord } from './import-lre.mjs';
import { selectRelatedDiscussions } from '../src/lib/relatedDiscussions.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const buildRoot = process.env.TM_BUILD_DIR || resolve(root, 'dist');
const read = path => readFileSync(resolve(root, path), 'utf8');
const ids = units => units.map(unit => unit.id).sort();
const key = requirements => [...requirements].sort().join(' ');
const catalog = JSON.parse(read('src/data/campaigns/characters.json')).characters;
const discussions = JSON.parse(read('src/data/relatedDiscussions.json'));
const discussionPolicy = JSON.parse(read('src/data/relatedDiscussionPolicy.json'));
const backend = process.argv[2] ? readBackend(process.argv[2]) : null;
if (backend) assert.deepEqual(JSON.parse(read('src/data/lre/sources.json')), sourceRecord(backend.index, backend.events));
let filterStates = 0;

for (const { route } of Object.values(eventRoutes)) {
  const text = read(`src/data/lre/${route}.json`);
  const data = JSON.parse(text);
  const page = read(resolve(buildRoot, `lre/${route}/index.html`));
  const source = backend?.events.find(event => event.route === route).source;
  assert.equal(new Set(ids(data.characters)).size, data.characters.length);
  assert(!/\/Users\/|file:\/\//.test(text), 'Do not ship local source paths');
  if (source) assert.deepEqual(data, normalizeEvent(source, catalog));
  for (const character of data.characters) {
    assert(existsSync(resolve(root, `public${character.portrait}`)), `${route}: missing portrait for ${character.name}`);
  }

  assert(!/<meta name="robots"[^>]*noindex/.test(page));
  assert(page.includes(`Roster data as of Version ${data.characterBuild}`), `${route}: roster version must follow the planner dataset`);
  const sectionOrder = ['Featured Infographic', 'LRE Basics', 'More Event Details', 'id="combinations-heading"', 'id="tracks-heading"'];
  const relatedDiscussions = selectRelatedDiscussions(discussions, discussionPolicy, `/lre/${route}/`);
  if (relatedDiscussions.length) sectionOrder.push('Related Discussions');
  for (const discussion of relatedDiscussions) {
    assert(page.includes(`href="${discussion.url}"`), `${route}: missing discussion ${discussion.id}`);
  }
  for (const [i, title] of sectionOrder.entries()) {
    assert(page.includes(title), `${route}: missing ${title}`);
    if (i) assert(page.indexOf(sectionOrder[i - 1]) < page.indexOf(title), `${route}: misplaced ${title}`);
  }
  assert.match(page, /<details class="event-details"[^>]*>.*?Event Goal.*?Long-Term Strategy.*?<\/details>/s);
  assert(!/<details class="event-details"[^>]*\bopen\b/.test(page), 'Event details should start collapsed');
  assert(page.includes(`src="/images/web/${route}-lre.webp"`));
  assert(page.includes(`href="/images/${route}-lre.png"`));
  assert.equal([...page.matchAll(/data-select-track="/g)].length, data.tracks.length * 2);
  const payload = page.match(/<script[^>]*data-planner-data[^>]*>(.*?)<\/script>/s);
  assert(payload, `${route}: missing interactive planner data`);
  const renderedData = JSON.parse(payload[1]);
  assert.deepEqual(ids(renderedData.characters), ids(data.characters));
  for (const track of renderedData.tracks) {
    assert.deepEqual(track.requirements.map(r => r.points), track.requirements.map(r => r.points).sort((a, b) => b - a));
  }

  for (const track of data.tracks) {
    assert(page.includes(`No ${track.excludedGroups.join(' or ')} characters`));
    const combinations = highPointsCombinations(data.characters, track);
    const allCombinations = [];
    for (let mask = 0; mask < 2 ** track.requirements.length; mask++) {
      const selected = track.requirements.filter((_, i) => mask & (1 << i));
      const requirementIds = selected.map(r => r.id);
      const pool = eligibleCharacters(data.characters, track.id, requirementIds);
      const points = selected.reduce((sum, requirement) => sum + requirement.points, 0);
      assert.equal(selectedPoints(track, requirementIds), points);
      if (selected.length >= 2 && pool.length >= 3) allCombinations.push({ requirementIds, pool, points });
      if (source) {
        // Reconcile every state against the backend's authoritative bans and matches.
        const sourceTrack = source.tracks.find(row => row.id === track.id);
        const expected = source.rosters.local.filter(unit => {
          const entry = unit.variants.regular.eligibility[track.id];
          return !sourceTrack.banned_faction_ids.includes(unit.faction_id)
            && entry.allowed && requirementIds.every(id => entry.matches.includes(id));
        });
        assert.deepEqual(ids(pool), ids(expected), `${route}/${track.id}: ${key(requirementIds)}`);
      }
      filterStates++;
    }
    assert.equal(combinations.length, Math.min(12, allCombinations.length));
    assert.deepEqual(combinations.map(combo => [combo.points, combo.characters.length]),
      allCombinations.sort((a, b) => b.points - a.points || b.pool.length - a.pool.length)
        .slice(0, 12).map(combo => [combo.points, combo.pool.length]));
    if (source) {
      const intersections = source.intersections.local.regular[track.id];
      assert.equal(allCombinations.length, intersections.length);
      for (const combo of allCombinations) {
        const expected = intersections.find(row => key(row.requirement_ids) === key(combo.requirementIds));
        assert(expected, `${route}/${track.id}: missing backend combination`);
        assert.equal(combo.points, expected.points);
        assert.deepEqual(ids(combo.pool), [...expected.unit_ids].sort());
      }
    }
  }
  if (route === 'farsight') {
    assert(page.includes('Philosophies of War · Third and final event'));
    assert(page.includes('data-start="2027-01-17T00:00:00Z" data-end="2027-01-24T00:00:00Z"'));
    assert(!page.includes('when the event returns'));
    assert(page.includes('/images/web/farsight-lre-1600.webp 1600w'));
    const artFilters = [...page.matchAll(/data-artwork-track="(\w+)" data-use-combo="([^"]+)"/g)];
    const artwork = artFilters.map(([, track, selection]) => [
      track, selectedPoints(data.tracks.find(t => t.id === track), selection.split(' ')),
    ]);
    assert.deepEqual(artwork, [
      ['alpha', 135], ['alpha', 170], ['alpha', 90], ['alpha', 45],
      ['beta', 180], ['beta', 75], ['beta', 65], ['beta', 55],
      ['gamma', 195], ['gamma', 90], ['gamma', 90],
    ], 'Keep all 11 filter buttons aligned with the Farsight infographic');
    // Keep the worked examples in sync with the live roster and scoring rules.
    const examples = [
      ['alpha', [0, 4], 170, ['Gulgortz', 'Khârn', 'Azkor', 'Lucius', 'The Patermine']],
      ['alpha', [0, 2, 4], 215, ['Lhykhis', 'Lucius', 'Shiron', 'The Patermine']],
      ['beta', [2, 3], 180, ['Abaddon', 'Kariyan', 'Trajann']],
      ['beta', [1, 2], 140, ['Abaddon', 'Lucien', 'Trajann', 'Tyrith', 'Yarrick']],
      ['gamma', [0, 2, 4], 195, ['Actus', 'Farsight', 'Lhykhis', "Re'vas", 'Shadowsun', 'Thutmose']],
    ];
    for (const [track, indices, points, names] of examples) {
      const filters = indices.map(i => `${track}_${i}`);
      const pool = eligibleCharacters(data.characters, track, filters).map(unit => unit.name);
      assert(names.every(name => pool.includes(name)), `Ineligible ${points}-point example`);
      if (points === 180 || points === 215) assert.equal(pool.length, names.length);
      assert.equal(selectedPoints(data.tracks.find(t => t.id === track), filters), points);
      assert(page.includes(`${points} points`), `Missing ${points}-point example`);
    }
    const gamma = data.tracks.find(track => track.id === 'gamma');
    assert.deepEqual(gamma.excludedGroups, ['Chaos', 'Orks']);
    const pool = eligibleCharacters(data.characters, 'gamma');
    assert(!pool.some(unit => ['Orks', 'Black Legion', 'Death Guard', 'Thousand Sons', 'World Eaters', "Emperor's Children"].includes(unit.faction)));
  }
  console.log(`${route}: layout, portraits, restrictions, filters and combinations passed${source ? ' against backend' : ''}.`);
}

if (backend) {
  const changed = structuredClone(backend.events[0].source);
  changed.tracks[0].requirements[0].scores_by_battle['2'] += 1;
  assert.throws(() => normalizeEvent(changed, catalog), /variable battle scores/, 'Do not silently flatten changed battle scores');
}
console.log(`All four LRE pages passed; ${filterStates} filter states checked.`);
