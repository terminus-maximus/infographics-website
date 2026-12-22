export interface ArchiveSlot {
  tier: string;
  boss: string;
}

export interface RaidLineup {
  season: number;
  status: string;
  startDate: string;
  slots: ArchiveSlot[];
}

interface ReadyGuide {
  seasonNumber: number;
  startDate: string;
  href: string;
}

// The original public/images/guild-raid-s{season}-{mythic,legendary}.png sheets,
// transcribed left to right. These seasons predate the structured lineup files.
// Preserve repeated bosses in different slots. S97–106 had only two Mythics.
const sheets: [number, string[], string[]][] = [
  [97, ["Riptide", "Dorn"], ["Hive Tyrant", "Tervigon", "Riptide", "Dorn", "Screamer"]],
  [98, ["Ghaz", "Avatar"], ["Riptide", "Dorn", "Ghaz", "Avatar", "Cawl"]],
  [99, ["Mortarion", "Magnus"], ["Cawl", "Ghaz", "Avatar", "Magnus", "Szarekh"]],
  [100, ["Avatar", "Cawl"], ["Hive Tyrant", "Tervigon", "Screamer", "Dorn", "Ghaz"]],
  [101, ["Szarekh", "Mortarion"], ["Riptide", "Dorn", "Ghaz", "Avatar", "Magnus"]],
  [102, ["Dorn", "Avatar"], ["Dorn", "Riptide", "Screamer", "Ghaz", "Cawl"]],
  [103, ["Magnus", "Szarekh"], ["Screamer", "Dorn", "Riptide", "Lion", "Mortarion"]],
  [104, ["Cawl", "Ghaz"], ["Riptide", "Screamer", "Dorn", "Ghaz", "Avatar"]],
  [105, ["Mortarion", "Magnus"], ["Screamer", "Dorn", "Avatar", "Cawl", "Lion"]],
  [106, ["Lion", "Mortarion"], ["Dorn", "Avatar", "Ghaz", "Szarekh", "Magnus"]],
  [107, ["Szarekh", "Lion", "Mortarion"], ["Screamer", "Riptide", "Ghaz", "Avatar", "Cawl"]],
  [108, ["Screamer", "Dorn", "Riptide"], ["Riptide", "Screamer", "Hive Tyrant", "Tervigon", "Hive Tyrant"]],
  [109, ["Mortarion", "Szarekh", "Lion"], ["Hive Tyrant", "Dorn", "Screamer", "Cawl", "Ghaz"]],
  [110, ["Screamer", "Ghaz", "Cawl"], ["Screamer", "Tervigon", "Riptide", "Dorn", "Avatar"]],
  [111, ["Riptide", "Avatar", "Magnus"], ["Riptide", "Dorn", "Ghaz", "Cawl", "Lion"]],
  [112, ["Dorn", "Screamer", "Ghaz"], ["Dorn", "Screamer", "Ghaz", "Avatar", "Cawl"]],
  [113, ["Szarekh", "Lion", "Magnus"], ["Screamer", "Riptide", "Cawl", "Ghaz", "Mortarion"]],
];

const historical = sheets.map(([season, mythic, legendary]) => ({
  season,
  href: `/guild-raid/s${String(season).padStart(3, "0")}/`,
  sheet: true,
  slots: [
    ...mythic.map((boss, i) => ({ tier: "M" + (i + 1), boss })),
    ...legendary.map((boss, i) => ({ tier: "L" + (i + 1), boss })),
  ],
}));

// The website publication selector, not the game calendar or filtered result
// position, determines display order and the amount of gold on each guide.
export function buildRaidArchive(current: number, ready: ReadyGuide[], lineups: RaidLineup[]) {
  const guides = ready.map(({ seasonNumber: season, startDate, href }) => {
    const lineup = lineups.find((row) => row.season === season);
    if (!lineup || lineup.status !== "Ready" || lineup.startDate !== startDate) {
      throw new Error(`Missing or mismatched archive lineup for S${season}`);
    }
    return {
      season,
      href: href + "/",
      sheet: false,
      slots: lineup.slots.filter((slot) => /^[ML]/.test(slot.tier)),
    };
  });
  const rows = [...historical, ...guides].map(({ season, href, sheet, slots }) => {
    const distance = season - current;
    const status = distance < 0 ? "past" : distance === 0 ? "current" : distance === 1 ? "next" : "upcoming";
    const expected = [
      ...(sheet && season < 107 ? ["M1", "M2"] : ["M1", "M2", "M3"]),
      "L1",
      "L2",
      "L3",
      "L4",
      "L5",
    ];
    const encounters = expected.map((tier) => {
      const slot = slots.find((s) => s.tier === tier);
      if (!slot?.boss || slots.length !== expected.length)
        throw new Error(`Invalid archive lineup S${season} ${tier}`);
      const anchor = sheet ? (tier.startsWith("M") ? "mythic" : "legendary") : "boss-" + tier.toLowerCase();
      return { tier, boss: slot.boss, href: href + "#" + anchor };
    });
    return { season, href, sheet, status, gold: distance < 0 ? null : 0.62 ** distance, encounters };
  });
  if (!guides.some((g) => g.season === current) || new Set(rows.map((r) => r.season)).size !== rows.length) {
    throw new Error("Guild Raid archive requires one row per guide including the current season");
  }
  const active = rows.filter((r) => r.status !== "past").sort((a, b) => a.season - b.season);
  const past = rows.filter((r) => r.status === "past").sort((a, b) => b.season - a.season);
  return { rows: [...active, ...past], breakAt: active.length };
}
