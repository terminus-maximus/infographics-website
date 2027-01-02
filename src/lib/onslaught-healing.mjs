// One normal action on a wounded teammate, before the target's missing-HP cap.
// A passive, a later heal and a life saved are different events. Never add
// them together as a flat amount of HP per turn.
const fmt = (n) => n.toLocaleString('en-US');
const mostHits = (weapons) => Math.max(...weapons.map((w) => w.hits));

export function recoveryAction(hero) {
  const hits = mostHits(hero.weapons);
  const action = hero.traits.includes('Healer') ? 'Heal' : hero.traits.includes('Mechanic') ? 'Repair' : null;
  return { action, hits, hp: action ? hero.damage * hits : 0 };
}

// Maximum HP restored per eligible return. The probability belongs to a
// defeat, not to a turn. A resurrection is an action on a later turn.
function returnRule(a, p) {
  const v = a.values,
    c = a.constants;
  if (p.id === 'Narthecium' || p.id === 'TaintedNarthecium') {
    const chaos = p.id === 'TaintedNarthecium';
    return {
      type: 'Revive',
      source: 'Passive',
      hp: p.values.hp,
      chance: Number(p.constants.chance),
      overkill: chaos,
      allies: chaos ? 'Adjacent non-Mechanical Chaos ally' : 'Adjacent non-Mechanical ally',
      limit: 'Once per turn, even if he spent his action attacking.',
    };
  }
  switch (a.id) {
    case 'RitesOfMorkai':
      return {
        type: 'Revive',
        source: 'Active',
        hp: v.hp,
        chance: 100,
        overkill: false,
        allies: 'Baldr and adjacent non-Mechanical allies',
        limit: `Protects each Inspired unit once for ${c.nrOfRounds} round. Baldr also makes a melee attack if he can.`,
      };
    case 'RitesOfRestoration':
      return {
        type: 'Resurrection',
        source: 'Active',
        hp: v.hp,
        chance: null,
        overkill: true,
        characters: Number(c.nrOfHeroes),
        summons: Number(c.nrOfSummons),
        allies: `${c.nrOfHeroes} random fallen Imperial character and up to ${c.nrOfSummons} Imperial summons, all non-Mechanical`,
        limit: 'Needs free adjacent hexes. Returning units can’t act this turn.',
      };
    default:
      return null;
  }
}

/** @param {ReturnType<typeof import('./onslaught-data.mjs').matchupData>} data */
export function healingRows(data, { relics = true } = {}) {
  const { kit } = data;
  return data.heroes
    .filter((h) => h.role === 'Heal & repair')
    .map((h) => {
      const [a, p] = h.abilities;
      const v = a.values,
        passive = p.values;
      const relic = relics ? kit.relics[kit.byHero[h.id]?.ability] : undefined;
      const manual = recoveryAction(h);
      const type = p.id === 'RelentlessMarch' ? 'Repair' : manual.action;
      if (!type) throw Error('Check recovery action for ' + h.name);
      const row = {
        hero: h,
        ...manual,
        type,
        attack: 'No',
        attackNote: '',
        extra: '',
        save: returnRule(a, p),
        // Only the automatic heal while attacking is represented here. A
        // triggered melee attack from Baldr's helm uses his normal heal below.
        automatic: null,
        onDeath: 0,
        later: 0,
        extraHealth: 0,
        extraRepair: 0,
      };
      switch (p.id) {
        case 'FabricatorClawArray':
          row.attack = 'Yes';
          row.automatic = { min: passive.hpToRepair, max: passive.hpToRepair, trigger: 'one neighbour' };
          row.attackNote = `Repairs one random adjacent Mechanical ally for ${fmt(passive.hpToRepair)} HP after moving or at turn end if stationary.`;
          row.extra = `Use the repair action on the same ally for up to ${fmt(manual.hp + passive.hpToRepair)} HP in one turn.`;
          break;
        case 'RelentlessMarch':
          row.attack = 'Yes';
          row.automatic = { min: passive.hpToRepair, max: passive.hpToRepair, trigger: 'each neighbour' };
          row.attackNote = `Each Mechanical ally that starts its turn beside him gets ${fmt(passive.hpToRepair)} HP.`;
          row.extra = `Three wounded neighbours can get ${fmt(3 * passive.hpToRepair)} HP between them. His active can repair adjacent Mechanical non-characters a second time.`;
          break;
        case 'SanguinaryPriest': {
          const low = passive.hpToHeal,
            high = passive.maxHpToHeal;
          row.attack = 'Yes';
          row.automatic = { min: low, max: high, trigger: 'each neighbour' };
          row.attackNote = `Heals each adjacent ally for ${fmt(low)}–${fmt(high)} HP after moving or at turn end if stationary.`;
          if (relic?.ability === 'ChaliceOfBaal') row.onDeath = relic.values.hp;
          row.extra = `With a manual heal, one ally can get ${fmt(manual.hp + low)}–${fmt(manual.hp + high)} HP.${row.onDeath ? ` His relic heals him and adjacent allies for ${fmt(row.onDeath)} HP on the first adjacent death each turn.` : ''}`;
          break;
        }
        case 'MedicusMinistorum':
          row.attack = 'Yes';
          row.automatic = { min: passive.hpToHeal, max: passive.hpToHeal, trigger: 'attack survived' };
          row.attackNote = `Her passive heals an adjacent ally for ${fmt(passive.hpToHeal)} HP after each damaging attack it survives.`;
          row.extra = `Three separate attacks can restore ${fmt(3 * passive.hpToHeal)} HP. Three hits in one attack trigger just one heal. Her active heals her and adjacent allies for ${fmt(v.hpToHeal)} HP each.`;
          break;
        case 'HealingBalms':
          row.later = passive.hpToHeal;
          if (relic?.ability === 'WyrdmakersHelm') {
            row.attack = 'With relic';
            row.attackNote = `During his turn, the first heal on Baldr or an adjacent ally lets him strike an adjacent enemy. Once per unit.`;
          }
          row.extra = `The ally gets another ${fmt(row.later)} HP at the start of its next turn.`;
          break;
        case 'GalvanicField':
          row.attack = 'Ally only';
          row.attackNote = 'The repaired ally needs a target in range.';
          row.extra = `His active repairs him and adjacent Mechanical allies for ${fmt(v.hpToRepair)} HP each. Each repaired ally with a target attacks.`;
          break;
        case 'DiabolicRegeneration':
          row.attack = 'Ally only';
          row.attackNote = 'An adjacent Chaos ally attacks a target in range on its first heal each turn.';
          row.extra = `His active heals ${fmt(v.hpToHeal)} HP and adds ${fmt(v.hp)} max HP. The ally loses ${v.hpPct}% of its max HP when it ends each of its turns.`;
          break;
        case 'TwistedScience':
          row.extraHealth = passive.hp;
          row.extra = `His first heal on each ally adds ${fmt(passive.hp)} to current and max HP. That’s up to ${fmt(manual.hp + passive.hp)} HP once per ally.`;
          break;
        case 'Narthecium':
          row.attackNote = 'A revive costs him no action.';
          row.extra = `His active heals him and adjacent allies for ${fmt(v.hpToHeal_2)} HP each if Imperial, or ${fmt(v.hpToHeal)} otherwise.`;
          break;
        case 'TaintedNarthecium':
          row.attackNote = 'A revive costs him no action.';
          row.extra = `His active heals him and adjacent Chaos allies for ${fmt(v.hpToHeal + v.hpToHeal_2)} HP each. Other eligible allies get ${fmt(v.hpToHeal)} HP. Imperials get nothing.`;
          break;
        case 'EcogSupport': {
          const drone = kit.summons[p.constants.unitId];
          row.extraRepair = passive.summonDmg * mostHits(drone.weapons);
          row.extra = `With ${p.constants.maxSummons} E-COGs already in play, one adjacent E-COG can make an extra ${fmt(row.extraRepair)} HP repair if it has a target.`;
          if (relic?.ability === 'VolummsMasterArtifice')
            row.extra += ` Every ${relic.values.nrOfRepairs} repairs by Vynn and his E-COGs heal Vynn for ${fmt(relic.values.hpToHeal)} HP.`;
          break;
        }
        case 'KustomForceFieldReworked':
          row.extra = `Adjacent allies keep his Armour bonus while he attacks. It’s +${fmt(passive.extraArmor_2)} for Orks and +${fmt(passive.extraArmor)} for others.`;
          break;
        case 'MasterAnnihilator':
          row.extra =
            'A repair extends his active’s range. His normal attack sets up extra hits for the team.';
          break;
        default:
          throw Error('Review Heal & repair rules for ' + h.name);
      }
      return row;
    });
}
