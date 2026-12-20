import { lreEvent } from './lreSchedule';

export type LreCharacter = "Lucius" | ReturnType<typeof lreEvent>['character'];

export function getLreBasicsContent(character: LreCharacter, heroGuideHref?: string): string {
  const heroLink = heroGuideHref ? `\n\nExplore the [${character} Hero Guide](${heroGuideHref}) for stats, abilities, traits and ratings.` : '';
  if (character === 'Farsight') return `
## Event Overview

**You need 400 event shards to unlock Farsight.** Your progress from the first two runs carries into this final event. Before you spend a token, check which requirements you still need on each battle.

Take Alpha as an example. The Eviscerate team in the infographic also meets No Terminator Armour. Together they’re worth **170 points**. If you already earned the 65 points for No Terminator Armour with your Power team, there are still 105 points for Eviscerate.${heroLink}

## Event Goal

Start with any **Defeat All** points you can still earn. Bring your strongest eligible team to a battle you haven’t cleared, even if you can’t meet a bonus requirement. Then go back for the bonuses you missed. You can earn each bonus once per battle.

## Teams for the Last Run

* **Alpha · 215 points.** Lucius, Shiron, Lhykhis and The Patermine meet Eviscerate, No Terminator Armour and Min 5 Hits together. Only those four qualify. If you need a fifth, take the 170-point team in the infographic.
* **Beta · 180 points.** Trajann, Kariyan and Abaddon are the only three who meet both Piercing and Resilient. If they can’t clear the battle on their own, try Abaddon, Trajann, Lucien, Tyrith and Yarrick for Bolter and Resilient worth 140 points.
* **Gamma · 195 points.** Re’vas, Actus, Thutmose, Lhykhis and Shadowsun cover Flying, Ranged and No Physical. You can run all five before you unlock Farsight. If you have him, he can fill any one of those slots.

## Long-Term Strategy

Count the battles an upgrade could help you clear. Lucius can cover three Alpha requirements, and Re’vas can help on both Alpha and Gamma. If the points you need are all in Beta, save those upgrades for someone you can deploy there.
`;
  const timing = character === 'Lysander'
    ? `We expect Lysander back on **${lreEvent('lysander').startLabel}**. That estimate puts his return 35 days after the projected ${lreEvent('fabius').startLabel} start of [Fabius Bile’s second event](/lre/fabius/).`
    : '';
  const progress = character === 'Fabius Bile'
    ? 'Progress from the first event carries into the second. Anything you earn here counts toward the third and final event.'
    : character === 'Lucius'
      ? 'All three events have ended. This guide preserves the original requirements and teams.'
      : 'This is the third and final event. Your progress from the first two runs carries over. Check which bonuses you still need before using a token.';
  return `
## Event Overview

${timing || `Earn points toward ${character} by clearing battles and meeting the requirements on each track.`} ${progress}${heroLink}

## Event Goal

The goal is to earn enough points to unlock ${character}.

## Requirements and Tracks

Each event is divided into multiple tracks with different enemy types, restrictions, and scoring opportunities.

Common requirements include:

* Faction restrictions
* Damage type restrictions
* Trait restrictions
* Rarity or character limitations
* Survival-based scoring

Each battle also awards **Defeat All** points simply for clearing the stage and defeating every enemy, regardless of which listed requirements your team satisfies. Do not abandon a track just because you cannot meet its requirements.

Newer players should use their strongest reliable team to push every track as far as possible and collect these points, then return with specialized teams to pursue additional requirement points.

The best teams usually balance:

* Requirement coverage
* Survivability
* Damage output
* Character availability
* Long-term roster value

## Team Planning

Some strong teams stack multiple requirements at once, while others focus on high-value single requirements with reliable characters.

This guide prioritizes practical teams that newer and mid-game players are more likely to build and survive with, without relying only on perfect end-game rosters.

## Long-Term Strategy

Legendary Release Events reward preparation.

Investing in flexible characters, healers, durable tanks, summoners, and commonly reused damage types can improve performance across multiple future events and other modes.
`;
}
