// Each plan is one legal set of buffs, never a stack of alternative stances.
// One attack per ally in each of three independent outgoing tests. For incoming
// attacks the indexes are Gaunt (0), Warrior (1) and Guard (2), in that order.
const format = (n) => Number(n).toLocaleString('en-US');
const paired =
  (bonus, width = 4) =>
  (ally) =>
    ally < width ? bonus : null;
const flat = (n, width) => paired({ flat: n }, width);
const plan = (note, wave, kind = 'melee') => ({ note, wave, kind });
const steady = (note, buff, protection, kind) => plan(note, () => ({ buff, protection }), kind);
const both = (entry) => [entry, { ...entry, kind: 'ranged' }];
const twoRounds = (round) => round === 3 || round === 4;
const control = (enemy, mods, ally = 0) => ({ ally, enemy, ...mods });
const focus = (mods) => ({ controls: [control(1, mods)] });
const neighbours = (mods) => ({ controls: [control(1, mods), control(2, mods)] });

export function supportPlans(hero, data, model, ref) {
  const [active, passive] = hero.abilities;
  const a = active.values,
    p = passive.values,
    c = passive.constants;
  const { profiles, effects, trait } = data.combat;
  const { targets, test, afterArmour } = model;
  const { allies, adjacentEnemies } = ref;
  const team = data.heroes.filter((h) => h.id !== hero.id && h.alliance === hero.alliance);
  const count = (kind, predicate) =>
    Math.min(allies, team.filter((h) => h.weapons.some((w) => w.kind === kind) && predicate(h)).length);
  const stunned = { reduction: effects.stunnedDmgReductionPct };
  const suppressed = { reduction: effects.pinnedDmgReductionPct };
  const normal = (t, mode) => test(hero, t, { mode }).normal.total;
  const redirect = (i, opts = {}) => test(hero, targets[i], opts).defence.total;
  const rider = (type, damage, hits) => ({
    damage,
    hits: Number(hits),
    pierce: profiles[type].PiercingRatio,
  });
  // A targeted attack which supplies a status must leave a living attacker.
  function suppress(mode = 'ranged') {
    const i = [1, 2, 0].find((j) => normal(targets[j], mode) < targets[j].health);
    return { controls: i === undefined ? [] : [control(i, suppressed)] };
  }
  function mark(flatBonus, ignored, kind, setup = () => 0) {
    const weapon = ref.weapons[kind];
    return (round) => (ally, t) => {
      if (ally !== 0 || !twoRounds(round)) return null;
      const first = weapon.hits * afterArmour(weapon.damage + flatBonus, t.armor - ignored, weapon.pierce);
      const unassisted = weapon.hits * afterArmour(weapon.damage, t.armor, weapon.pierce);
      const opening = setup(t);
      return {
        flat: flatBonus,
        ignore: ignored,
        spent: opening + (round === 4 ? first : 0),
        unassistedSpent: opening + (round === 4 ? unassisted : 0),
      };
    };
  }
  switch (passive.id) {
    case 'ObsessiveAnnunciation':
      return [
        steady(
          'Ranged attacks against the two enemies beside Adamatar. No crits.',
          flat(p.extraDmg, adjacentEnemies),
          undefined,
          'ranged',
        ),
      ];
    case 'StandVigil': {
      const ready = [];
      for (const round of ref.rounds)
        if (!ready.length || round > ready.at(-1) + Number(active.constants.cooldownTurns)) ready.push(round);
      return [
        plan(
          `Armour for all four. Stuns the Warrior and Guard on rounds ${ready.join(', ')}. Normal attacks get no damage bonus.`,
          (round) => ({
            protection: { armour: p.extraArmor, ...(ready.includes(round) ? neighbours(stunned) : {}) },
          }),
        ),
      ];
    }
    case 'PathOfCommand':
    case 'Doom':
      return ['melee', 'ranged'].map((kind) => {
        const same = count(kind, (h) => h.faction === hero.faction);
        const doom = passive.id === 'Doom';
        const bonus = doom ? p.extraDmg_2 : p.extraDmg + p.extraDmg_2;
        const range = doom
          ? `Enemies exactly ${c.range} hexes from Eldryon.`
          : 'Allies in range. No crit gear.';
        return steady(
          `${range} ${same} of ${allies} allies receive the Aeldari bonus.`,
          (ally) => ({ flat: ally < same ? bonus : p.extraDmg }),
          undefined,
          kind,
        );
      });
    case 'PredictiveGuidance':
      return ['melee', 'ranged'].map((kind) => {
        const votann = count(kind, (h) => h.faction === hero.faction);
        const eligible = count(kind, (h) => h.faction === hero.faction || h.traits.includes('Mechanical'));
        const isMelee = kind === 'melee';
        const note = `${isMelee ? 'Melee against stationary enemies' : 'Ranged against enemies that moved'}. ${eligible} allies get extra damage. ${votann} Votann allies get the extra hit.`;
        return steady(
          note,
          (ally) =>
            ally < eligible
              ? { flat: isMelee ? p.extraDmg : p.extraDmg_2, hits: ally < votann ? Number(c.extraHits) : 0 }
              : null,
          undefined,
          kind,
        );
      });
    case 'AnvilShield':
      return [
        plan('Foehammer stuns one Warrior once. No assumed shield blocks.', (_, i) => ({
          protection: i === 0 ? focus(stunned) : undefined,
        })),
      ];
    case 'FearedInterrogator': {
      const marked = mark(a.extraDmg, 0, 'melee');
      return [
        plan(
          'Mark one enemy on round 3. Only its remaining HP carries over to round 4. No Chaos trigger.',
          (round) => ({ buff: marked(round) }),
        ),
      ];
    }
    case 'DaughterOfTheAbyss':
      return [steady('None of the three enemies is a Psyker or deals Psychic damage.')];
    case 'SereneUnifier':
      return both(
        plan(
          'Damage reduction on rounds 1 and 4. Extra damage on 3 and 6. Movement and the active reset earn no points.',
          (round) => ({
            protection: round % 3 === 1 ? { reduction: p.dmgReductionPct } : undefined,
            buff: round % 3 === 0 ? flat(p.extraDmg) : undefined,
          }),
        ),
      );
    case 'BeaconOfRage':
      return [
        plan(
          'Finishes a wounded Gaunt on wave one. Takes one attack per wave, two on his taunt wave. Buffs Chaos melee allies.',
          (_, i) => ({
            buff: flat((p.extraDmg * Math.min(Number(c.nrOfAttacks), i + (i > 1 ? 1 : 0))) / 2),
            protection:
              i === 1 ? { controls: [1, 2].map((j) => control(j, { redirect: redirect(j) })) } : undefined,
          }),
        ),
      ];
    case 'MasterfulTactician':
      return both(
        plan(
          'All four stand next to one Dark Angel. One strike suppresses a surviving Warrior and Guard in a line. No block gear or Watcher.',
          (_, i) => ({
            buff: flat(p.extraDmg),
            protection: i === 0 ? neighbours(suppressed) : undefined,
          }),
        ),
      );
    case 'RitesOfBattle':
      return both(
        steady(
          `Four adjacent Imperial allies get +${format(p.extraDmg_2)} damage per hit.`,
          flat(p.extraDmg_2),
        ),
      );
    case 'HaywireMine': {
      const shot = (t) =>
        Number(active.constants.nrOfHits) *
        afterArmour(
          (a.minDmg + a.maxDmg) / 2,
          t.armor,
          profiles[active.constants.damageProfile].PiercingRatio,
        );
      const marked = mark(0, a.armorIgnored, 'ranged', shot);
      return [
        plan(
          'One ranged target loses armour for two rounds. Count only its remaining HP after the opening shot. Suppress one survivor per wave.',
          (round) => ({ buff: marked(round), protection: suppress() }),
          'ranged',
        ),
      ];
    }
    case 'LordOfTheHost':
      return [
        plan(
          `Flying or Rapid Assault allies above ${c.healthPct}% HP. One charge weakens the target and a neighbour.`,
          (_, i) => ({
            buff: flat(p.extraDmg),
            protection: i === 0 ? neighbours({ reduction: a.dmgReductionPct }) : undefined,
          }),
        ),
      ];
    case 'StructuralAnalyser':
      return [
        plan(
          'T’au ranged allies hit one marked survivor. Fighting Retreat marks and weakens two additional enemies once.',
          (_, i) => ({
            buff: (ally, t) => {
              if (ally > 0 && (i !== 0 || ally > adjacentEnemies)) return null;
              return {
                flat: p.extraDmg,
                pct: effects.markerlightDmgBonusPct,
                spent: ally === 0 ? normal(t, 'ranged') : 0,
              };
            },
            protection:
              i === 0
                ? {
                    controls: [
                      ...neighbours({ flat: a.dmgReduction, fewer: Number(active.constants.hitsReduction) })
                        .controls,
                      control(1, suppressed, 1),
                    ],
                  }
                : suppress(),
          }),
          'ranged',
        ),
      ];
    case 'FuryFromTheDelve':
      return both(
        plan(
          `Suppress one survivor above ${c.hpPct}% HP. Strip armour from a separate enemy once.`,
          (_, i) => ({
            protection: suppress('melee'),
            buff:
              i === 0
                ? (ally, t) =>
                    ally === 0
                      ? {
                          ignore: a.armorReduction,
                          spent:
                            Number(active.constants.nrOfHits) *
                            afterArmour(
                              (a.minDmg + a.maxDmg) / 2,
                              t.armor,
                              profiles[active.constants.damageProfile].PiercingRatio,
                            ) *
                            (1 + trait.prioritisedEfficiencyExtraDmgPct / 100),
                        }
                      : null
                : undefined,
          }),
        ),
      );
    case 'DestroyTheWitch':
      return [
        plan(
          'Crusade of Wrath adds melee damage and pierce on rounds 3 and 4. No enemy Psyker.',
          (round) => ({
            buff: twoRounds(round) ? paired({ flat: a.extraDmg, pierce: a.extraPierceRatio }) : undefined,
          }),
        ),
      ];
    case 'TerrorsLament':
      return [
        steady(
          'One adjacent Warrior and one Guard each lose a melee hit and deal less damage per hit.',
          undefined,
          neighbours({ flat: p.dmgReduction, fewer: Number(c.hitsReduction) }),
        ),
      ];
    case 'ModifiedExoarmour':
      return [
        steady(
          `Kîmm charges. All four allies have Prioritised Efficiency and move at least ${c.movement} hexes.`,
          paired({ pct: Number(c.extraDmgPct) }),
        ),
      ];
    case 'IconOfObstinacy':
      return [
        steady(
          'All four Terminators attack. The armour bonus requires skipping their attacks, so only the damage bonus applies.',
          flat(p.extraDmg),
        ),
      ];
    case 'LordOfTempests':
      return [steady('No Flying enemies to stun. Ice and movement are outside these tests.')];
    case 'ExplosiveMaladies': {
      const blast = rider(c.affectedDamageProfile, p.extraDmg, c.nrOfHits);
      const toxic = rider(active.constants.damageProfile, a.dmg, active.constants.nrOfHits);
      return ['melee', 'ranged'].map((kind) => {
        const note =
          kind === 'melee'
            ? 'Chaos melee allies add a Blast hit each wave and Toxic on rounds 3 and 4.'
            : 'Ranged allies add a Blast hit each wave. Toxic requires melee.';
        return plan(
          note + ' One Contagion aura reaches two foes first, then all four.',
          (round) => ({
            buff: (ally) => ({
              riders: kind === 'melee' && twoRounds(round) ? [blast, toxic] : [blast],
              armourPct: round >= 3 || ally < adjacentEnemies ? trait.contagionsOfNurgleArmorOneAura : 0,
            }),
          }),
          kind,
        );
      });
    }
    case 'SagaOfTheWarriorBorn':
      return [
        plan(
          'One stationary War Howl for melee-only characters. No crit gear or defeated enemy characters.',
          (_, i) => ({ buff: i === 0 ? flat(a.extraDmg) : undefined }),
        ),
      ];
    case 'PropheticSentinel':
      return [
        steady(
          'Four adjacent Chaos Psykers receive both the armour bonus and a chance to block.',
          undefined,
          { armour: p.extraArmor, block: p.blockDmg, chance: p.blockChance },
        ),
      ];
    case 'DefenderOfTheGreaterGood':
      return [
        plan(
          `Non-Psychic ranged allies. Chance of an extra hit rises by ${c.chance}% each round, capped at 100%.`,
          (round) => ({
            buff: paired({
              flat: p.extraDmg,
              hits: Number(c.extraHit),
              chance: Math.min(1, (round * Number(c.chance)) / 100),
            }),
          }),
          'ranged',
        ),
      ];
    case 'Nightshroud':
      return [
        steady(
          `All four start beside Sibyll. Each incoming hit loses ${format(p.dmgReduction)} damage before armour.`,
          undefined,
          { flat: p.dmgReduction },
        ),
      ];
    case 'SpotterReworked':
      return [
        steady(
          'Four Heavy Weapon users get the ranged bonus. One surviving target is suppressed each wave.',
          flat(p.extraDmg_2),
          suppress(),
          'ranged',
        ),
      ];
    case 'ArcaneShield':
      return [
        steady(
          'Shield one ally per wave. Possession and attacks by summons are outside the ally test.',
          undefined,
          { shields: 1, shield: p.shieldHp },
        ),
      ];
    case 'AstartesBanner':
      return [
        plan('One extra hit per melee ally. Unbreakable Duty protects all four for one wave.', (_, i) => ({
          buff: paired({ hits: Number(c.extraHits), cap: p.maxDmg }),
          protection: i === 0 ? { reduction: a.dmgReductionPct } : undefined,
        })),
      ];
    case 'TimesplinterMantle':
      return both(
        plan(
          'Four Mechanical allies reduce their first incoming attack only. Suppress one enemy per wave and all in range once. Each marked enemy takes one boosted attack.',
          (_, i) => ({
            buff: i === 0 ? flat(a.extraDmg_2) : undefined,
            protection: {
              firstAttack: p.dmgReduction,
              ...(i === 0 ? { suppressAll: effects.pinnedDmgReductionPct } : suppress()),
            },
          }),
        ),
      );
    case 'PsychicFortress':
      return [
        steady(
          `Each ally has a ${c.blockChance}% chance to block ${format(p.blockDmg)} damage. A failed block ends the chain.`,
          undefined,
          { chance: Number(c.blockChance), block: p.blockDmg },
        ),
      ];
    case 'TimeFlux':
      return [
        steady(
          'Suppress one surviving enemy per wave. His own healing and return do not protect teammates.',
          undefined,
          suppress(),
        ),
      ];
    case 'LegendaryCommander':
      return both(
        plan(
          'Trajann uses his active beside two enemies once. No other active is assumed. Normal attacks get no extra hits.',
          (_, i) => ({
            buff: i === 0 ? flat(p.extraDmg, adjacentEnemies) : undefined,
          }),
        ),
      );
    case 'GuardianOrganism':
      return [
        plan(
          'The friendly Guard stays still. Once, it taunts a Warrior and suppresses that Warrior and an adjacent Guard.',
          (_, i) => ({
            protection: {
              guardian: p,
              controls:
                i === 0
                  ? [
                      control(1, { ...suppressed, redirect: redirect(1, { stationary: true }) }),
                      control(2, suppressed),
                    ]
                  : [],
            },
          }),
        ),
      ];
    case 'GrimEfficiency':
      return [
        steady(
          'Fortify applies a second armour check to every hit. No armour bypass in this stance.',
          undefined,
          { secondArmour: p.extraArmor },
        ),
        ...both(
          plan(
            'Hostile Acquisition ignores armour. One use of Ancestral Fortune switches into this stance and diverts a Warrior attack.',
            (_, i) => ({
              buff: paired({ ignore: p.armorIgnored }),
              protection: i === 0 ? focus({ redirect: redirect(1, { utharStance: 'hostile' }) }) : undefined,
            }),
          ),
        ),
      ];
    case 'WrathfulDevotion': {
      const kills = normal(targets[0], 'melee') >= targets[0].health;
      return [
        plan(
          kills
            ? 'Deep Strike, then a melee kill on a fresh Gaunt each later wave. Shield all four Chaos allies.'
            : 'Shield four Chaos allies once on Deep Strike. The melee attack falls short of a fresh Gaunt.',
          (_, i) => ({
            protection: i === 0 || kills ? { shields: allies, shield: p.shieldHp } : undefined,
          }),
        ),
      ];
    }
    case 'RealityUnbound':
      return both(
        plan(
          'One Psyker gets an additional Psychic hit on one normal attack. Yazaghor has a target in range.',
          (_, i) => ({
            buff:
              i === 0
                ? paired(
                    {
                      riders: [
                        rider(
                          active.constants.damageProfile,
                          (a.minDmg + a.maxDmg) / 2,
                          active.constants.nrOfHits,
                        ),
                      ],
                    },
                    1,
                  )
                : undefined,
          }),
        ),
      );
    default:
      throw Error('Review Support kit for ' + hero.name);
  }
}
