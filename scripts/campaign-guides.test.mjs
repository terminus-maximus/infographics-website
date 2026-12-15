// node --experimental-strip-types --test scripts/campaign-guides.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  campaignAudit,
  campaignsBySlug,
  characterReferences,
  characterRankEnergyReferences,
  getCharacterScheduledEnergy,
  getTeamScheduledEnergy,
  replayCue,
  rankReferences,
  validateCampaignGuide,
} from '../src/lib/campaigns.ts';

const read = (path) =>
  JSON.parse(readFileSync(new URL('../src/data/' + path + '.json', import.meta.url), 'utf8'));
const data = (name) => read('campaigns/' + name);
const { campaigns, build, supplement } = data('battles');
const { unavailable, pending } = data('review');
const heroes = [...read('heroes/reference').heroes, read('updates/obael-reference')];
const names = (ids) => ids.map((id) => characterReferences[id].shortName);
const recs = data('required-recs'),
  equipment = data('equip_recs');
const bossOrder = {
  indomitus: 'Makho Imo Aleph Thut Anu',
  'indomitus-mirror': 'Vindi Bella Certus Tiggy Calgar',
  'fall-of-cadia': 'Kut Sibyll Thad Cele Creed',
  'fall-of-cadia-mirror': 'Angrax Archi Volk Haarken Abaddon',
  octarius: 'Burchard Godswyl Thoread Jaeger Helb',
  'octarius-mirror': 'Snappa Gibba Snot Tank Boss',
  'saim-hann': 'Toth Abrax Yaz Thaum Ahri',
  'saim-hann-mirror': 'Calandis Aethana Eldy Jain Maugan',
};
const find = (slug, mode, stage) =>
  campaignsBySlug[slug].modes.find((m) => m.id === mode).stages.find((x) => x.number === stage)?.evidence ??
  [];

test('all 920 battles have the right roster and all 80 bosses drop their own shards', () => {
  assert.deepEqual(Object.keys(campaigns).sort(), Object.keys(bossOrder).sort());
  assert.equal(build, read('heroes/reference').snapshot.app_version);
  assert.equal(supplement.config_full_hash, heroes.at(-1).config_full_hash);
  let count = 0;
  for (const [slug, c] of Object.entries(campaigns)) {
    const legal = heroes.filter((h) => c.factions.includes(h.faction_id)).map((h) => h.unit_id);
    assert.equal(new Set(c.trio).size, 3);
    assert.deepEqual(new Set([...c.trio, ...c.optional]), new Set(legal), slug);
    assert.equal(c.optional.length, legal.length - 3);
    for (const [mode, length, interval] of [
      ['normal', 75, 15],
      ['elite', 40, 8],
    ]) {
      assert.equal(c[mode].length, length);
      assert.equal(names(c[mode].filter((b) => b.boss).map((b) => b.boss)).join(' '), bossOrder[slug]);
      c[mode].forEach((b, i) => {
        count++;
        const needs = b.required ?? c.trio;
        assert.ok(needs.length <= b.slots && b.slots > 0 && b.slots <= 5);
        assert.equal(Boolean(b.boss), (i + 1) % interval === 0);
        assert.ok(Object.values(b.enemies).every((n) => Number.isInteger(n) && n > 0));
        if (b.boss) assert.equal(b.boss, b.shards);
        assert.ok(needs.every((id) => legal.includes(id)));
        if (b.required) assert.ok(slug === 'indomitus' && mode === 'normal' && (i < 4 || i === 8));
      });
    }
  }
  assert.equal(count, 920);
  assert.deepEqual(
    campaigns['saim-hann-mirror'].elite.slice(-3).map((b) => b.slots),
    [3, 4, 5],
  );
  assert.deepEqual(
    [18, 21, 24, 27, 29].map((n) => campaigns.indomitus.normal[n - 1].shards),
    ['ultraTigurius', 'ultraEliminatorSgt', 'ultraInceptorSgt', 'ultraApothecary', 'adeptRetributor'],
  );
  assert.ok(campaigns.indomitus.normal[8].required.includes('adeptRetributor'));
  assert.ok(campaigns.octarius.optional.includes('orksWeirdboy'));
});

test('the required trio matches the manual rank, ability and two item recommendations', () => {
  assert.equal(recs.length, 24);
  for (const [slug, c] of Object.entries(campaigns)) {
    const rows = recs.filter((row) => row.URL === '/campaigns/' + slug);
    assert.deepEqual(
      rows.map((row) => row.terminus_name),
      names(c.trio),
    );
    for (const r of rows) {
      const gear = equipment.filter((g) => g.terminus_name === r.terminus_name);
      assert.equal(gear.length, 1);
      for (const mode of ['Normal', 'Elite']) {
        assert.ok(rankReferences[r['Rank_' + mode].replaceAll(' ', '')]);
        for (const ability of ['Active', 'Passive'])
          assert.match(String(r[ability + '_' + mode]), /^\d+\+?$/);
        for (const slot of [1, 2]) {
          const key = mode + '_' + slot + '_';
          assert.ok(gear[0][key + 'Rank'] > 0);
          assert.ok(gear[0][key + 'Icon'].endsWith('.webp'));
          if (r.terminus_name === 'Calandis') assert.match(gear[0][key + 'Icon'], /Pistol/);
        }
      }
    }
  }
});

test('aggregate unique keys, credit, timestamps and complete team costs match every eligible source record', () => {
  const keys = new Set(),
    all = new Set(),
    videos = new Set(),
    withheld = new Set();
  const model = data('character_rank_energy').characters;
  for (const [slug, c] of Object.entries(campaigns)) {
    const raw = data(slug);
    for (const mode of raw.modes)
      for (const stage of mode.stages) {
        const battle = c[mode.id][stage.number - 1];
        const required = battle.required ?? c.trio;
        const expected = [];
        for (const clear of stage.evidence) {
          const vid = clear.videoId,
            key = [slug, mode.id, stage.number, vid].join(':');
          assert.ok(!all.has(key));
          all.add(key);
          if (pending.includes(key)) withheld.add(key);
          const ids = clear.roster.map((m) => m.characterId);
          const energy = clear.roster.map((m) =>
            m.rankId === 'Stone1'
              ? { scheduledEnergy: 0, complete: true }
              : model[m.characterId]?.ranks[m.rankId],
          );
          if (
            unavailable.includes(vid) ||
            pending.includes(key) ||
            ids.length > battle.slots ||
            required.some((id) => !ids.includes(id)) ||
            ids.some((id) => ![...required, ...c.optional].includes(id)) ||
            energy.some((e) => !e?.complete)
          )
            continue;
          assert.ok(raw.videos[vid].creator.trim());
          assert.equal(new URL(raw.videos[vid].url).searchParams.get('v'), vid);
          assert.equal(
            clear.timestamp.split(':').reduce((sum, v) => sum * 60 + Number(v), 0),
            clear.timestampSeconds,
          );
          assert.ok(clear.roster.every((m) => required.includes(m.characterId) === (m.role === 'required')));
          assert.equal(new Set(ids).size, ids.length);
          assert.equal(
            getTeamScheduledEnergy(clear.roster),
            energy.reduce((sum, e) => sum + e.scheduledEnergy, 0),
          );
          expected.push(vid);
          keys.add(key);
          videos.add(vid);
        }
        assert.deepEqual(
          find(slug, mode.id, stage.number)
            .map((e) => e.videoId)
            .sort(),
          expected.sort(),
        );
      }
  }
  assert.deepEqual(withheld, new Set(pending));
  assert.ok(unavailable.every((vid) => !videos.has(vid)));
  assert.equal(campaignAudit.sourceObservationCount, all.size);
  assert.equal(campaignAudit.normalizedObservationCount, keys.size);
  assert.equal(campaignAudit.timestampedObservationCount, keys.size);
  assert.equal(campaignAudit.videoCount, videos.size);
});

test('protected corrections retain a whole real team and do not mix minimums across observations', () => {
  const normal = find('saim-hann-mirror', 'normal', 60).find((r) => r.videoId === 'Z_3kqqGU7gs');
  assert.equal(normal.timestampSeconds, 26);
  assert.deepEqual(Object.fromEntries(normal.roster.map((m) => [m.characterId, m.rankId])), {
    thousTzaangor: 'Stone1',
    thousTerminator: 'Stone2',
    blackHaarken: 'Silver1',
    thousInfernalMaster: 'Bronze2',
    deathRotbone: 'Bronze1',
  });
  assert.equal(getTeamScheduledEnergy(normal.roster), 3911);
  const oct = find('octarius', 'elite', 24).find((r) => r.videoId === 'U2ATMIr-biw');
  assert.ok(oct.roster.every((m) => m.rankId === 'Gold1'));
  for (const [n, t] of [
    [61, 26],
    [62, 276],
    [63, 483],
  ]) {
    const record = find('indomitus-mirror', 'normal', n).find((e) => e.videoId === 'GdJqnaJlihg');
    assert.equal(record.timestampSeconds, t);
    assert.equal(
      record.roster.some((m) => m.characterId === 'necroPlasmancer'),
      n === 61,
    );
  }
  assert.equal(getCharacterScheduledEnergy('thousTzaangor', 'Stone1'), 0);
  assert.throws(() => getCharacterScheduledEnergy('thousTzaangor', 'Adamantine1'), /incomplete/);
  assert.throws(() => getCharacterScheduledEnergy('thousTzaangor', 'Adamantine3'), /Missing/);
  assert.equal(
    Object.keys(characterRankEnergyReferences).length,
    campaignAudit.characterRankEnergyCharacterCount,
  );
});

test('the beginning of a video is not a verified battle timestamp', () => {
  for (const clear of [{ timestamp: '0:00', timestampSeconds: 0 }, {}, { timestamp: '00:00:00', timestampSeconds: 0 }]) {
    assert.equal(replayCue(clear), 'From video start · Exact battle start unknown');
  }
  assert.equal(replayCue({ timestamp: '12:54', timestampSeconds: 774 }), 'Watch from 12:54');
  for (const guide of Object.values(campaignsBySlug)) {
    for (const mode of guide.modes) {
      for (const stage of mode.stages) {
        for (const clear of stage.evidence) {
          assert.equal(replayCue(clear).includes('Exact battle start unknown'), !clear.timestampSeconds);
        }
      }
    }
  }
});

test('a bad source cannot duplicate evidence or create a false low total', () => {
  const example = data('saim-hann-mirror');
  const stage = example.modes.find((m) => m.id === 'elite').stages.find((s) => s.number === 38);
  const clear = stage.evidence[0];
  stage.evidence.push(clear);
  assert.throws(() => validateCampaignGuide(example), /Duplicate campaign observation/);
  stage.evidence.pop();
  clear.timestampSeconds++;
  assert.throws(() => validateCampaignGuide(example), /mismatched timestamp/);
  clear.timestampSeconds--;
  const count = () =>
    validateCampaignGuide(example)
      .modes.find((m) => m.id === 'elite')
      .stages.find((s) => s.number === 38).evidence.length;
  const before = count();
  clear.roster.push({ characterId: 'deathRotbone', rankId: 'Stone1', role: 'optional' });
  assert.equal(count(), before - 1);
  clear.roster.pop();
  clear.roster[0].role = 'optional';
  assert.equal(count(), before - 1);
  clear.roster[0].role = 'required';
  clear.roster[0].rankId = 'Adamantine1';
  assert.equal(count(), before - 1);
});
