import replayRows from '../data/replay-library/PgC5E7jYNBPh8SoE9CGtXMH.json';
import raidmanRows from '../data/replay-library/raidman-replays.json';
import bossRows from '../data/replay-library/bosses.json';
import characterRows from '../data/replay-library/characters.json';
import mapRows from '../data/replay-library/maps_directory.json';
import teamTemplateRows from '../data/replay-library/team_templates.json';
import { createReplayLibraryData } from './replayLibrary';

export const replayLibraryData = createReplayLibraryData(
  [...replayRows, ...raidmanRows], bossRows, characterRows, mapRows, teamTemplateRows
);
