const sum = (values) => values.reduce((a, b) => a + b, 0);
export function median(values) {
  const ordered = [...values].sort((a, b) => a - b);
  return (ordered[Math.floor((ordered.length - 1) / 2)] + ordered[Math.floor(ordered.length / 2)]) / 2;
}

// All four allies use the same unbuffed Wave Clear profile. A hero’s own
// mitigation is already measured separately by Toughness.
export function allyBenchmark(data, combat) {
  const team = data.heroes.filter((h) => h.role === 'Wave clear');
  const health = median(team.map((h) => h.health));
  const armour = median(team.map((h) => h.armor));
  const attacks = combat.targets.map((t) => {
    const weapon = t.weapons.find((w) => w.kind === 'melee');
    const loss = weapon.hits * combat.afterArmour(t.damage, armour, weapon.pierce);
    return { name: t.name, loss };
  });
  const damage = sum(attacks.map((a) => a.loss));
  const waves = new Set(data.waves.map((w) => w.round)).size;
  const allies = 4;
  if (!waves || !Number.isFinite(health) || !(health > 0 && damage > 0))
    throw Error('Check the Wave Clear reference ally');
  return {
    health,
    armour,
    attacks,
    damage,
    waves,
    allies,
    fullHealing: damage * allies,
    defaultAttacks: attacks.length * allies,
  };
}

/**
 * @template {{hero: {name: string}, combat: number, score: number}} T
 * @param {T[]} entries
 * @returns {(T & {rank:number, combatRank:number})[]}
 */
export function rankRole(entries) {
  // Preserve competition ranks for exact ties. Round at the point of display.
  return entries
    .map((entry) => ({
      ...entry,
      combatRank: 1 + entries.filter((other) => other.combat > entry.combat).length,
      rank: 1 + entries.filter((other) => other.score > entry.score).length,
    }))
    .sort((a, b) => a.rank - b.rank || a.hero.name.localeCompare(b.hero.name, 'en'));
}
