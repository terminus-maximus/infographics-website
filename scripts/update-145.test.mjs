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

test('Battle Pass mission dates follow the daily IDs without assigning an HRE closing date', () => {
  const { battlePass, reszan } = calendar.events;
  const missionDays = [...new Set(event.daily.map(m => Number(m.id.match(/_day_(\d+)_/)[1])))];
  const dateForDay = day => new Date(Date.parse(battlePass.start) + (day - 1) * 86_400_000).toISOString().slice(0, 10);
  assert.equal(battlePass.start, '2026-12-20');
  assert.equal(dateForDay(missionDays[0]), reszan.start);
  assert.equal(dateForDay(missionDays.at(-1)), '2027-01-09');
});

test('the official 1.45 calendar distinguishes starts, durations and inclusive last days', () => {
  const events = calendar.events;
  for (const [id, date] of Object.entries({
    campaign: '2026-12-24', reszan: '2026-12-27', grimaldus: '2026-12-29',
    darasQuest: '2026-12-30', guildWar: '2027-01-02', incursion: '2027-01-11',
    farsight: '2027-01-17', anuphetQuest: '2027-01-20', crusadeTerminus: '2027-02-27',
  })) assert.deepEqual(events[id], { start: date }, id);
  assert.deepEqual(events.taFactionWar, { start: '2026-12-22', hours: 80 });
  assert.deepEqual(events.taPowerUps, { start: '2027-01-05', hours: 80 });
  for (const [id, [start, lastDay]] of Object.entries({
    cezare: ['2026-12-19', '2026-12-25'],
    grotmas: ['2026-12-25', '2027-01-07'],
    grotmasWeek1: ['2026-12-25', '2026-12-31'],
    grotmasWeek2: ['2027-01-01', '2027-01-07'],
    gobbo: ['2026-12-28', '2026-12-30'],
    squig: ['2027-01-04', '2027-01-06'],
    emperor: ['2027-01-11', '2027-01-14'],
    darkGods: ['2027-01-11', '2027-01-14'],
    training: ['2027-01-18', '2027-01-21'],
  })) assert.deepEqual(events[id], { start, lastDay }, id);
});

test('seven Blessed Requisition pools cover December 18 through January 22 without overlap', () => {
  const pools = ['reqTerminus', 'reqArena', 'reqInfiltrate', 'reqTemplars', 'reqHereticWar', 'reqSororitas', 'reqFarsight'];
  let nextDay = '2026-12-18';
  for (const [index, id] of pools.entries()) {
    const { start, lastDay } = calendar.events[id];
    assert.equal(start, nextDay, id);
    assert.equal(Date.parse(lastDay) - Date.parse(start), (index === 6 ? 5 : 4) * 86_400_000, id);
    nextDay = new Date(Date.parse(lastDay) + 86_400_000).toISOString().slice(0, 10);
  }
  assert.equal(nextDay, '2027-01-23');
});
