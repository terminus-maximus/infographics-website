// Input for the editable Overall Raid Meta slide. Recalculate the Situational
// scopes from the same public replay data as the guides. Artwork is a snapshot.
import { readFileSync } from 'node:fs';
import { damageLineups } from '../src/lib/raidDamage.ts';
import { buildGuides, mapNumber, raidRoleNames } from '../src/lib/raidTeams.ts';
import { createReplayLibraryData } from '../src/lib/replayLibrary.ts';
import { createReplayHeroOrder } from '../src/lib/replayHeroOrder.ts';

const read = name => JSON.parse(readFileSync(new URL('../src/data/' + name, import.meta.url)));
const library = name => read('replay-library/' + name);
const audit = read('BossMeta_Scoring.json');
const videos = library(library('replay-library-export-manifest.json').replays_filename);
const { replays } = createReplayLibraryData(
  [...videos, ...library('raidman-replays.json')], library('bosses.json'), library('characters.json'),
  library('maps_directory.json'), library('team_templates.json'), createReplayHeroOrder(videos)
);
const rows = buildGuides(audit, replays);
for (const [boss, picks] of Object.entries(audit.picks)) {
  if (!Object.values(picks).some(p => p?.window_days === audit.policy.evidence_window_days)) continue;
  for (const {team, role, label, lineup, limits} of damageLineups(audit, boss, rows)) {
    const average = (Math.round(lineup.average_damage / 10000) / 100).toFixed(2) + 'M';
    const scope = limits.map(f => f.tier + ' map ' + mapNumber(f.map)).join(', ');
    const status = role ? raidRoleNames[role] : scope ? raidRoleNames.VIABLE + ' · ' + scope : label;
    console.log([audit.anchor, boss, team, status, average, lineup.n, lineup.identity].join('\t'));
  }
}
