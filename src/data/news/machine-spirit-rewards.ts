import event from './machine-spirit-resurgent.json' with { type: 'json' };

// Full-participation estimate, checked against the original creator videos and
// LocalDatabase/research/machine-spirit-resurgent-2026-11-29/reward-audit/results.json.
// Leaderboard examples are scenarios, not ranks guaranteed by clearing wave 13.
const durationSeconds = (Date.parse(event.event.endExclusive) - Date.parse(event.event.start)) / 1000;
const attempts = event.event.startTokens + Math.floor((durationSeconds - 1) / event.event.tokenRegenerationSeconds);
const clearedWave = 13;
const cleared = event.waves.filter(wave => wave.wave <= clearedWave);
const pointsPerAttempt = cleared.reduce((total, wave) => total + (wave.nextCap ? 15 : 0) + (wave.medalReward === '20 event points' ? 20 : 0), 0);
const missionPoints = [...event.missions.free, ...event.missions.daily, ...event.missions.premium].reduce((sum, mission) => sum + mission.points, 0);
const eventPoints = missionPoints + attempts * pointsPerAttempt;
const cogMilestones = event.milestones.filter(milestone => milestone.points <= eventPoints && milestone.cogs > 0);
const milestoneCogs = cogMilestones.reduce((sum, milestone) => sum + milestone.cogs, 0);
const premiumMissionCogs = event.missions.premium.reduce((sum, mission) => sum + mission.cogs, 0);
const shipmentCogs = 200;
const bonusPerPayout = 10;
const freeOfferPayouts = [20, 10, 10]; // Web Store gift and the two free calendar offers.
const freeOfferCogs = freeOfferPayouts.reduce((sum, cogs) => sum + cogs, 0);
const tidePayouts = event.againstTheTide.find(tier => tier.tier === 'high')!.cogs;
const tideCogs = tidePayouts.reduce((sum, payout) => sum + payout.cogs, 0);
const dailyLeaderboardPayouts = 7;
const bonusSources = [
  { label: 'Cog milestones', count: cogMilestones.length },
  { label: 'premium missions', count: event.missions.premium.length },
  { label: 'daily leaderboard payouts', count: dailyLeaderboardPayouts },
  { label: 'final leaderboard reward', count: 1 },
  { label: 'Against the Tide payouts', count: tidePayouts.length },
  { label: 'free offers', count: freeOfferPayouts.length },
];
const bonusPayoutCount = bonusSources.reduce((sum, source) => sum + source.count, 0);
const shipmentBonusCogs = bonusPayoutCount * bonusPerPayout;
const shipmentTotalCogs = shipmentCogs + premiumMissionCogs + shipmentBonusCogs;
// Includes the +10 shipment bonuses on leaderboard payouts; add only their base
// rewards below, so those eight bonuses cannot be counted twice.
const cogsBeforeLeaderboard = milestoneCogs + shipmentTotalCogs + tideCogs + freeOfferCogs;
const crate = event.crates.find(crate => crate.number === 29)!;
const minimumLeaderboardCogs = crate.totalCost - cogsBeforeLeaderboard;
const leaderboardScenarios = [
  { rank: 5000, dailyCogs: 23, finalCogs: 184 },
  { rank: 2500, dailyCogs: 24, finalCogs: 192 },
].map(scenario => {
  const leaderboardCogs = dailyLeaderboardPayouts * scenario.dailyCogs + scenario.finalCogs;
  const totalCogs = cogsBeforeLeaderboard + leaderboardCogs;
  const crate = event.crates.filter(crate => crate.totalCost <= totalCogs).at(-1)!;
  return { ...scenario, leaderboardCogs, totalCogs, crate, remainingCogs: totalCogs - crate.totalCost };
});
const themeScenario = leaderboardScenarios[1];
const books = [
  { key: 'xp-epic' as const, label: 'Epic XP books', perAttempt: 5, wave: 6 },
  { key: 'xp-legendary' as const, label: 'Legendary XP books', perAttempt: 3, wave: 11 },
  { key: 'xp-mythic' as const, label: 'Mythic XP books', perAttempt: 1, wave: 13 },
].map(book => ({ ...book, total: attempts * book.perAttempt }));

export const rewardPlan = { attempts, clearedWave, pointsPerAttempt, missionPoints, eventPoints,
  milestoneCogs, premiumMissionCogs, shipmentCogs, bonusPerPayout, bonusSources,
  bonusPayoutCount, shipmentBonusCogs, shipmentTotalCogs, freeOfferCogs, tideCogs,
  cogsBeforeLeaderboard, minimumLeaderboardCogs, dailyLeaderboardPayouts,
  leaderboardScenarios, themeScenario, crate, books };
