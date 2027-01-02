/* Shared deterministic combat calculations for the Onslaught guide and reproducible comparisons. */
export function createModel(data) {
  const { combat, kit, enemies } = data;
  const T = combat.trait;
  const targets = ['tyranNpc1Hormagaunt:36', 'tyranNpc4Warrior:35', 'tyranNpcOSTyrantGuard:20'].map((code) =>
    enemies.find((e) => e.code === code),
  );
  if (targets.some((t) => !t || t.rank_label !== 'A1')) throw Error('Check the selected A3 profiles');
  const gear = (h) => kit.relics[kit.byHero[h.id]?.ability];
  const percent = (n) => n / 100;
  const afterArmour = (d, armour, pierce) =>
    Math.max(d - Math.max(0, armour), (d * Math.min(pierce, 100)) / 100);
  // Guardian Organism bases its capped reduction on original or piercing
  // damage, not the amount left after subtracting armour (HDTW DamPen).
  const guardianHit = (raw, armour, pierce, values) => {
    const reduced = (amount) =>
      amount - Math.min(amount * percent(values.dmgReductionPct), values.dmgReduction);
    return Math.max(reduced(raw) - Math.max(0, armour), reduced(raw * percent(Math.min(pierce, 100))));
  };
  const clean = (n) => Math.round(n * 1e6) / 1e6;
  const inGroup = (s, ids) => ids.split(' ').includes(s);
  const settings = {
    relic: true,
    roll: 0.5,
    mode: 'best',
    stationary: false,
    first: false,
    returnFire: 'melee',
    past: {},
    utharStance: 'fortify',
    attacksTaken: 0,
    summons: false,
  };
  const reset = {
    EmpyricAmbush: 'Kill with a normal melee attack. Starts on a one-round delay.',
    DaemonicPatrons: 'Defeat a taunted adjacent enemy while watched. The buff applies to a later attack.',
    HeroicFusillade: 'Judh must resurrect after use.',
    PrimeTestSubject: 'The augmented ally must die or leave play. This is an ally buff.',
    Doombolt: 'Kill with a normal ranged attack.',
    TacticalPrecision: 'Titus must be revived or resurrected after use.',
    AncestralFortune:
      'After use, block or crit in three attacks in total. Multiple successful hits in one attack count once.',
  };
  const support = ['PrimeTestSubject', 'DaemonicPatrons', 'EarlyWarningOverride', 'MindControl'];
  const stance = ['CalibaniteGreatsword', 'DoctrinaImperatives'];
  function activeInfo(h, withRelic = true) {
    const a = h.abilities[0],
      r = withRelic && gear(h),
      id = a.id,
      k = a.constants;
    const cooldown = Number(k.cooldownTurns || 0),
      delay = Number(k.initialCooldownTurns || 0);
    let group = '',
      rule = '';
    if (cooldown) {
      group = 'Cooldown';
      rule = `${cooldown} round${cooldown === 1 ? '' : 's'} on cooldown. Earliest uses on turns ${Array.from(
        { length: 8 },
        (_, i) => 1 + delay + i * (cooldown + 1),
      )
        .filter((i) => i <= 8)
        .join(
          ', ',
        )}.${id === 'SternguardFocus' ? ' An adjacent friendly Dark Angel allows another use next turn.' : ''}`;
    } else if (stance.includes(id)) {
      group = 'Stance';
      rule = 'Can switch once each turn and still attack.';
    } else if (reset[id]) {
      group = 'Recharge';
      rule = reset[id];
    } else if (r) {
      const v = r.values;
      rule =
        {
          DaemonfleshPlate: `After ${v.nrOfAttacks} attacks. Armour stacks reset.`,
          Dw02AdvancedBurstCannon: `After ${v.nrOfAttacks} attacks. Pierce stacks reset. Triggers drones and Overwatch.`,
          BladeOfTheLaer: 'Resurrection refreshes the active.',
          Helspear: `After using the active, defeat ${v.nrOfUnits} enemies.`,
          VolummsMasterArtifice: `Complete ${v.nrOfRepairs} repairs between Vynn and friendly E-COGs.`,
          TheUnwillingOrb:
            'Using Mind Control on a summon immediately refreshes it. These dummies are ineligible.',
        }[r.ability] || '';
      if (rule) group = 'Relic reset';
    }
    return { group, rule, delay, cooldown, damage: !!group && group !== 'Stance' && !support.includes(id) };
  }
  // A later turn after one use. Store the control label, upper bound and baseline
  // together so the fixed comparison and the reset button use the same history.
  const preparation = {
    Drachnyen: ['Drach’nyen already used', 1, 1],
    DeathwatchTactics: ['Earlier attacks on marked Hormagaunts', 8, 3],
    DoomSiren: ['Earlier Doom Siren Overkills', 3, 1],
    BlackRage: ['Black Rage already used', 1, 1],
    UnbreakableDuty: ['Imperial characters dead at activation', 2, 0],
  };
  function conditions(h, options) {
    const opts = { ...settings, ...options };
    const id = h.abilities[0].id;
    const entry = preparation[id];
    const n = opts.past[h.id] ?? entry?.[2] ?? 0;
    const stacks = entry ? Math.max(0, Math.min(entry[1], Math.trunc(n))) : n;
    const threshold = id === 'UnbreakableDuty' ? 2 : 1;
    return { ...opts, stacks, prior: entry && stacks >= threshold ? id : '' };
  }
  function counter(h, withRelic = true) {
    const p = h.abilities[1].id,
      r = gear(h);
    if (preparation[h.abilities[0].id]) return preparation[h.abilities[0].id];
    if (
      !withRelic &&
      r &&
      inGroup(
        r.ability,
        'HeadwoppasKillchoppa DaemonfleshPlate Dw02AdvancedBurstCannon DawnBlade TheUnwillingOrb',
      )
    )
      return;
    if (r?.ability === 'DaemonfleshPlate')
      return ['Armour stacks before this test', r.values.nrOfAttacks - 1];
    if (r?.ability === 'Dw02AdvancedBurstCannon')
      return ['Pierce stacks before this test', r.values.nrOfAttacks - 1];
    return {
      LightImUp: ['Earlier kills by Boss', 12],
      LegacyOfCombat: ['Earlier turns with an attack', 7],
      GrimEfficiency: ['Qualifying attacks since use', h.abilities[0].values.nrOfAttacks],
      HeadClaimer: ['Earlier non-character kills', 12],
      SereneUnifier: ['Previous rounds in current cycle', 2],
      FleshmetalGuns: ['Previous rounds in current cycle', 2],
      WayOfTheShortBlade: ['Allied ranged attacks nearby', 4],
      Neuroparasite: ['Neuroparasite levels on target', 15],
      BeaconOfRage: ['Earlier attacks taken', 8],
      FuelledByFury: ['Earlier friendly active uses', 8],
      TheBetrayer: ['Khârn has a previous kill', 1],
      WaaaghEnergy: ['Waaagh! energy before attacking', 12],
      TerrifyingCrescendo: ['Overkills or suppressions', 6],
      Deathwing: ['Blocks in the previous round', 6],
      PsychicStalk: ['Hexes on fire elsewhere', 6],
      SpiritualLeader: ['Adjacent decoys or summons', 5],
    }[p];
  }
  function strike(h, t, opts, weapon, active, layer = 4) {
    const [a, p] = h.abilities,
      id = p.id,
      v = p.values;
    const traits = layer >= 1,
      skills = layer >= 2,
      prior = layer >= 3 ? opts.prior : '',
      relic = layer >= 4 && opts.relic ? gear(h) : null;
    const R = relic?.ability,
      rv = relic?.values,
      tech = skills ? id : '';
    const stacks = opts.stacks,
      big = t.traits.includes('BigTarget'),
      character = t.traits.includes('Hero');
    const has = (k) => traits && h.traits.includes(k);
    const parts = [],
      notes = [];
    let armour = t.armor;
    const fighting = active ? a.id : '';
    const adjacent = weapon.kind === 'melee';
    // Melee or exactly two hexes, with an isolated fresh target. No conditional enemy modifiers.
    if (has('ContagionsOfNurgle') && adjacent) {
      armour *= 1 + percent(T.contagionsOfNurgleArmorOneAura);
      notes.push('One Contagion aura at melee range');
    }
    // The test starts in the chosen stance. The active switches it once.
    const defensiveStance = (opts.utharStance === 'fortify') !== active;
    const speed = has('PrioritisedEfficiency') ? 1 + percent(T.prioritisedEfficiencyExtraDmgPct) : 1;
    const add = (label, hits, damage, type, kind, extra = {}) => {
      const melee = kind === 'melee';
      let pierce = combat.profiles[type].PiercingRatio,
        post = 1,
        ignore = extra.ignore || 0;
      if (!extra.independent) {
        post *= speed;
        if (has('BeastSlayer') && big && melee) post *= 1 + percent(T.beastSlayerExtraDmgPct);
        if (has('RangedSpecialist') && !melee) post *= 1 + percent(T.rangedSpecialistDmgPct);
        if (opts.stationary && has('CrushingStrike') && melee && extra.normal)
          post *= 1 + percent(T.crushingStrikeExtraDmgPct);
        if (opts.stationary && has('HeavyWeapon') && !melee) post *= 1 + percent(T.heavyWeaponExtraDmg);
        if (R === 'RelicBoltPistol' && melee) pierce += 2 * rv.extraPierceRatio;
        // The next attack gains a stack before dealing damage, including the reset attack.
        if (R === 'Dw02AdvancedBurstCannon') pierce += rv.extraPierceRatio * (stacks + 1);
        if (tech === 'PsychicStalk' && opts.burning && inGroup(type, 'Psychic Flame'))
          damage = (damage + v.extraDmg) * (1 + percent(v.extraDmgPct));
        if (tech === 'GrimEfficiency' && !defensiveStance) ignore += v.armorIgnored;
        post *= extra.factor || 1;
      }
      pierce = Math.min(100, pierce);
      const effective = Math.max(0, armour - ignore);
      const per = afterArmour(damage, effective, pierce) * post;
      if (!(hits > 0 && per >= 0 && Number.isFinite(per)))
        throw Error([h.name, label, damage, hits, type, per].join('/'));
      parts.push({
        source: extra.source || fighting,
        label,
        hits,
        damage,
        type,
        kind,
        pierce,
        armour: clean(effective),
        factor: clean(post),
        per: clean(per),
        total: clean(hits * per),
      });
    };
    const ability = (ab, kind, extra = {}, suffix = '') => {
      const c = ab.constants,
        w = ab.values;
      const min = w['minDmg' + suffix],
        max = w['maxDmg' + suffix];
      let d = min + (max - min) * opts.roll;
      if (ab === a && (tech === 'HeadClaimer' || tech === 'FuelledByFury')) d += v.extraDmg * stacks;
      add(ab.name, extra.hits || Number(c['nrOfHits' + suffix]), d, c['damageProfile' + suffix], kind, {
        ...extra,
        source: ab.id || ab.ability,
      });
    };
    function normal(w, again = false, cap = Infinity) {
      const melee = w.kind === 'melee';
      let damage = Math.min(h.damage, cap),
        hits = w.hits,
        ignore = 0,
        factor = 1;
      if (tech === 'CrucibleOfBattle') damage += (melee ? v.extraDmg : 0) + (big ? v.extraDmg_2 : 0);
      if (tech === 'IconOfObstinacy') damage += v.extraDmg;
      if (tech === 'FeastOfTheUltimateWarrior') ignore = melee ? v.armorIgnored_2 : v.armorIgnored;
      if (prior === 'DeathwatchTactics') damage += stacks * a.values.extraDmg;
      if (prior === 'DoomSiren') hits += stacks * Number(a.constants.extraHit);
      if (prior === 'BlackRage' && melee && !opts.stationary) damage += a.values.extraDmg;
      if (prior === 'UnbreakableDuty') damage += a.values.extraDmg;
      if (tech === 'EnmityForTheUnworthy' && melee)
        factor *= 1 + (opts.pack ? 3 : 1) * percent(v.extraDmgPct);
      if (tech === 'SpecialIssueCombiMelta' && melee) damage += v.extraDmg;
      if (tech === 'PowerTrip') {
        ignore = v.armorIgnored;
        hits += Number(p.constants.extraHit);
        notes.push(
          'Full health for the extra hit. Subsequent armour loss and the HP cost are outside this test.',
        );
      }
      if (inGroup(tech, 'HeadClaimer BeaconOfRage FuelledByFury WaaaghEnergy')) damage += v.extraDmg * stacks;
      if (tech === 'TerrifyingCrescendo' && !melee) damage += v.extraDmg * stacks;
      if (tech === 'Deathwing' && melee) damage += v.extraDmg * stacks;
      if (tech === 'Neuroparasite' && w.type === 'Psychic') damage += v.extraDmg * stacks;
      if (tech === 'SereneUnifier' && stacks === 2) {
        damage += v.extraDmg;
        if (R === 'Fidelity') hits += rv.extraHits;
      }
      if (R === 'MonsterSlayerOfCaliban' && big) damage += rv.extraDmg;
      if (R === 'HeadwoppasKillchoppa' && melee) damage += rv.extraDmg * stacks;
      if (R === 'DawnBlade' && melee) damage += rv.extraDmg * stacks;
      if (R === 'TheUnwillingOrb') damage += rv.extraDmg * stacks;
      const name = again
        ? p.name
        : tech === 'MV71SniperDroneSquad' && !melee
          ? 'Sniper Drone'
          : cap < Infinity
            ? a.name
            : melee
              ? 'Melee weapon'
              : 'Ranged weapon';
      add(name, hits, damage, w.type, w.kind, {
        normal: true,
        ignore,
        factor,
        source: again ? p.id : 'weapon',
      });
      if (!skills || again) return;
      if (melee && tech === 'RighteousRepugnance') ability(p, 'melee');
      if (!melee && tech === 'Boltstorm') ability(p, 'ranged');
      if (tech === 'LightImUp' || tech === 'VisionsOfHeresy') ability(p, 'ranged');
      if (tech === 'CyclicIonBlaster' || tech === 'SquigHound') ability(p, w.kind, { normal: true });
      if (tech === 'LegacyOfCombat') ability(p, 'melee', {}, big ? '_2' : '');
      if (tech === 'WayOfTheShortBlade' && melee) normal(h.weapons[1], true);
      if (tech === 'TheBetrayer' && melee) ability(p, 'melee');
      if (tech === 'SpecialIssueCombiMelta' && !melee) ability(p, 'ranged', { normal: true });
      if (tech === 'FleshmetalGuns' && !melee)
        ability(p, 'ranged', { normal: true }, ['', '_2', '_3'][stacks]);
      if (prior === 'Drachnyen' && melee) ability(a, 'melee');
      if (R === 'BladeOfTheLaer' && character && melee) ability(relic, 'melee');
      if (opts.summons && (tech === 'SquigHound' || tech === 'SynapticLinchpin')) {
        const summon = kit.summons[p.constants.unitId],
          sw = summon.weapons[0];
        if (parts.reduce((s, x) => s + x.total, 0) < t.health)
          add(summon.name, sw.hits, v.summonDmg, sw.DamageProfile, 'melee', { independent: true });
      }
    }
    // One target already in range. Include self-triggered start, move and end effects.
    // The same normal attack is never added to an active unless the game preserves it.
    const position = () => {
      if ((tech === 'FuryOfTheAncients' || tech === 'RedRampage') && adjacent) ability(p, 'melee');
      if (tech === 'LivingLightning') ability(p, 'ranged');
      if (tech === 'ChampionOfTheFeast' && adjacent) {
        ability(p, 'melee');
        armour = Math.max(0, armour - v.armorReduction);
        notes.push('Armour is reduced after the passive strike.');
      }
    };
    if (tech === 'DestroyerHive' && adjacent && opts.stationary) ability(p, 'melee');
    if (tech === 'TheBetrayer' && stacks && adjacent) {
      ability(p, 'melee');
      notes.push(
        'With a previous kill, Khârn attacks at the start of the turn and again after his normal attack.',
      );
    }
    if (R === 'ParagonSpear') ability(relic, 'ranged');
    if (tech === 'EcstaticSlaughter' && adjacent) {
      ability(p, 'melee');
      notes.push('Starts unthrilled. Targeting this fresh enemy triggers Thrill Seekers.');
    }
    if (!opts.stationary) position();
    if (active) {
      switch (fighting) {
        case 'MartialInspiration': {
          const factor = 1 + percent(a.values.extraDmgPct) * stacks;
          ability(a, 'melee', { factor });
          ability(p, 'melee', { factor }, big ? '_2' : '');
          notes.push('The turn bonus applies to both attacks. Only earlier attacking turns are counted.');
          break;
        }
        case 'VigilanceEternal':
          ability(a, 'melee');
          normal(h.weapons[0]);
          break;
        case 'SternguardFocus':
          normal(weapon, false, a.values.maxDmg);
          normal(weapon);
          break;
        case 'PlasmaCannon': {
          const hit = a.values.minDmg + (a.values.maxDmg - a.values.minDmg) * opts.roll;
          add(
            a.name,
            Number(a.constants.nrOfHits),
            hit + stacks * v.extraDmg,
            a.constants.damageProfile,
            'ranged',
          );
          break;
        }
        case 'AncestralFortune':
          ability(a, 'melee');
          notes.push(
            defensiveStance
              ? 'Hostile Acquisition switches to Fortify Takeover on use.'
              : 'Fortify Takeover switches to Hostile Acquisition on use.',
          );
          break;
        case 'Doombolt':
          // The nine-hit cap is in the ability text, not the numeric constants.
          ability(a, 'ranged', { hits: Math.min(9, Number(a.constants.nrOfHits) + stacks) });
          break;
        case 'TacticalPrecision':
          ability(a, 'melee', {}, '_2');
          break;
        case 'BloodyFury':
          ability(a, 'melee', {
            hits: Math.min(
              Number(a.constants.maxNrOfHits),
              Number(a.constants.nrOfHits) + Number(a.constants.extraHit) * opts.attacksTaken,
            ),
          });
          break;
        case 'HellfyreMissileRack':
          ability(a, 'ranged', { independent: true });
          break;
        case 'HeroicFusillade':
        case 'GravitonRifle':
        case 'LashOfTorment':
          ability(a, 'ranged');
          break;
        case 'BringerOfDespair':
        case 'FlailSwing':
        case 'HeraldOfTheApocalypse':
        case 'VexillaMagnifica':
        case 'EmpyricAmbush':
          ability(a, 'melee');
          break;
        default:
          throw Error('Unmapped direct repeatable active ' + a.id);
      }
    } else {
      normal(weapon);
    }
    if (opts.stationary) position();
    const total = clean(parts.reduce((sum, p) => sum + p.total, 0));
    // Keep potential damage separate from health removed and transferable hits.
    let hp = t.health,
      remainingShots = 0,
      lethal = '',
      fatalHit = 0;
    for (const part of parts) {
      let spent = 0;
      while (hp > 0 && spent < part.hits) {
        hp = clean(hp - part.per);
        spent++;
        if (hp <= 0) {
          lethal = part.label;
          fatalHit = spent;
        }
      }
      part.used = spent;
      if (
        (tech === 'LightImUp' && part.source === p.id) ||
        (tech === 'FeastOfTheUltimateWarrior' && part.source === 'weapon')
      )
        remainingShots = part.hits - spent;
    }
    return {
      kind: weapon.kind,
      parts,
      notes,
      total,
      pct: clean((100 * total) / t.health),
      hp: Math.max(0, hp),
      kill: hp <= 0,
      lethal,
      fatalHit,
      remainingShots,
    };
  }
  function defence(h, t, opts) {
    const w = t.weapons.find((w) => w.kind === opts.returnFire) || t.weapons[0];
    const [a, p] = h.abilities,
      id = p.id,
      v = p.values,
      r = opts.relic && gear(h);
    const stacks = opts.stacks;
    const has = (k) => h.traits.includes(k);
    let hits = w.hits,
      d = t.damage,
      armour = h.armor,
      health = h.health,
      mod = 1;
    const notes = [],
      close = w.kind === 'melee';
    if (opts.prior === 'DeathwatchTactics') {
      // All earlier attacks in this scenario were against the marked species.
      armour += stacks * a.values.extraArmor;
      notes.push(a.name + ' (+' + stacks * a.values.extraArmor + ' armour)');
    }
    if (opts.prior === 'UnbreakableDuty') {
      health += a.values.extraHp;
      notes.push(a.name + ' (+' + a.values.extraHp + ' HP)');
    }
    if (has('Parry') && close) {
      hits = Math.max(1, hits - T.parryHitReduction);
      notes.push('Parry');
    }
    if (has('Camouflage') && !close) {
      hits = Math.max(1, hits - T.camouflageHitReduction_1);
      notes.push('Camouflage');
    }
    if (has('Terrifying') && close) {
      mod *= 1 + percent(combat.terrifying);
      notes.push('Terrifying');
    }
    if (has('MartialKatah')) {
      mod *= 1 - percent(T.martialKatahDmgReductionPct);
      notes.push('Martial Ka’tah');
    }
    if (has('PrioritisedEfficiency')) {
      mod *= 1 - percent(T.prioritisedEfficiencyDmgReductionPct);
      notes.push('Prioritised Efficiency');
    }
    if (opts.first && has('TerminatorArmour')) {
      mod *= 1 + percent(T.terminatorArmourDmgReduction);
      notes.push('Terminator Armour');
    }
    if (id === 'TerrorsLament' && close) {
      d -= v.dmgReduction;
      hits = Math.max(1, hits - Number(p.constants.hitsReduction));
      notes.push(p.name);
    }
    if (id === 'KustomForceFieldReworked') {
      armour += v.extraArmor_2;
      notes.push(p.name);
    }
    if (id === 'ControlEdict') {
      armour += a.values.extraArmor;
      notes.push('Protector Imperative');
    }
    if (id === 'SereneUnifier' && stacks === 0) {
      mod *= 1 - percent(v.dmgReductionPct);
      notes.push('Sense of Stone');
    }
    if (id === 'CamoCloak' && hits < w.hits && !close) {
      d -= v.dmgReduction;
      notes.push(p.name);
    }
    if (id === 'Deathwing' && stacks) {
      d = Math.max(0, d - stacks * v.dmgReduction);
      notes.push(p.name);
    }
    if (r?.ability === 'DaemonfleshPlate' && stacks) {
      armour += stacks * r.values.extraArmor;
      notes.push(r.name);
    }
    let per = afterArmour(d, armour, w.pierce);
    if (has('MkXGravis')) {
      per = afterArmour(per, armour, w.pierce);
      notes.push('Mk X Gravis');
    }
    if (id === 'GrimEfficiency' && opts.utharStance === 'fortify') {
      per = afterArmour(per, v.extraArmor, w.pierce);
      notes.push('Fortify Takeover');
    }
    per *= mod;
    if (id === 'GuardianOrganism' && opts.stationary) {
      per = guardianHit(d, armour, w.pierce, v) * mod;
      notes.push(p.name);
    }
    let total = per * hits;
    if (opts.first && id === 'HypersensoryAbilities') {
      total = Math.min(total, health * percent(v.hpPct));
      notes.push(p.name);
    }
    if (opts.first && id === 'TimesplinterMantle') {
      total = Math.max(0, total - v.dmgReduction);
      notes.push(p.name);
    }
    if (id === 'ArcaneShield') {
      total = Math.max(0, total - v.shieldHp);
      notes.push('Self-shield while alone');
    }
    if (opts.first && inGroup(id, 'GeminaeSuperia SwornProtector') && opts.summons) {
      total = 0;
      notes.push('First intercept with space to summon');
    }
    return {
      kind: w.kind,
      hits,
      armour,
      health,
      per: clean(per),
      total: clean(total),
      pct: clean((total * 100) / health),
      notes,
    };
  }
  function test(h, t, options = {}) {
    const opts = conditions(h, options);
    const info = activeInfo(h, opts.relic);
    const [ability] = h.abilities;
    const count = opts.past[h.id];
    const recharging =
      ability.id === 'AncestralFortune' && count != null && count < ability.values.nrOfAttacks;
    let choices = h.weapons.filter((w) => opts.mode === 'best' || w.kind === opts.mode);
    if (!choices.length) choices = [h.weapons[0]];
    const select = (list, isActive = false) =>
      list
        .map((w) => ({ w, result: strike(h, t, opts, w, isActive) }))
        .sort((a, b) => b.result.total - a.result.total)[0];
    const { w, result: normal } = select(choices);
    const weapon = strike(h, t, opts, w, false, 0);
    const traits = strike(h, t, opts, w, false, 1);
    const passive = strike(h, t, opts, w, false, 2);
    // Recompute after each source so changes to armour, hits and pierce are
    // credited after mitigation. A prior active never counts as a new cast.
    const prepared = opts.prior ? strike(h, t, opts, w, false, 3) : passive;
    let active = null;
    if (info.damage) {
      const id = h.abilities[0].id;
      // Active reach is its own test, independent of the normal weapon filter.
      const range = inGroup(
        id,
        'PlasmaCannon HeroicFusillade GravitonRifle Doombolt HellfyreMissileRack LashOfTorment',
      )
        ? 'ranged'
        : 'melee';
      const attacks =
        id === 'SternguardFocus' ? choices : [h.weapons.find((w) => w.kind === range) || { kind: range }];
      active = select(attacks, true).result;
    }
    return {
      normal,
      active,
      recharging,
      defence: defence(h, t, opts),
      weapon,
      traits,
      passive,
      delta: {
        trait: clean(traits.total - weapon.total),
        passive: clean(passive.total - traits.total),
        priorActive: clean(prepared.total - passive.total),
        relic: clean(normal.total - prepared.total),
      },
    };
  }
  // The middle gaunt has two neighbours. In melee all three surround the
  // attacker. At range they are all two hexes away. A normal hit cannot spill.
  function infantry(hero, turn, active, opts) {
    const t = targets[0],
      hp = t.health;
    const [a, p] = hero.abilities,
      r = opts.relic && gear(hero);
    const damage = [0, 0, 0];
    const hit = (i, n) => {
      if (i >= 0) damage[i] = Math.min(hp, damage[i] + n);
    };
    const alive = () => damage.findIndex((n) => n < hp);
    const both = (n) => {
      hit(1, n);
      hit(2, n);
    };
    const extra = (ability, hits = Number(ability.constants.nrOfHits)) => {
      const v = ability.values;
      const raw = v.dmg ?? (v.minDmg + v.maxDmg) / 2;
      const pierce = combat.profiles[ability.constants.damageProfile].PiercingRatio;
      return hits * afterArmour(raw, t.armor, pierce);
    };
    let method = '';
    let primary = 0;
    for (const part of turn.parts) {
      const source = part.source;
      if (source === 'Doombolt') {
        // Shared shots, never three full casts.
        for (let i = 0; i < part.hits; i++) hit(i % 3, part.per);
        method = a.name;
        continue;
      }
      if (source === 'weapon' && p.id === 'FeastOfTheUltimateWarrior') {
        // One stack per target attacked, never per hit. From the middle of
        // this formation either neighbour is eligible, but they don't touch.
        hit(0, part.total);
        const nextDamage = part.damage + (opts.prior === 'DeathwatchTactics' ? a.values.extraDmg : 0);
        const per = afterArmour(nextDamage, part.armour, part.pierce) * part.factor;
        hit(1, turn.remainingShots * per);
        method = p.name;
        continue;
      }
      if (source === 'LightImUp' || source === 'BloodyFury') {
        for (let i = 0; i < part.hits; i++) hit(alive(), part.per);
        method = source === 'BloodyFury' ? a.name : p.name;
        continue;
      }
      // A separate attack can select a living enemy. Extra hits belonging
      // to a single attack (e.g. Squig Hound) stay on its original target.
      if (inGroup(source, 'weapon VigilanceEternal TheBetrayer VisionsOfHeresy Drachnyen')) primary = alive();
      if (primary < 0) break;
      const total = part.total;
      hit(primary, total);
      if (source === 'Drachnyen') method = [method, a.name].filter(Boolean).join(' + ');
      if (
        inGroup(
          source,
          'RedRampage LegacyOfCombat RighteousRepugnance Boltstorm TacticalPrecision HeroicFusillade',
        )
      ) {
        both(total);
        method = source === p.id ? p.name : a.name;
      } else if (inGroup(source, 'VexillaMagnifica BringerOfDespair FuryOfTheAncients')) {
        hit(1, total);
        method = source === p.id ? p.name : a.name;
      } else if (source === 'weapon' && part.kind === 'ranged') {
        if (p.id === 'FireOfAbsolution') {
          both(extra(p));
          method = p.name;
        }
        if (hero.traits.includes('Psyker')) {
          hit(1, total / 2);
          method = 'Psyker';
        }
      } else if (source === 'weapon' && part.kind === 'melee') {
        if (r?.ability === 'TalonOfHorus') {
          both(extra(r));
          method = r.name;
        }
        if (a.id === 'CalibaniteGreatsword') {
          both(extra(a, Number(a.constants.nrOfHits_2)) * (1 + 3 * percent(p.values.extraDmgPct)));
          method = 'Sweep Stance';
        }
      }
    }
    if (p.id === 'HazeOfCorruption' && damage[0] === hp) {
      // Carry only damage left after paying for each kill. Roll the extra
      // Toxic hit separately against the next gaunt's armour in the aura.
      const toxic = afterArmour(
        p.values.extraDmg,
        turn.parts[0].armour,
        combat.profiles[p.constants.damageProfile].PiercingRatio,
      );
      let excess = turn.total - hp;
      for (let i = 1; i < 3 && excess >= 0; i++) {
        hit(i, excess + toxic);
        excess += toxic - hp;
      }
      method = p.name;
    }
    if (!method && damage[1] > 0) method = active ? a.name : p.name;
    return {
      damage,
      total: damage.reduce((sum, d) => sum + d, 0),
      method,
      useActive: active,
      kind: turn.kind,
    };
  }
  function gauntPack(hero, withRelic = true) {
    const t = targets[0],
      candidates = [];
    for (const w of hero.weapons) {
      const opts = conditions(hero, { relic: withRelic, mode: w.kind, pack: true });
      const normal = strike(hero, t, opts, w, false);
      candidates.push(infantry(hero, normal, false, opts));
      if (activeInfo(hero, withRelic).damage) {
        const active = test(hero, t, opts).active;
        candidates.push(infantry(hero, active, true, opts));
      }
    }
    return candidates.sort((a, b) => b.total - a.total || Number(a.useActive) - Number(b.useActive))[0];
  }
  // Keep normal and prepared turns separate so a cooldown cannot pay out every wave.
  function attackOptions(h, { counter, stationary = false, kind = 'best', burning = false } = {}) {
    const opt = conditions(h, {
      stationary,
      burning,
      mode: kind,
      past: counter === undefined ? {} : { [h.id]: counter },
    });
    const pack = { ...opt, pack: true };
    const normal = h.weapons
      .filter((w) => kind === 'best' || w.kind === kind)
      .map((w) => infantry(h, strike(h, targets[0], pack, w, false), false, pack))
      .sort((a, b) => b.total - a.total)[0];
    const special = test(h, targets[0], pack).active;
    const ready = special && infantry(h, special, true, pack);
    const single = targets.slice(1).map((t) => test(h, t, opt));
    const basic = [normal.total, ...single.map((r, i) => Math.min(r.normal.total, targets[i + 1].health))];
    const active = [ready?.total || 0, ...single.map((r) => r.active?.total || 0)];
    const best = basic.map((v, i) => Math.min(targets[i].health * (i ? 1 : 3), Math.max(v, active[i])));
    return { basic, active, best, normal, activePack: ready };
  }
  // Each opponent counts once on each axis. Ignore overkill and hold the
  // baseline fixed when readers experiment with an individual hero's settings.
  function baseline(hero) {
    const pack = gauntPack(hero);
    const results = targets.map((target, index) => {
      const { normal, active, defence } = test(hero, target);
      const useActive = !normal.kill && active != null && active.total > normal.total;
      const attack = useActive ? active : normal;
      return {
        attack:
          index === 0
            ? (100 * pack.total) / (3 * target.health)
            : Math.min(100, (100 * attack.total) / target.health),
        toughness: Math.max(0, 100 - (100 * defence.total) / defence.health),
        useActive: index === 0 ? pack.useActive : useActive,
      };
    });
    const mean = (key) => results.reduce((sum, r) => sum + r[key], 0) / results.length;
    const attack = mean('attack');
    const toughness = mean('toughness');
    return {
      attack,
      toughness,
      score: (attack + toughness) / 20,
      results,
      pack,
      priorActive: conditions(hero).prior ? hero.abilities[0].name : '',
    };
  }
  return {
    targets,
    gear,
    settings,
    counter,
    test,
    baseline,
    gauntPack,
    attackOptions,
    activeInfo,
    afterArmour,
    guardianHit,
  };
}
