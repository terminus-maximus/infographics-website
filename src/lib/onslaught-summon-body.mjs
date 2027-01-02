const pct = (value) => Number(value) / 100;
// Resolve the statistics on the ability that made the unit. For example, the
// same Necron Warrior has different stats from the orb and the relic.
export function summonBody(data, source, options = {}) {
  const { suffix = '', id = source.constants['unitId' + suffix], ...extras } = options;
  const def = data.kit.summons[id];
  const v = source.values;
  const health = v['summonHp' + suffix],
    damage = v['summonDmg' + suffix],
    armour = v['summonArmor' + suffix] ?? 0;
  if (!def?.weapons.length || !(health > 0 && damage > 0 && armour >= 0))
    throw Error('Check summon body ' + id);
  return { id, ...def, health, hp: health, armour, damage, arrives: false, ...extras };
}

// A hit cannot spill into the next member of a Ripper Swarm.
export function hitSummon(body, enemy, combat, trait) {
  const w = enemy.weapons.find((w) => w.kind === 'melee');
  const hits = body.traits.includes('Diminutive')
    ? Math.max(1, w.hits - trait.diminutiveHitReduction)
    : w.hits;
  let armour = body.armour + (body.cover || 0);
  const node = body.abilities.ReinforcedHiveNode;
  if (node) armour *= 1 + pct(node.constants.extraArmorPct);
  let per = combat.afterArmour(enemy.damage, armour, w.pierce);
  if (body.traits.includes('MkXGravis')) per = combat.afterArmour(per, armour, w.pierce);
  const size = body.traits.includes('Swarm') ? body.health / body.weapons[0].hits : 0;
  let remaining = body.hp;
  for (let i = 0; i < hits; i++) {
    const members = size ? Math.ceil(remaining / size - 1e-10) : 1;
    const floor = size ? Math.max(0, (members - 1) * size) : 0;
    remaining = Math.max(floor, remaining - per);
  }
  return { remaining, loss: body.hp - remaining, overkill: !size && per * hits > 2 * body.hp };
}
