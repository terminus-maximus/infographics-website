import { getEquipmentRecommendationsForCampaign } from '../data/campaigns/equipmentRecommendations';
import { getRequiredRecommendationsForCampaign } from '../data/campaigns/requiredRecommendations';
import { discoveryGraphics } from '../data/graphics';
import { battles, names, orders } from './battle-help';
import { characterReferences, rankReferences } from './campaigns';
import { heroById } from './heroes.mjs';

function shardSource(original: string, id: string) {
  const { name, normal } = battles[original];
  const index = normal.findIndex(battle => battle.shards === id);
  if (index < 0) throw new Error('Missing Mirror shard stage for ' + id);
  const number = index + 1;
  return {
    number, source: name,
    href: '/campaigns/' + original + '/?mode=normal&stage=normal%3A' + number + '#stage-help',
  };
}

// Match the guide's required lineup, even when the bosses appear in a different order.
function campaign(slug: string) {
  const { name, trio } = battles[slug];
  const url = '/campaigns/' + slug;
  const graphic = discoveryGraphics.find(g => g.href === url + '/' && g.category === 'campaign');
  if (!graphic) throw new Error('Missing campaign artwork for ' + slug);
  const original = slug.endsWith('-mirror') ? slug.slice(0, -7) : undefined;
  const ranks = getRequiredRecommendationsForCampaign(url);
  const equipment = getEquipmentRecommendationsForCampaign(url);
  const heroes = trio.map(id => {
    const profile = heroById.get(id);
    const character = characterReferences[id];
    const rec = ranks.find(r => r.characterId === id);
    const gear = equipment.find(r => r.terminusName === rec?.terminusName);
    if (!profile || !rec || !gear) throw new Error('Incomplete campaign recommendation for ' + id);

    const label = names[id] ?? profile.name;
    return {
      id, label, character, faction: profile.faction,
      short: label.split('-').some(word => word.length > 9) ? character.shortName : label,
      normal: rankReferences[rec.normal.rankId],
      elite: rankReferences[rec.elite.rankId],
      active: rec.elite.active, passive: rec.elite.passive, gear: gear.elite,
      farm: original ? shardSource(original, id) : undefined,
    };
  });
  const faction = heroes[0]?.faction;
  if (!faction || heroes.length !== 3 || heroes.some(h => h.faction !== faction))
    throw new Error('Review the required team for ' + slug);
  return {
    slug, name, href: graphic.href, image: graphic.image, thumbnail: graphic.thumbnail,
    heroes, faction, icon: '/images/faction-clear/' + faction.replaceAll(' ', '') + '.webp',
    mirrorOf: original && battles[original].name,
    tip: orders[slug][1], farmTip: orders[slug][2],
  };
}

export type DirectoryCampaign = ReturnType<typeof campaign>;
export const campaignPairs = Object.keys(orders)
  .filter(slug => !slug.endsWith('-mirror'))
  .map(slug => [campaign(slug), campaign(slug + '-mirror')] as const);

export const investments = discoveryGraphics.find(g => g.href === '/elite-campaigns')!;
