// Input for the editable Overall Raid Meta slide. Run after a replay refresh
// when preparing the next graphic. The published artwork stays a dated snapshot.
import { readFileSync } from 'node:fs';
import { damageLineups } from '../src/lib/raidDamage.ts';
const audit = JSON.parse(readFileSync(new URL('../src/data/BossMeta_Scoring.json', import.meta.url)));
for (const [boss, picks] of Object.entries(audit.picks)) {
  if (picks.META?.window_days !== audit.policy.evidence_window_days) continue;
  for (const {team, role, label, lineup} of damageLineups(audit, boss)) {
    const average = (Math.round(lineup.average_damage / 10000) / 100).toFixed(2) + 'M';
    console.log([audit.anchor, boss, team, role || label, average, lineup.n, lineup.identity].join('\t'));
  }
}
