// Know No Fear, game version 1.45. Both costs and rewards are cumulative.
// Only crates 1–33 give shards. The last five award Mythic resources.
const crates = [
  [100, 11], [220, 23], [360, 36], [520, 50], [700, 65],
  [900, 81], [1120, 98], [1360, 115], [1620, 133], [1900, 152],
  [2200, 172], [2520, 193], [2860, 215], [3220, 238], [3600, 262],
  [4000, 289], [4450, 319], [4950, 350], [5500, 382], [6100, 415],
  [6750, 449], [7450, 484], [8200, 521], [9000, 560], [9850, 601],
  [10750, 644], [11750, 689], [12750, 736], [13750, 785], [14750, 836],
  [15750, 889], [16750, 944], [17750, 1004],
].map(([oaths, shards], i) => ({ number: i + 1, oaths, shards }));

// Event shard thresholds start at Reszan's Rare unlock. Stars use the hero profile indices.
const tiers = [
  { rarity: 'Rare', stars: 4, shards: 280, label: 'Rare 4 gold stars' },
  { rarity: 'Rare', stars: 5, shards: 330, label: 'Rare 5 gold stars' },
  { rarity: 'Rare', stars: 6, shards: 390, label: 'Rare 1 red star' },
  { rarity: 'Epic', stars: 6, shards: 460, label: 'Epic 1 red star' },
  { rarity: 'Epic', stars: 7, shards: 510, label: 'Epic 2 red stars' },
  { rarity: 'Epic', stars: 8, shards: 570, label: 'Epic 3 red stars' },
  { rarity: 'Legendary', stars: 8, shards: 670, label: 'Legendary 3 red stars' },
  { rarity: 'Legendary', stars: 9, shards: 770, label: 'Legendary 4 red stars' },
  { rarity: 'Legendary', stars: 10, shards: 885, label: 'Legendary 5 red stars' },
  { rarity: 'Legendary', stars: 11, shards: 1010, label: 'Legendary Blue Star' },
];

export const minBlueStarBonus = tiers.at(-1).shards - crates.at(-1).shards;

export const weeklyShardsForCrate32 = tiers.at(-1).shards - crates.at(-2).shards;

export function reszanTargets(weeklyShards = 0) {
  return tiers.map(tier => ({
    ...tier,
    crate: crates.find(crate => crate.shards + weeklyShards >= tier.shards),
  }));
}
