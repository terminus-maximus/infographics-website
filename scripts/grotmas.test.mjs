import test from 'node:test';
import assert from 'node:assert/strict';
import shop from '../src/data/news/grotmas-shop.json' with { type: 'json' };
import calendar from '../src/data/news/update145-schedule.json' with { type: 'json' };
import { milestoneCurrency, krateProgress, planGrotmas, shipmentExample } from '../src/lib/grotmas.ts';
import { heroes } from '../src/lib/heroes.mjs';

const { events } = calendar;
const { weeks, krates, milestones } = shop;

test('both seven-day rotations agree with the published calendar and cover six units twice each', () => {
  assert.equal(weeks.length, 2);
  const all = new Set();
  for (const [index, week] of weeks.entries()) {
    const window = events['grotmasWeek' + (index + 1)];
    assert.equal(week.days.length, 7);
    assert.equal(week.days[6].date, window.lastDay);
    const counts = new Map();
    week.days.forEach((day, offset) => {
      const date = new Date(day.date);
      assert.equal(date.valueOf(), Date.parse(window.start) + offset * 86400000);
      assert.equal(day.shards.length, date.getUTCDay() === 1 ? 0 : 2);
      assert.equal(new Set(day.shards).size, day.shards.length);
      for (const unit of day.shards) {
        counts.set(unit, (counts.get(unit) ?? 0) + 1);
        all.add(unit);
      }
    });
    assert.deepEqual([...counts.values()], [2, 2, 2, 2, 2, 2]);
  }
  assert.equal(all.size, 12);
  assert.ok(all.has('tauBroadside') && !all.has('tauFarsight'));
  assert.deepEqual(weeks.flatMap(w => w.calendarClaims), ['2026-12-25','2026-12-28','2027-01-01','2027-01-05']);
});

test('relic owners, fallback items and materials follow the two different rotations', () => {
  const owners = new Map(heroes.flatMap(h => h.relics.map(r => [r.id, h.unit_id])));
  assert.deepEqual(weeks[0].days.map(d => owners.get(d.relic)), [
    'tauCrisis','tauFarsight','tauAunShi','tauCrisis','tauFarsight','tauAunShi','tauCrisis',
  ]);
  assert.deepEqual(weeks[1].days.map(d => owners.get(d.relic)), [
    'eldarMauganRa','eldarAutarch','eldarMauganRa','eldarAutarch','eldarMauganRa','eldarAutarch','eldarMauganRa',
  ]);
  for (const { days } of weeks) {
    assert.deepEqual(days.map(day => day.high[4]), ['upgHpM004','upgHpM003','upgHpM001','upgHpM004','upgHpM003','upgHpM001','upgHpM004']);
    for (const day of days) {
      const fallback = shop.catalog[day.high[0]];
      const material = shop.catalog[day.high[4]];
      assert.deepEqual([fallback.rarity, fallback.cost, fallback.limit], ['Mythic', 65, 3]);
      assert.deepEqual([material.cost, material.limit], [15, 5]);
      for (const tier of ['high','medium','low']) {
        const ids = [...day[tier], ...shop.daily[tier], shop.coins[tier][day.date === days[6].date ? 1 : 0]];
        assert.equal(ids.length, 18);
        for (const id of ids) {
          const info = shop.catalog[id];
          assert.ok(info?.name && info.cost > 0 && info.quantity > 0 && info.limit > 0, id);
        }
      }
    }
  }
});

test('six Battle Pass sets in each week unlock all 450 milestone Stikkbombs for free', () => {
  for (const week of weeks) {
    // Count scheduled dailies. Week 2 awards 50 for spending 90 Energy on both Jan 2 and Jan 4.
    assert.deepEqual(week.battlePassCounts, [6, 6, 6]);
    assert.equal(week.battlePassCounts.reduce((points, count, i) => points + [50,65,85][i] * count, 0), week.battlePassPoints);
    const free = 20 * 90 + 6 * 100 + week.battlePassPoints;
    assert.equal(free, 3600);
    assert.equal(free + 900, 4500);
    assert.equal(milestoneCurrency(milestones, free), 450);
  }
  assert.deepEqual(milestones.at(-1), { points: 3580, stikkbombs: 75 });
  assert.deepEqual([3170,3579,3580,3600,4500].map(n => milestoneCurrency(milestones, n)), [375,375,450,450,450]);
});

test('spending, not earnings, determines Krates on both sides of every boundary', () => {
  assert.equal(krates.length, 20);
  for (const [i, krate] of krates.entries()) {
    assert.equal(krateProgress(krates, krate.spend - 1).number, i);
    assert.equal(krateProgress(krates, krate.spend - 1).toNext, 1);
    assert.equal(krateProgress(krates, krate.spend).number, i + 1);
  }
  const example = planGrotmas(krates, 750, 690, 800);
  assert.deepEqual([example.tau.number, example.saved, example.available, example.aeldari.number, example.aeldari.toNext], [12,60,860,13,15]);
  assert.equal(planGrotmas(krates, 750, 675, 800).aeldari.number, 14);
  assert.equal(planGrotmas(krates, 750, 750, 800).aeldari.number, 13);
  assert.equal(planGrotmas(krates, 750, 0, 800).tau.number, 0);
  assert.equal(planGrotmas(krates, 750, 0, 800).available, 1550);
  for (const bad of [[100,101,50],[9,-1,10],[100,0,NaN],[1,0,0.5]]) assert.equal(planGrotmas(krates, ...bad), null);
});

test('either weekly shipment reaches Krate 20 with nine in-game offer bonuses and no bonus on the gift or initial 200', () => {
  for (const week of weeks) {
    const { rows, base, payouts, bonus, total } = shipmentExample(milestones, week.days.length, week.calendarClaims.length);
    assert.deepEqual(rows.map(row => [row.amount, row.payouts]), [
      [450, 16], [240, 15], [500, 10], [35, 7], [20, 2], [5, 0], [200, 0],
    ]);
    assert.deepEqual([base, payouts, bonus, total], [1450, 50, 400, 1850]);
    assert.equal(total - 5, krates[19].spend);
    assert.deepEqual([total + 8, total + 16], [1858, 1866]);
  }
});

test('only an opened Krate 20 adds the 100 Stikkbombs, and only once', () => {
  const { total } = shipmentExample(milestones, weeks[0].days.length, weeks[0].calendarClaims.length);
  const short = planGrotmas(krates, total - 8, total - 8, 0);
  assert.deepEqual([short.tau.number, short.tau.toNext, short.bonus, short.available], [19,3,0,0]);
  const complete = planGrotmas(krates, total, 1845, 1740);
  assert.deepEqual([complete.tau.number, complete.saved, complete.bonus, complete.available, complete.aeldari.number], [20,5,100,1845,20]);
  assert.deepEqual(complete.aeldari.shards, [150,178]);
  assert.deepEqual(complete.aeldari.coins, [285400,313940]);
});
