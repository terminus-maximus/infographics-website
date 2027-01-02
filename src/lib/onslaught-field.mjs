import { sum, avg, mid, mix } from './onslaught-run.mjs';
import { loadout } from './onslaught-faith.mjs';
import { summonBody, hitSummon } from './onslaught-summon-body.mjs';
import { summonKit } from './onslaught-summon-kits.mjs';

// Compare with the same A3 waves. On each of three runs, one enemy of the tested type answers the squad after each wave.
export function deployment(context, h, ref, injured) {
  const { data: d, model: m, rounds, targets, mit, relic } = context;
  const G = targets[0].health;
  const [a, p] = h.abilities,
    ab = a.values,
    r = relic(h);
  const key = p.id;
  if (['BarbedOvipositor', 'MV71SniperDroneSquad', 'SpiritualLeader'].includes(key))
    return recurring(context, h, ref, injured);
  // Scenario space is independent of the cap on number summoned by each ability.
  const area = key === 'CursedPlagueBell';
  const delay = key === 'ShockAssault';
  const round = area ? 5 : delay ? 4 : ref.round;
  const spaces = area ? 18 : 5;
  const options = { ...ref, round, spaces };
  const kit = summonKit(h, d, m, options, injured, summonBody);
  const body = kit.deployment(targets[1]);
  const size = body.group.length;
  const schedule = rounds.map((round, i) => ({
    new: kit.newFighters(round, size, i),
    back: kit.returns(round, i),
  }));
  const cap =
    key === 'DestroyerHive' && r?.ability === 'Lakrimae'
      ? Number(r.constants.nrOfUnits)
      : key === 'ControlEdict'
        ? 5
        : Infinity;
  if (key === 'DestroyerHive' && r?.ability === 'Lakrimae') {
    // One random adjacent victim for the Hive. The hero can attack a distinct survivor.
    const hp = G * (injured ? 0.25 : 1);
    const hive = mid(p.values),
      strike = m.test(h, targets[0], { mode: 'ranged' }).normal.total;
    const normal =
      hive >= hp ? 1 + Number(strike >= hp) + Number(strike / 2 >= hp) : Number(hive + strike >= hp);
    const secondary = (ab.minDmg_2 + ab.maxDmg_2) / 2;
    const primary = mid(ab);
    const wind =
      hive >= hp
        ? 1 + Number(primary >= hp) + Number(secondary >= hp)
        : Number(hive + primary >= hp) + 2 * Number(secondary >= hp);
    for (const [j, w] of schedule.entries()) w.new = Math.min(cap, 3, rounds[j] === round ? wind : normal);
  }
  const optionsOut = targets.map((t) => {
    const live = [],
      events = [];
    let converted = false;
    for (const [j, w] of schedule.entries()) {
      if (key === 'SwornProtector' && j === 1) live.length = 0; // Keep the reviewed death of Kell before the deployment.
      const survivors = live.length;
      const fresh = Math.max(0, Math.min(w.new, cap - live.length));
      const returned = Math.min(w.back, Math.max(0, 2 - live.length));
      const arrivals = fresh + returned;
      for (let k = 0; k < arrivals; k++) {
        let fighter = body.group[k % Math.max(1, size)];
        if (key === 'SwornProtector' && j === 1) fighter = body.group[k + 1];
        if (key === 'MyWillBeDoneOverlord' && rounds[j] !== round) fighter = body.group[0];
        if (!fighter) throw Error('Missing summon ' + h.name);
        live.push({ ...fighter, hp: k >= fresh ? r.values.hp : fighter.hp });
      }
      const available = live.length;
      // A Poxwalker that wins a separate adjacent melee duel can convert one non-mechanical Gaunt. One opportunity in the run.
      let converts = 0;
      if (
        live[0]?.abilities.CursedOfTheWalkingPox &&
        !converted &&
        live.length < cap &&
        (survivors > 0 || live[0].arrives)
      ) {
        const x = live[0],
          w = x.weapons[0];
        const hp = G * (injured ? 0.25 : 1);
        if (w.hits * mit(x.damage, targets[0].armor * (1 + x.armourPct / 100), w.DamageProfile) >= hp) {
          live.push({ ...x, hp: x.health });
          converts++;
          converted = true;
        }
      }
      let split = 0;
      if (live.length) {
        const lead = live[0];
        const { remaining, overkill } =
          key === 'GeminaeSuperia'
            ? { remaining: Math.max(0, lead.hp - m.test(h, t).defence.total), overkill: false }
            : hitSummon(lead, t, m, d.combat.trait);
        lead.hp = remaining;
        if (remaining <= 0) {
          live.shift();
          if (lead.abilities.Split && !overkill) {
            // Split checks vacant neighbours of the Pink Horror, not the occupied ring around Abraxas.
            split = 2;
            for (let i = 0; i < split; i++) live.push(summonBody(d, lead.abilities.Split));
          }
        }
        // Temporary Intercessors depart. Other survivors carry into the next test wave.
        if (lead.expires) live.length = 0;
      }
      events.push({
        round: rounds[j],
        fresh,
        available,
        back: returned,
        split,
        converts,
        remaining: live.length,
      });
    }
    return {
      target: t.name,
      turns: sum(events.map((w) => w.available)),
      covered: events.filter((w) => w.available > 0).length,
      bodies: sum(events.map((w) => w.fresh + w.converts + w.split)),
      events,
    };
  });
  const placed = sum(schedule.map((w) => w.new));
  const deployed = schedule.filter((w) => w.new + w.back).length;
  const turns = avg(optionsOut.map((o) => Math.min(o.turns, ref.fullTotal)));
  const fighters = placed + avg(optionsOut.map((o) => sum(o.events.map((e) => e.converts + e.split))));
  return { fighters, turns, round, spaces, placed, deployed, schedule, results: optionsOut };
}
// For repeated triggers, enumerate probabilities before capping presence.
// An extra Hybrid can appear between two waves but a decoy alone earns nothing.
function recurring(context, h, ref, wounded) {
  const { data: d, model: m, rounds, targets, relic, mit, mark, trial } = context;
  const [a, p] = h.abilities,
    r = relic(h);
  const ripper = p.id === 'BarbedOvipositor',
    drone = p.id === 'MV71SniperDroneSquad',
    hybrid = p.id === 'SpiritualLeader';
  const body = summonBody(d, ripper ? a : p);
  const cap = drone ? +p.constants.maxSummons : Infinity;
  const base = targets[0],
    need = base.health * (wounded ? 0.25 : 1);
  const gear = ripper && r?.ability === 'MawClawsOfThyrax' ? loadout(context, h) : null;
  const strike = m.test(h, base).normal.total;
  const crit = gear ? mit(h.damage + gear.extra, base.armor, h.weapons[0].type) : 0;
  const pass = strike >= need ? 1 : crit >= need && gear ? gear.chance : 0;
  const pressure = drone ? 0.5 : 0;
  let result = [];
  for (const enemy of targets) {
    const paths = [];
    function step(i, state, chance) {
      if (!chance) return;
      if (i === rounds.length) {
        paths.push({ ...state, chance });
        return;
      }
      const round = rounds[i],
        gap = round - (rounds[i - 1] ?? 0) - 1;
      const active = round === ref.round && ripper;
      const add = !hybrid || round >= 2 ? 1 : 0;
      const slots = 0.5;
      const variants = ripper
        ? active
          ? [[2, 1]]
          : [
              [1, pass],
              [0, 1 - pass],
            ]
        : hybrid && gap
          ? [
              [add + 1, slots],
              [add, 1 - slots],
            ]
          : [[add, 1]];
      for (const [fresh, pr] of variants) {
        if (!pr) continue;
        const live = state.live.slice();
        const priorHybrid = hybrid && i > 0 && (live.length > 0 || fresh > 1);
        const neighbour = state.neighbour + Number(priorHybrid);
        for (let k = 0; k < fresh; k++) {
          if (live.length >= cap) live.splice(live.indexOf(Math.min(...live)), 1);
          live.push(body.hp);
        }
        if (live.length > cap) throw Error('Summon cap exceeded');
        const respond =
          live.length && i + 1 < rounds.length
            ? [
                [true, 1 - pressure],
                [false, pressure],
              ]
            : [[false, 1]];
        for (const [reached, w] of respond) {
          if (!w) continue;
          const survivor = live.slice();
          if (reached) {
            const { remaining } = hitSummon({ ...body, hp: live[0] }, enemy, m, d.combat.trait);
            if (remaining <= 0) survivor.shift();
            else survivor[0] = remaining;
          }
          step(
            i + 1,
            {
              live: survivor,
              neighbour,
              turns: state.turns + live.length,
              deploy: state.deploy + Number(fresh > 0),
              produced: state.produced + fresh,
            },
            chance * pr * w,
          );
        }
      }
    }
    step(0, { live: [], neighbour: 0, turns: 0, deploy: 0, produced: 0 }, 1);
    const expectation = (fn) => sum(paths.map((z) => fn(z) * z.chance));
    if (Math.abs(expectation(() => 1) - 1) > 1e-9) throw Error('Check deployment probabilities');
    result.push({
      enemy: enemy.name,
      neighbour: expectation((z) => z.neighbour),
      produced: expectation((z) => z.produced),
      turns: expectation((z) => Math.min(ref.fullTotal, z.turns)),
      raw: expectation((z) => z.turns),
      deployed: expectation((z) => z.deploy),
      cases: paths.length,
    });
  }
  const mean = (k) => avg(result.map((z) => z[k]));
  let attack;
  if (r?.ability === 'TheUnwillingOrb') {
    // Five turns with a seed Decoy. One nearby Hybrid can also contribute.
    const base = m.baseline(h).attack / 10;
    const one = mark(trial(h, { counter: 1 }).best),
      two = mark(trial(h, { counter: 2 }).best);
    attack =
      mix(base, one, (rounds.length - 1) / rounds.length) + (mean('neighbour') * (two - one)) / rounds.length;
  }
  return {
    attack,
    neighbour: mean('neighbour'),
    fighters: mean('produced'),
    deployed: mean('deployed'),
    turns: mean('turns'),
    pass: ripper ? pass : null,
    results: result,
  };
}
