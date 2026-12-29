import { waves } from './waves.ts';
import { encounters } from './encounters.ts';
import { bossDrills } from './bosses.ts';
import { defences } from './war.ts';
import { decisions } from './decisions.ts';
import { reactions } from './reactions.ts';
import { teamDrills } from './teams.ts';
import { tactics } from './tactics.ts';
import { roleMaps } from './roles.ts';
import { routeDrills } from './routes.ts';
import { campaignDrills } from './campaigns.ts';
import { machineDrills } from './machines.ts';

export const drills = [
  ...decisions,
  ...reactions,
  ...tactics,
  ...teamDrills,
  ...campaignDrills,
  ...bossDrills,
  ...encounters,
  ...waves,
  ...defences,
  ...machineDrills,
  ...roleMaps,
  ...routeDrills,
];

// Rotate the screen-reader descriptions along with the choice letters on replay.
for (const drill of drills) drill.lesson.lettered = true;
