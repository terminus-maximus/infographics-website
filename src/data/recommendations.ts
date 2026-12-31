import { discoveryGraphics, type Graphic } from "./graphics";
import { currentGuildRaidSeason } from "./guildRaid";

export const normalizeRecommendationPath = (value: string): string => {
  const pathname = value.split(/[?#]/, 1)[0] || "/";
  const withLeadingSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return withLeadingSlash === "/" ? "/" : withLeadingSlash.replace(/\/+$/, "");
};

const ceRoutes = discoveryGraphics.filter(graphic => graphic.category === "ce-guides").map(graphic => graphic.href);
const lreRoutes = discoveryGraphics.filter(graphic => graphic.category === "legendary").map(graphic => graphic.href);

const campaignCompanions = ["/beginner-guide", "/elite-campaigns", "/campaigns"];
const campaignRoutes = [
  "/campaigns/indomitus",
  "/campaigns/indomitus-mirror",
  "/campaigns/fall-of-cadia",
  "/campaigns/fall-of-cadia-mirror",
  "/campaigns/octarius",
  "/campaigns/octarius-mirror",
  "/campaigns/saim-hann",
  "/campaigns/saim-hann-mirror",
];

const guildRaidRoutes = {
  currentSeason: currentGuildRaidSeason.href,
  bossMeta: "/guild-raid/boss-meta",
  replayLibrary: "/replay-library",
  archive: "/guild-raid/archive",
};

export const relatedGuideRoutes: Record<string, string[]> = Object.fromEntries([
  ...lreRoutes.map(route => [route, lreRoutes.filter(companion => companion !== route)]),
  ...ceRoutes.map(route => [route, ["/campaign-event", ...ceRoutes.filter(companion => companion !== route)]]),
  ["/beginner-guide", ["/campaigns", ...campaignRoutes]],
  ["/elite-campaigns", ["/campaigns", ...campaignRoutes]],
  ...campaignRoutes.map((route) => [route, campaignCompanions]),
  [guildRaidRoutes.currentSeason, [guildRaidRoutes.bossMeta, guildRaidRoutes.replayLibrary, guildRaidRoutes.archive]],
  [guildRaidRoutes.bossMeta, [guildRaidRoutes.currentSeason, guildRaidRoutes.replayLibrary, guildRaidRoutes.archive]],
  [guildRaidRoutes.replayLibrary, [guildRaidRoutes.currentSeason, guildRaidRoutes.bossMeta, guildRaidRoutes.archive]],
  [guildRaidRoutes.archive, [guildRaidRoutes.currentSeason, guildRaidRoutes.bossMeta, guildRaidRoutes.replayLibrary]],
].map(([route, companions]) => [
  normalizeRecommendationPath(route as string),
  (companions as string[]).map(normalizeRecommendationPath),
]));

const catalogByRoute = new Map(
  discoveryGraphics.map((graphic) => [normalizeRecommendationPath(graphic.href), graphic]),
);

export const recommendationCatalog: Graphic[] = discoveryGraphics.filter(
  (graphic) => graphic.recommendationImage.toLowerCase().endsWith(".webp"),
);

export const getRelatedGuides = (pathname: string): Graphic[] => {
  const route = normalizeRecommendationPath(pathname);
  const routes = relatedGuideRoutes[route] || (/^\/guild-raid\/s\d+$/.test(route)
    ? [guildRaidRoutes.bossMeta, guildRaidRoutes.replayLibrary, guildRaidRoutes.archive]
    : []);
  const guides = routes.map((route) => catalogByRoute.get(route)).filter(Boolean) as Graphic[];

  return guides;
};

export const getMoreToExploreCandidates = (
  pathname: string,
  relatedGuides: readonly Pick<Graphic, 'href'>[],
): Graphic[] => {
  const excludedRoutes = new Set([
    normalizeRecommendationPath(pathname),
    ...relatedGuides.map((guide) => normalizeRecommendationPath(guide.href)),
  ]);

  return recommendationCatalog.filter(
    (graphic) => !excludedRoutes.has(normalizeRecommendationPath(graphic.href)),
  );
};
