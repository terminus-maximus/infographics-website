// One legal round-three deployment and a separate replacement policy for
// each kit. The two starts differ only in the HP of the setup Hormagaunt.

const copies = (unit, n) => Array.from({ length: n }, () => ({ ...unit }));
const midway = (v) => (v.minDmg + v.maxDmg) / 2;
const orders =
  (n, bonus = 0) =>
  (group) =>
    group.slice(0, n).map((b) => [b, bonus]);

export function summonKit(hero, data, model, ref, wounded, summonBody) {
  const [active, passive] = hero.abilities;
  const a = active.values,
    p = passive.values,
    ac = active.constants,
    pc = passive.constants;
  const relic = model.gear(hero);
  const { spaces, round, rounds } = ref;
  const gaunt = model.targets[0];
  const setup = wounded ? ref.injured : ref.gaunt;
  const trait = data.combat.trait;
  const fighter = (source, options) => summonBody(data, source, options);
  // A scheduled active consumes this wave's action. A passive or relic
  // can supply one fighter on the other waves if its trigger is available.
  const once = (r, size) => (r === round ? size : 0);
  const repeat = (r, size) => (r === round ? size : 1);
  const normal = (t, mode = 'best') => model.test(hero, t, { mode }).normal.total;
  const abilityDamage = (t) =>
    Number(ac.nrOfHits) *
    model.afterArmour(midway(a), t.armor, data.combat.profiles[ac.damageProfile].PiercingRatio);
  const plan = (note, deployment, newFighters = once, returns = () => 0) => ({
    note,
    deployment,
    newFighters,
    returns,
  });
  const group = (unit, n) => copies(unit, Math.min(spaces, n));
  const book = relic?.ability === 'BookOfFate' ? relic.values.extraDmg : 0;
  const bookOrder = (t) => (book ? { orders: orders(1, book), orderCost: normal(t, 'ranged') } : {});
  switch (passive.id) {
    case 'InfernalPacts': {
      const psychic = midway(p) * Number(pc.nrOfHits);
      const pink = fighter(active, { arrives: true, psychic });
      const screamer = fighter(active, { suffix: '_2', arrives: true, psychic });
      return plan(
        'A Pink Horror can shoot and start a chain of two Screamers. Adjacent Daemons get Infernal Pacts. Book of Fate can order one survivor.',
        (t) => ({
          group: [pink, ...copies(screamer, Math.min(spaces, Number(ac.maxSummons)) - 1)],
          ...bookOrder(t),
        }),
      );
    }
    case 'MyWillBeDoneOverlord': {
      const orb = fighter(active);
      orb.hp = (orb.health * a.hpPct) / 100;
      const artifact = relic?.ability === 'PhasalSubjugator';
      const warriors = artifact ? [fighter(relic)] : [];
      warriors.push(...copies(orb, Math.min(Number(ac.maxSummons), round - 1, spaces - warriors.length)));
      const count = artifact ? 2 : 1;
      return plan(
        artifact
          ? 'Move for a relic Warrior, then call two more at 80% HP. Two different Warriors can attack on command. The relic replaces losses.'
          : 'The orb calls two Warriors at 80% HP. One can attack on command.',
        () => ({
          group: warriors.map((b, i) => ({ ...b, arrives: i < count, cap: p.maxDmg })),
          orders: orders(count),
        }),
        artifact ? repeat : once,
      );
    }
    case 'Possession': {
      const letter = fighter(active, { arrives: true });
      const canKill = normal(gaunt) >= setup;
      return plan(
        'Bloodletters attack until the target dies or all three spaces fill. Each melee death boosts surviving Bloodletters. A normal kill can replace the group with a Bloodletter or Blue Horror.',
        (t) => {
          const per =
            (letter.damage * data.combat.profiles[letter.weapons[0].DamageProfile].PiercingRatio) / 100;
          const needed = Math.ceil(t.health / Math.max(per, letter.damage - t.armor));
          return { group: group(letter, Math.min(Number(ac.maxSummons), needed)), ...bookOrder(t) };
        },
        canKill ? repeat : once,
      );
    }
    case 'ShockAssault': {
      const squad = group(fighter(active, { id: ac.unitToSpawn, arrives: true }), round);
      return plan(
        'Three Inceptors land on round 3. Up to two can stand beside both Bellator and the next target for Shock Assault.',
        (t) => ({
          group: squad,
          orderCost: normal(t),
          orders: orders(2, p.extraDmg),
        }),
      );
    }
    case 'GeminaeSuperia': {
      const guard = fighter(passive);
      const kill = relic?.ability === 'TheArdentBlade' && normal(gaunt) >= setup;
      return plan(
        'Two Geminae can intercept. They take Celestine’s damage after armour. Her relic lets a surviving sister attack again when Celestine kills a separate Gaunt. After both fall, a kill can bring one back.',
        (t) => ({
          group: [guard],
          transfer: model.test(hero, t).defence.total,
          orders: kill ? orders(1) : undefined,
        }),
        (_r, _size, i) => Number(i < 2),
        (_r, i) => Number(i >= 2 && kill),
      );
    }
    case 'CursedPlagueBell': {
      const count = Math.ceil((spaces * (a.chance + a.chance_2)) / 200);
      const walker = fighter(active, {
        arrives: true,
        armourPct: trait.contagionsOfNurgleArmorTwoOrMoreAuras,
      });
      return plan(
        'At the midpoint of the spawn range, one Poxwalker appears in three spaces. It can convert a kill. Two Contagion auras cover the victim.',
        () => ({
          group: group(walker, count),
          converts: true,
        }),
      );
    }
    case 'SwornProtector': {
      const kell = fighter(passive);
      const soldiers = group(
        fighter(active, { arrives: true }),
        Math.min(Number(ac.nrOfSummons), spaces - 1),
      );
      return plan(
        'Two Guardsmen fire, then Kell intercepts the first attack. Over the run, Kell appears in wave one and falls before Creed summons the two Guardsmen in wave two.',
        () => ({
          group: [kell, ...soldiers],
        }),
        (r) => (r === rounds[0] ? 1 : r === round ? soldiers.length : 0),
      );
    }
    case 'ToughToKill': {
      const riders = group(fighter(active, { arrives: true }), a.nrOfSummons);
      return plan(
        'Dreir charges first. Three Riders fit, two can reach the same enemy immediately. No earlier friendly losses.',
        (t) => ({
          spent: abilityDamage(t),
          group: riders.map((b, i) => ({ ...b, arrives: i < 2 })),
        }),
      );
    }
    case 'DecoysAndMisdirection': {
      const hybrid = fighter(active, { suffix: '_2', arrives: true });
      return plan(
        'Isaak places three decoys. We count one complete pair for one Hybrid, who acts immediately. The remaining markers cannot absorb attacks.',
        () => ({
          group: group(hybrid, Math.floor(Math.min(spaces, a.nrOfSummons) / 2)),
        }),
      );
    }
    case 'AggressiveOnslaught': {
      const jump = fighter(passive, { arrives: true, expires: true });
      return plan(
        'Mataneo saves his first attack for the round 3 charge. Two Intercessors join him and leave before their next turn. Each wave has a new charge lane.',
        (t) => ({
          spent: normal(t, 'melee') * (1 + trait.rapidAssaultExtraDmgPct / 100),
          group: group(jump, Number(pc.nrOfSummons)),
        }),
        (_r, size) => size,
      );
    }
    case 'BarbedOvipositor': {
      const ripper = fighter(active, { arrives: true });
      return plan(
        'Push one enemy into an open hex. Its Ripper attacks immediately. A normal kill on the wounded Gaunt can replace the swarm.',
        () => ({
          group: [ripper],
        }),
        normal(gaunt) >= setup ? repeat : once,
      );
    }
    case 'MV71SniperDroneSquad':
      return plan(
        'One new drone per ranged attack. Its first shot belongs to Sho’syl’s Attack. It must survive a full melee attack to shoot again.',
        () => ({
          group: [fighter(passive)],
        }),
        repeat,
      );
    case 'SquigHound': {
      const grot = fighter(active, { arrives: true });
      return plan(
        'Two Grots fit beside both Snotflogga and a single enemy. Normal attacks can always summon another after a wipe. No random Grot offspring.',
        () => ({
          group: group(grot, 2),
        }),
        repeat,
      );
    }
    case 'ControlEdict': {
      const vanguard = fighter(passive, { cover: a.extraArmor });
      return plan(
        'Protector gives the new Skitarius extra armour. A survivor attacks next turn and Conqueror can order a second shot. Stay in Protector to replace losses.',
        (t) => ({
          group: [vanguard],
          orders: orders(1),
          orderCost: normal(t, 'ranged'),
        }),
        repeat,
      );
    }
    case 'CosmicHorror': {
      const stealer = fighter(active, { arrives: true });
      return plan(
        'Might from Below kills the nearby Gaunt and turns its decoy into a Genestealer. Another enemy remains in reach. A decoy alone earns no credit.',
        () => ({
          group: abilityDamage(gaunt) >= setup ? [stealer] : [],
        }),
        abilityDamage(gaunt) >= setup ? once : () => 0,
      );
    }
    case 'DestroyerHive': {
      const hasRelic = relic?.ability === 'Lakrimae';
      const first = midway(p);
      const normalKill = first + normal(gaunt) >= setup;
      const activeKill = first + abilityDamage(gaunt) >= setup;
      const spawn = hasRelic && (normalKill || activeKill);
      return plan(
        hasRelic
          ? 'Start beside the Gaunt. Destroyer Hive needs Plague Wind to kill it at full HP. A wounded Gaunt can feed Lakrimae every wave.'
          : 'No Poxwalkers without Lakrimae.',
        () => ({
          group: spawn ? [fighter(relic, { armourPct: trait.contagionsOfNurgleArmorTwoOrMoreAuras })] : [],
        }),
        !spawn ? () => 0 : normalKill ? repeat : once,
      );
    }
    case 'SynapticLinchpin': {
      const warrior = fighter(active, { arrives: true });
      const smaller = fighter(passive, { arrives: true });
      return plan(
        'The Warrior attacks immediately. A surviving target also draws a Hormagaunt. For replacement, attack a fresh Warrior that can survive the hit.',
        (t) => {
          const damage = Math.max(
            ...warrior.weapons.map(
              (w) =>
                w.hits *
                model.afterArmour(
                  warrior.damage,
                  t.armor,
                  data.combat.profiles[w.DamageProfile].PiercingRatio,
                ),
            ),
          );
          return { group: damage < t.health ? [warrior, smaller] : [warrior] };
        },
        normal(model.targets[1]) < model.targets[1].health ? repeat : once,
      );
    }
    case 'SpiritualLeader':
      return plan(
        'A decoy survives between turns. From round 2, Xybia can turn one marker into a Hybrid each turn. It waits until next turn to attack.',
        () => ({
          group: [fighter(passive)],
        }),
        (r) => Number(r >= 2),
      );
    case 'SummaryExecution': {
      const guard = fighter(active, { arrives: true });
      if (guard.traits.includes('BattleFatigue')) guard.damage += p.extraDmg;
      return plan(
        'Two Guardsmen fire immediately with Yarrick’s Battle Fatigue damage bonus. No earlier allied losses or executions.',
        () => ({
          group: group(guard, Math.min(Number(ac.nrOfSummons), a.maxSummons)),
        }),
      );
    }
    default:
      throw Error('Review Summons kit for ' + hero.name);
  }
}
