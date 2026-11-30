import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createReplayHeroOrder, replayHeroSlots } from '../src/lib/replayHeroOrder.ts';
import { createReplayLibraryData } from '../src/lib/replayLibrary.ts';

const read = name => JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));
const youtube = read('replay-library/PgC5E7jYNBPh8SoE9CGtXMH.json');
const raidman = read('replay-library/raidman-replays.json');
const reference = (heroes, team_archetype = 'Laviscus', extra = {}) => ({
  review_status: 'VALID_REPLAY', team_archetype,
  ...Object.fromEntries(heroes.map((hero, index) => [`hero_${index + 1}`, hero])), ...extra,
});
const canonical = heroes => [...heroes].sort().join('|');

test('YouTube majority sets exact orders; source order, boss, MoW and Raidman votes cannot change them', () => {
  const expected = ['Lav', 'Kari', 'Traj', 'Aesoth', 'Kharn'];
  const disagreement = ['Lav', 'Kari', 'Traj', 'Kharn', 'Aesoth'];
  const rows = [reference(expected), reference(expected), reference(disagreement),
    ...Array.from({ length: 20 }, () => reference(disagreement, 'Laviscus', { source: 'raidman' })),
    ...Array.from({ length: 20 }, () => reference(disagreement, 'Laviscus', { review_status: 'NEEDS_REVIEW' })),
    reference(['Lav', 'Kari', 'Traj', 'Kharn', 'Kharn']),
  ];
  const order = createReplayHeroOrder(rows);
  assert.deepEqual(order([...expected].reverse(), 'Laviscus'), { heroes: expected, basis: 'exact-youtube', exampleCount: 2 });
  assert.deepEqual(order(disagreement, 'Unclassified').heroes, expected);
  assert.deepEqual(createReplayHeroOrder([...rows].reverse())(disagreement).heroes, expected);
  const result = order(disagreement);
  result.heroes.reverse();
  assert.deepEqual(order(disagreement).heroes, expected, 'callers cannot corrupt the cache');
});

test('new combinations borrow the closest YouTube team order and place unseen heroes after the known core', () => {
  const rows = [reference(['Lav', 'Kari', 'Traj', 'Aesoth', 'Kharn']),
    reference(['Kari', 'Traj', 'Kharn', 'Rag', 'Dante'], 'Custodes')];
  const order = createReplayHeroOrder(rows);
  const unknownTeam = ['New hero', 'Traj', 'Aesoth', 'Kari', 'Lav'];
  assert.deepEqual(order(unknownTeam, 'Unclassified'), {
    heroes: ['Lav', 'Kari', 'Traj', 'Aesoth', 'New hero'], basis: 'related-youtube', exampleCount: 1,
  });
  assert.deepEqual(order(['New hero', 'Rag', 'Kharn', 'Traj', 'Kari'], 'Custodes').heroes,
    ['Kari', 'Traj', 'Kharn', 'Rag', 'New hero']);
  assert.deepEqual(order(['Z', 'Traj', 'Y', 'Lav', 'X'], 'Unclassified'), {
    heroes: ['Lav', 'Traj', 'X', 'Y', 'Z'], basis: 'alphabetical', exampleCount: 0,
  });
  assert.deepEqual(order([], 'Unclassified').heroes, []);
  assert.deepEqual(order(['Z', 'Z', 'X'], 'Unclassified').heroes, ['X', 'Z', 'Z']);
});

test('conflicting related precedences and tied exact orders resolve deterministically', () => {
  const rows = [reference(['A', 'B', 'C', 'D', 'E']), reference(['B', 'C', 'A', 'D', 'E']), reference(['C', 'A', 'B', 'D', 'E'])];
  const a = createReplayHeroOrder(rows);
  const b = createReplayHeroOrder([...rows].reverse());
  assert.deepEqual(a(['E', 'D', 'C', 'B', 'A']).heroes, ['A', 'B', 'C', 'D', 'E']);
  const lineup = ['New', 'D', 'C', 'B', 'A'];
  const expected = a(lineup, 'Laviscus');
  assert.equal(expected.basis, 'related-youtube');
  assert.deepEqual(b([...lineup].reverse(), 'Laviscus'), expected);
  assert.equal(canonical(expected.heroes), canonical(lineup));
});

test('all current exact lineups follow the modal YouTube order without changing either source', t => {
  const sourceBefore = JSON.stringify([youtube, raidman]);
  const order = createReplayHeroOrder([...youtube, ...raidman]);
  const modal = new Map();
  for (const row of youtube) {
    const heroes = replayHeroSlots(row);
    if (row.review_status !== 'VALID_REPLAY' || heroes.length !== 5 || new Set(heroes).size !== 5) continue;
    const key = canonical(heroes), sequence = JSON.stringify(heroes);
    const votes = modal.get(key) || new Map();
    votes.set(sequence, (votes.get(sequence) || 0) + 1);
    modal.set(key, votes);
  }
  const counts = {};
  for (const row of [...youtube, ...raidman]) {
    const heroes = replayHeroSlots(row), result = order(heroes, row.team_archetype);
    assert.equal(canonical(result.heroes), canonical(heroes));
    assert.deepEqual(order([...heroes].reverse(), row.team_archetype), result);
    assert.deepEqual(order(result.heroes, row.team_archetype), result);
    if (modal.has(canonical(heroes))) {
      const preferred = [...modal.get(canonical(heroes))].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))[0];
      assert.deepEqual(result.heroes, JSON.parse(preferred[0]));
    }
    if (row.source === 'raidman') counts[result.basis] = (counts[result.basis] || 0) + 1;
  }
  assert.equal(JSON.stringify([youtube, raidman]), sourceBefore);
  assert.deepEqual(order(['Kharn', 'Traj', 'Lav', 'Aesoth', 'Kari'], 'Laviscus').heroes, ['Lav', 'Kari', 'Traj', 'Aesoth', 'Kharn']);
  t.diagnostic(`Raidman ordering coverage: ${JSON.stringify(counts)}`);
});

test('the public library and every Boss Meta example share the same five-hero order', () => {
  const order = createReplayHeroOrder(youtube);
  const model = createReplayLibraryData([...youtube, ...raidman], read('replay-library/bosses.json'),
    read('replay-library/characters.json'), read('replay-library/maps_directory.json'), read('replay-library/team_templates.json'));
  const byId = new Map(model.replays.map(row => [row.id, row]));
  assert.equal(model.replays.length, youtube.length + raidman.length);
  for (const row of [...youtube, ...raidman]) {
    const replay = byId.get(row.source === 'raidman' ? row.replay_id : `youtube:${row.video_id}`);
    assert.deepEqual(replay.heroes, order(replayHeroSlots(row), row.team_archetype).heroes);
    assert.equal(replay.team, row.team_archetype);
    assert.equal(replay.mow, row.MoW || '');
    assert.equal(replay.boss, row.boss_final);
  }
  const summaries = new Map(read('BossMeta_TeamSummary.json').map(row => [`${row.boss_clean}|${row.meta_choice}`, row]));
  for (const ref of read('BossMeta_WebsiteReplayMap.json')) {
    const summary = summaries.get(`${ref.boss_clean}|${ref.meta_choice}`);
    const expected = order(replayHeroSlots(summary), summary.team_archetype).heroes;
    assert.deepEqual(byId.get(ref.replay_id).heroes, expected, ref.replay_id);
  }
});
