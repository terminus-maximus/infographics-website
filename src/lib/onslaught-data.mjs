// Astro server side only. Do not send the full multi-level hero database to the client.
import source from '../data/horde/onslaught.json' with { type: 'json' };
import ratings from '../data/horde/tiers.json' with { type: 'json' };
import reference from '../data/heroes/reference.json' with { type: 'json' };
import equipment from '../data/heroes/relics.json' with { type: 'json' };

export function matchupData() {
  const { version, configHash, constants, summons, ...combatData } = source;
  for (const { snapshot } of [reference, equipment]) {
    if (snapshot.config_full_hash !== configHash || snapshot.app_version !== version)
      throw Error('Refresh A3 Onslaught with the matching Hero Guide data');
  }
  const byHero = {},
    relics = {};
  for (const r of equipment.relics) {
    const ability = r.ability_id;
    if (r.rank !== 10 || !r.ranks[9]) throw Error('Check relic level ' + r.id);
    relics[ability] = {
      name: r.name,
      ability,
      values: r.ranks[9],
      description: r.description,
      constants: constants[ability] || {},
      icon: r.icon.src,
    };
    for (const id of r.hero_ids) {
      if (byHero[id]) throw Error('Choose one compatible relic for ' + id);
      byHero[id] = { ability };
    }
  }
  const ref = new Map(reference.heroes.map((h) => [h.unit_id, h]));
  if (ref.size !== ratings.heroes.length) throw Error('Reconcile the Onslaught and Hero Guide rosters');
  const heroes = ratings.heroes.map((row) => {
    const id = row.unitId,
      h = ref.get(id);
    if (!h) throw Error('Unknown character ' + id);
    const max = h.progression[h.default_progression];
    const [rank, health, armor, damage] = max.stats[h.default_rank];
    if (rank !== 19 || max.rarity !== 'Mythic' || max.stars !== 14 || max.max_ability_level !== 60)
      throw Error('Check max A2 stats for ' + id);
    const abilities = ['active', 'passive'].map((kind) => {
      const a = h.abilities.find((a) => a.kind === kind);
      if (!a?.available || a.level !== 60 || !Object.hasOwn(constants, a.id))
        throw Error('Check ' + kind + ' ability for ' + id);
      return {
        id: a.id,
        name: a.name,
        description: a.description,
        values: a.values,
        constants: constants[a.id],
      };
    });
    return {
      id,
      slug: row.slug,
      name: row.short.replaceAll("'", '’'),
      full: row.name,
      aliases: row.aliases,
      alliance: row.alliance,
      faction: row.faction,
      portrait: row.face,
      health,
      armor,
      damage,
      traits: h.traits.map((t) => t.id),
      weapons: h.weapons.map((w) => ({
        type: w.damage_type_id,
        hits: w.hits,
        kind: w.kind,
        range: w.range,
        pierce: w.pierce,
      })),
      abilities,
      role: row.role || '',
      grade: row.onslaught || '',
      note: row.oText || '',
      score: row.scores?.onslaught ?? null,
      horde: row.horde ?? null,
    };
  });
  return { ...combatData, heroes, version, kit: { byHero, relics, summons } };
}
