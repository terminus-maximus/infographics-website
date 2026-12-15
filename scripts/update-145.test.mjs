import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/lib/heroes.mjs';
import { abilityDescription } from '../src/lib/hero-reference.mjs';
import update from '../src/data/news/update145-heroes.json' with { type: 'json' };
import items from '../src/data/news/update145-relics.json' with { type: 'json' };
import calendar from '../src/data/news/update145-schedule.json' with { type: 'json' };
import event from '../src/data/hre/reszan.json' with { type: 'json' };

test('Game Version 1.45 uses the same public version on each new reference', () => {
  for (const section of [update, items, event]) assert.equal(section.app_version, '1.45');
  for (const slug of ['grimaldus', 'reszan']) {
    const hero = heroes.find(h => h.slug === slug);
    assert.equal(hero.game_version, '1.45');
    assert.ok(hero.round_portrait.src && hero.portrait.src);
    assert.equal(hero.abilities.length, 2);
    assert.equal(hero.abilities.every(ability => Boolean(ability.icon.src)), true);
  }
});

test('preliminary combat estimates do not supply an Overall score or a rank', () => {
  const estimates = { grimaldus: [9, 5, 5], reszan: [5, 8.5, 5] };
  for (const [slug, values] of Object.entries(estimates)) {
    const hero = heroes.find(h => h.slug === slug);
    const ratings = ['raid', 'war', 'horde'].map(mode => hero.assessments[mode]);
    assert.deepEqual(ratings.map(r => r.kit_estimate), values);
    assert.ok(ratings.every(r => r.short_justification && r.recommended_score === null));
    assert.equal(hero.assessments.popularity.recommended_score, null);
    assert.equal(hero.overall.rank, null);
    assert.equal(hero.overall.final_score, null);
  }
});

test('the update and all three hero guides agree on every ability level and rarity', () => {
  const ids = ['astarTerminator', 'astarLibrarian', 'templGrimaldus'];
  assert.deepEqual(update.heroes.map(h => h.unit_id).sort(), ids.sort());
  let checked = 0;
  for (const arrival of update.heroes) {
    const hero = heroes.find(h => h.unit_id === arrival.unit_id);
    for (const ability of arrival.abilities) {
      const profile = hero.abilities.find(a => a.id === ability.id);
      for (const { name } of arrival.rarities) {
        for (let level = 1; level <= 60; ++level) {
          const text = abilityDescription(ability, name, level);
          assert.doesNotMatch(text, /\{\[|undefined/);
          assert.equal(text, abilityDescription(profile, name, level));
          ++checked;
        }
      }
    }
  }
  assert.equal(checked, 1200);
});

const oaths = missions => missions.flatMap(m => m.rewards)
  .reduce((sum, r) => r.id === 'hreCurrency' ? sum + r.quantity : sum, 0);

test('Know No Fear keeps free Oaths separate from both premium tracks', () => {
  const free = event.chains.flatMap(c => c.missions);
  assert.deepEqual(event.chains.map(c => c.missions.length), [10, 5, 3]);
  assert.deepEqual(event.chains.map(c => oaths(c.missions)), [925, 445, 315]);
  assert.equal(event.daily.length, 42);
  for (let i = 0; i < 14; i++) {
    const day = event.daily.slice(i * 3, i * 3 + 3);
    assert.deepEqual(day.map(m => Number(m.id.match(/_day_(\d+)_/)[1])), Array(3).fill(i + 8));
    assert.deepEqual(day.map(m => oaths([m])), [6, 12, 18]);
  }
  assert.equal(oaths([...free, ...event.daily]), 2189);
  assert.deepEqual(event.premium.weeks.map(week => [week.length, oaths(week)]), [[5, 300], [5, 300]]);
  assert.deepEqual(event.weekly.map(m => oaths([m])), [100, 100]);
  const ids = [...free, ...event.premium.weeks.flat(), ...event.daily, ...event.weekly].map(m => m.id);
  assert.equal(ids.length, 72);
  assert.equal(new Set(ids).size, ids.length);
});

test('the first Reszan daily lines up with Battle Pass day eight in UTC', () => {
  const { battlePass, reszan, reszanWeek1, reszanWeek2 } = calendar.events;
  assert.equal(Date.parse(reszan.start) - Date.parse(battlePass.start), 7 * 86_400_000);
  assert.equal(reszan.start, reszanWeek1.start);
  assert.equal(reszanWeek1.endExclusive, reszanWeek2.start);
  assert.equal(reszanWeek2.endExclusive, reszan.endExclusive);
  for (const [id, entry] of Object.entries(calendar.events)) {
    assert.ok(['scheduled', 'published', 'expected'].includes(entry.status));
    assert.ok(entry.label);
    // These summaries span multiple pools or tournaments, each with its own date.
    if (id === 'blessed' || id === 'ta') assert.equal(entry.start, null);
    else assert.ok(Number.isFinite(Date.parse(entry.start)), id);
  }
});
