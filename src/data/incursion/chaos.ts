import type { IncursionCharacterId, IncursionGuide } from "./types";

// Shared foundations, not a claim that every Chaos track has the same meta.
export const summonCore: IncursionCharacterId[] = ["deathRotbone", "thousInfernalMaster", "thousTzaangor"];
export const meleeCore: IncursionCharacterId[] = ["deathRotbone", "deathBlightlord", "worldKharn"];
export const hybridCore: IncursionCharacterId[] = ["deathRotbone", "deathBlightlord", "thousInfernalMaster", "blackPossession"];
export const chaosRules: IncursionGuide["rules"] = [
  { title: "Keep the next battle in mind", text: "Health and casualties carry into the next fight. If the last enemy gives you a safe turn to heal, take it. You’ll want those characters alive for the rest of the route." },
  { title: "Use your actives every battle", text: "Actives refresh between battles. Use your summons to take hits and block attacks, and leave enough space for them to appear and attack." },
  { title: "Pick the heroes that fit the slots", text: "The core gives you a starting team; flex heroes fill the remaining slots. Bring the ones you’ve built and adjust to the battle’s deployment limit." },
  { title: "Respect the rarity cap", text: "Check the battle’s rarity cap. Mythic relic effects don’t work below Mythic, and the ranks shown in a higher-tier clear aren’t minimum requirements. A strong teammate won’t keep an exposed, underbuilt hero alive for you." },
];
export const chaosReferences = [
  { label: "Incursion rules", url: "https://tacticus.wiki.gg/wiki/Incursion" },
  { label: "Biovore team evidence", url: "/incursion-mow/biovore/#research" },
];
export const chaosRelated = [
  { label: "Incursion & Machine of War basics", url: "/incursion-mow/" },
  { label: "Biovore: shared Chaos foundations", url: "/incursion-mow/biovore/" },
  { label: "Reanimator Unlock Guide", url: "/incursion-mow/reanimator/" },
  { label: "Storm Speeder Unlock Guide", url: "/incursion-mow/storm-speeder/" },
  { label: "Boudicari Unlock Guide", url: "/incursion-mow/boudicari/" },
];
