import shop from './grotmas-shop.json';
import { milestoneCurrency } from '../../lib/grotmas';
import { heroById, heroHref } from '../../lib/heroes.mjs';
import { machines } from '../../lib/machines.mjs';
import { heroIcon, tsonjiIcon } from './icons';

export const currency = '/images/news/update-1-45/stikkbombs.png';
export const shipment = '/images/news/machine-spirit-resurgent/bonus-shipment.webp';
export const format = (value: number) => value.toLocaleString('en-US');
const monthDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
export const dayLabel = (iso: string) => monthDay.format(new Date(iso));
export type Tier = keyof typeof shop.daily;
export const tiers: Tier[] = ['high', 'medium', 'low'];
export type Week = typeof shop.weeks[number];
type Offer = typeof shop.catalog[keyof typeof shop.catalog];
export const item = (id: string): Offer => {
  const offer = shop.catalog[id as keyof typeof shop.catalog];
  if (!offer) throw new Error('Missing Grotmas offer ' + id);
  return offer;
};

const recommendations = [
  {
    id: 'tauCrisis', role: 'First T’au pick',
    copy: 'Re’vas can clear an Arena team in one turn of Overwatch. Both shard offers are gone before Da Red Gobbo starts, so check how close you are to an unlock on day one.',
  },
  {
    id: 'tauMarksman', role: 'Drones and range',
    copy: 'Sho’syl keeps adding Sniper Drones as he attacks. They give you more shots, more targets for the enemy and more Mechanical attacks for Exitor-Rho.',
  },
  {
    id: 'tauAunShi', role: 'A second active',
    copy: 'Who would you give a second use of their active? If your answer is Ragnar or Corrodius, Aun’Shi moves up the list.',
  },
  {
    id: 'tauDarkstrider', role: 'Battlesuit Raids',
    copy: 'Pair him with Re’vas. Have Darkstrider shoot first to apply Markerlight, then fire with the ranged attackers next to him.',
  },
  {
    id: 'tauShadowsun', role: 'Ranged support',
    copy: 'Shadowsun and her Command-Link Drone boost nearby shooters. Buy these shards if you have room for her in a ranged team that can hold its ground.',
  },
  {
    id: 'tauBroadside', role: 'Machine of War',
    copy: 'Tson’ji fires the Heavy Rail Rifle on the following turn. If you rarely deploy him in Guild War, save those Stikkbombs for the Aeldari.',
  },
  {
    id: 'eldarFarseer', role: 'Campaign and Raids',
    copy: 'My first Aeldari pick. Keep the enemy exactly two hexes from Eldryon so Doom adds damage to each hit from your other units’ normal attacks.',
  },
  {
    id: 'eldarRanger', role: 'Campaign and PvP',
    copy: 'Calandis can shoot and move again with her active. Get her to safety in Saim-Hann or take a second position in Tournament Arena.',
  },
  {
    id: 'eldarAutarch', role: 'Campaign and crits',
    copy: 'Keep your attackers within two hexes of Aethana for extra damage and Crit Chance. Both shard offers come before Squig Smash, so plan for her in December.',
  },
  {
    id: 'eldarLhykhis', role: 'Battlesuit Raids',
    copy: 'Building the Battlesuit team for Ghazghkull? Check Lhykhis before buying more shards for the Aeldari you already have at campaign strength.',
  },
  {
    id: 'eldarMauganRa', role: 'Ranged damage',
    copy: 'He wants a firing lane he can hold for several turns. If he’s already in your ranged team, compare the next promotion with what Maugetar would give you.',
  },
  {
    id: 'eldarJainZar', role: 'Melee control',
    copy: 'Infiltrate gets her past Overwatch. Put her next to a hard-hitting melee enemy to cut its damage and take away one hit, down to a minimum of one.',
  },
];

const relicAdvice: Record<string, string> = {
  R_Crit_Dw02AdvancedBurstCannon: 'Re’vas gains 6% pierce ratio per attack. After seven attacks the bonus resets and she can use her active again. Think long fights if you want the second Overwatch.',
  R_Crit_DawnBlade: 'Fire with allies within two hexes before Farsight attacks. Their ranged attacks boost his melee damage that turn, and a melee kill repairs him. Only his relic is on sale.',
  R_Crit_Fidelity: 'Aun’Shi gains healing after attacking, extra Crit Chance or three extra hits as Serene Unifier rotates. If you only bring him to refresh an active, I’d spend elsewhere.',
  R_Crit_Maugetar: 'Shoot before moving. An attack with a crit adds a Direct Damage hit and Maugan Ra can move after firing. The bonus hit also works in Overwatch if he stayed put last turn.',
  R_Booster_Block_PhoenixGem: 'Aethana revives the first time she falls in each battle, even on an Overkill. That can keep her damage and crit buffs in play for another turn.',
};

const machine = machines.find(unit => unit.unit_id === 'tauBroadside')!;
const unit = (id: string) => {
  const hero = heroById.get(id);
  if (!hero && id !== machine.unit_id) throw new Error('Unknown Grotmas unit ' + id);
  const profile = hero ?? machine;
  return {
    id, name: profile.name.replaceAll("'", '’'), portrait: profile.portrait.src,
    href: hero ? heroHref(hero) : tsonjiIcon.href,
    icon: hero ? heroIcon(hero.slug).src : tsonjiIcon.src,
    scores: hero?.overall,
  };
};

const dates = (days: Week['days']) => {
  const [first, ...rest] = days;
  return [dayLabel(first.date), ...rest.map(day => String(Number(day.date.slice(-2))))].join(days.length === 2 ? ' & ' : ', ');
};
export const weeks = shop.weeks.map((week, index) => {
  const { days } = week;
  const roster = recommendations.flatMap(({ id, ...pick }) => {
    const offers = days.filter(day => day.shards.includes(id));
    return offers.length ? [{ ...unit(id), ...pick, dates: dates(offers) }] : [];
  });
  const owners = [...roster.map(pick => pick.id), 'tauFarsight'].map(id => heroById.get(id));
  const relics = [...new Set(days.map(day => day.relic))].map(id => {
    const hero = owners.find(h => h?.relics.some(r => r.id === id));
    const relic = hero?.relics.find(r => r.id === id);
    if (!hero || !relic?.icon || !relicAdvice[id]) throw new Error('Incomplete Grotmas relic ' + id);
    return {
      id, owner: unit(hero.unit_id), name: relic.name, icon: relic.icon.src, advice: relicAdvice[id],
      dates: dates(days.filter(day => day.relic === id)),
    };
  });
  if (roster.length !== 6 || days.some(d => d.shards.some(id => !roster.some(h => h.id === id)))) {
    throw new Error('Incomplete Grotmas roster for ' + week.faction);
  }
  return {
    ...week, number: index + 1, factionKey: index === 0 ? 'tau' : 'aeldari', roster, relics,
    days: days.map(day => ({
      ...day, units: day.shards.map(id => roster.find(h => h.id === id)!),
      featured: relics.find(relic => relic.id === day.relic)!,
      weekday: new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
    })),
  };
});

export const missionPoints = 20 * 90 + 6 * 100;
export const freeOffers = 60;
// Use the same free examples in the table and calculator. Week 1 stops before Gobbo’s last 50.
export const budgets = weeks.map((week, i) => {
  const points = missionPoints + week.battlePassPoints;
  const currency = milestoneCurrency(shop.milestones, points);
  const home = i === 0 ? 240 : 290;
  return { ...week, points, currency, home, total: currency + home + freeOffers };
});
