// The last Mythic encounter on each historical guide's original sheet.
// New-format guides read the encounter from the guide itself.
export const historicalRaidBoss: Record<string,string> = {
  '97': 'Dorn', '98': 'Avatar', '99': 'Magnus', '100': 'Cawl', '101': 'Mortarion',
  '102': 'Avatar', '103': 'Szarekh', '104': 'Ghaz', '105': 'Magnus', '106': 'Mortarion',
  '107': 'Mortarion', '108': 'Riptide', '109': 'Lion', '110': 'Cawl', '111': 'Magnus',
  '112': 'Ghaz', '113': 'Magnus',
};

const framing = (figure: string, scene: string, x: number, y: number, scale: number, phone: number) => ({
  figure,
  scene,
  framing: `--art-x:${x}%;--art-y:${y}%;--art-h:${scale}%;--art-phone:${phone}%;--art-mobile-left:79%;--art-mobile-top:36%`,
});
const bosses:Record<string,ReturnType<typeof framing>> = {
  Avatar: framing('raids/avatar','fire',61,32,202,159),
  Cawl: framing('cawl','worlds/forge',45,39,199,161),
  Dorn: framing('tank','city',48,40,143,115),
  Ghaz: framing('raids/ghaz','ork',53,44,149,120),
  Lion: framing('raids/lion','worlds/abbey',55,21,187,144),
  Magnus: framing('magnus','worlds/rift',50,43,201,157),
  Mortarion: framing('raids/mortarion','worlds/plague',55,39,196,148),
  Riptide: framing('raids/riptide','worlds/perimeter',50,24,147,119),
  Szarekh: framing('raids/king','green',64,42,212,170),
  Tyrant: framing('raids/tyrant','worlds/swarm',51,52,160,130),
};

// Missing art uses a neutral scene. Never imply an unconfirmed encounter.
export function raidArt(boss?: string) {
  return bosses[boss ?? ''] ?? { scene: 'orbit' };
}
