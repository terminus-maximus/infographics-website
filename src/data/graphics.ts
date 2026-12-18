import { thumbnailUrl } from '../lib/imageMetadata';
import { campaignEventCatalog } from "./campaign-events/catalog";
import eventData from "./campaign-events/guides.json";
import { currentGuildRaidSeason } from "./guildRaid";
import { nextGuildRaidSeason } from "./nextGuildRaidSeason";
import characterSource from "./campaigns/characters.json";
import requiredRecommendations from "./campaigns/required-recs.json";
import guildWars from "./guild-wars/editorial.json";
import guildWarsDefend from "./guild-wars/defend-editorial.json";
import { incursionGuides } from "./incursion";
import { allNewsArticles } from "./news";
import { skillAcademy } from "./skillAcademy";

export interface RequiredHeroIcon {
  name: string;
  portrait: string;
}

export type ContentLifecycle = "active" | "retired";

export interface Graphic {
  title: string;
  href: string;
  description: string;
  image: string;
  thumbnail: string;
  recommendationImage: string;
  category: string;
  lifecycle: ContentLifecycle;
  requiredHeroes?: RequiredHeroIcon[];
}

const characters = Object.values(characterSource.characters);

const getRequiredHeroes = (campaignUrl: string): RequiredHeroIcon[] =>
  requiredRecommendations
    .filter((recommendation) => recommendation.URL === campaignUrl)
    .map((recommendation) => {
      const character = characters.find(
        (candidate) => candidate.shortName === recommendation.terminus_name,
      );

      if (!character) {
        throw new Error(
          `Missing character portrait for required hero ${recommendation.terminus_name}`,
        );
      }

      return {
        name: character.name,
        portrait: `/images/heroes/${character.portrait}`,
      };
    });

type GraphicDefinition = Omit<Graphic, "recommendationImage" | "lifecycle"> & {
  recommendationImage?: string;
  lifecycle?: ContentLifecycle;
};

const graphicDefinitions: GraphicDefinition[] = [
    ...allNewsArticles.map(article => ({
      title: article.title,
      href: article.href,
      description: article.description,
      image: article.image,
      thumbnail: article.thumbnail,
      category: "news",
      lifecycle: article.lifecycle,
    })),
    ...campaignEventCatalog.map(event => ({
      title: `${event.name} CE`,
      href: `/campaign-event/${event.slug}/`,
      description: event.description,
      image: `/images/ce-${event.slug}.png`,
      thumbnail: `/images/thumbnails/ce-${event.slug}-thumb.png`,
      category: "ce-guides",
      requiredHeroes: eventData.events.find(guide => guide.slug === event.slug)!.requiredHeroIds.map(id => {
        const hero = (eventData.characters as Record<string, RequiredHeroIcon>)[id];
        return { name: hero.name, portrait: hero.portrait };
      }),
    })),
    {
      title: "Beginner Guide",
      href: "/beginner-guide",
      description: "Learn the game modes, build your Indomitus team and earn three medals.",
      image: "/images/beginner-guide.png",
      thumbnail: "/images/thumbnails/beginner-guide-thumb.png",
      category: "start"
    },
    {
      ...skillAcademy,
      thumbnail: skillAcademy.image,
      recommendationImage: skillAcademy.image,
      category: "start"
    },
    {
      title: "Campaign Investments",
      href: "/elite-campaigns",
      description: "Normal and Elite rank targets and support heroes for all eight campaigns.",
      image: "/images/elite-campaigns.png",
      thumbnail: "/images/thumbnails/elite-campaigns-thumb.png",
      category: "start"
    },
    {
      title: "Indomitus Campaign Guide",
      href: "/campaigns/indomitus/",
      description: "Stage-by-stage Indomitus teams, character ranks, and replay evidence.",
      image: "/images/indomitus.png",
      thumbnail: "/images/thumbnails/indomitus-thumb.png",
      category: "campaign",
      requiredHeroes: getRequiredHeroes("/campaigns/indomitus")
    },
    {
      title: "Indomitus Mirror Guide",
      href: "/campaigns/indomitus-mirror/",
      description: "Necron teams, investment targets, difficult stages, and replay evidence for Indomitus Mirror.",
      image: "/images/indomitus-mirror.png",
      thumbnail: "/images/thumbnails/indomitus-mirror-thumb.png",
      category: "campaign",
      requiredHeroes: getRequiredHeroes("/campaigns/indomitus-mirror")
    },
    {
      title: "Explore All Campaign Guides",
      href: "/campaigns/",
      description: "Indomitus, Fall of Cadia, Octarius, and Saim-Hann. Normal, Elite, and Mirror.",
      image: "/images/CampaignGuideBanner.png",
      thumbnail: "/images/thumbnails/CampaignGuideBanner-thumb.png",
      category: "campaign"
    },
    {
      title: "Fall of Cadia Campaign Guide",
      href: "/campaigns/fall-of-cadia/",
      description: "Chaos teams, investment targets, difficult stages, and replay evidence for Fall of Cadia.",
      image: "/images/fall-of-cadia.png",
      thumbnail: "/images/thumbnails/fall-of-cadia-thumb.png",
      category: "campaign",
      requiredHeroes: getRequiredHeroes("/campaigns/fall-of-cadia")
    },
    {
      title: "Fall of Cadia Mirror Guide",
      href: "/campaigns/fall-of-cadia-mirror/",
      description: "Imperial teams, investment targets, difficult stages, and replay evidence for Fall of Cadia Mirror.",
      image: "/images/fall-of-cadia-mirror.png",
      thumbnail: "/images/thumbnails/fall-of-cadia-mirror-thumb.png",
      category: "campaign",
      requiredHeroes: getRequiredHeroes("/campaigns/fall-of-cadia-mirror")
    },
    {
      title: "Octarius Campaign Guide",
      href: "/campaigns/octarius/",
      description: "Ork teams, investment targets, difficult stages, and replay evidence for Octarius.",
      image: "/images/octarius.png",
      thumbnail: "/images/thumbnails/octarius-thumb.png",
      category: "campaign",
      requiredHeroes: getRequiredHeroes("/campaigns/octarius")
    },
    {
      title: "Octarius Mirror Guide",
      href: "/campaigns/octarius-mirror/",
      description: "Imperial teams, investment targets, difficult stages, and replay evidence for Octarius Mirror.",
      image: "/images/octarius-mirror.png",
      thumbnail: "/images/thumbnails/octarius-mirror-thumb.png",
      category: "campaign",
      requiredHeroes: getRequiredHeroes("/campaigns/octarius-mirror")
    },
    {
      title: "Saim-Hann Campaign Guide",
      href: "/campaigns/saim-hann/",
      description: "Aeldari teams, investment targets, difficult stages, and replay evidence for Saim-Hann.",
      image: "/images/saim-hann.png",
      thumbnail: "/images/thumbnails/saim-hann-thumb.png",
      category: "campaign",
      requiredHeroes: getRequiredHeroes("/campaigns/saim-hann")
    },
    {
      title: "Saim-Hann Mirror Guide",
      href: "/campaigns/saim-hann-mirror/",
      description: "Chaos teams, investment targets, difficult stages, and replay evidence for Saim-Hann Mirror.",
      image: "/images/saim-hann-mirror.png",
      thumbnail: "/images/thumbnails/saim-hann-mirror-thumb.png",
      category: "campaign",
      requiredHeroes: getRequiredHeroes("/campaigns/saim-hann-mirror")
    },
    {
      title: "Current Season",
      href: currentGuildRaidSeason.href,
      description: currentGuildRaidSeason.description,
      image: currentGuildRaidSeason.image,
      thumbnail: currentGuildRaidSeason.thumbnail,
      category: "raid"
    },
    {
      title: nextGuildRaidSeason.title,
      href: nextGuildRaidSeason.href,
      description: nextGuildRaidSeason.description,
      image: nextGuildRaidSeason.image,
      thumbnail: nextGuildRaidSeason.thumbnail,
      category: "raid",
    },
    {
      title: "Boss Meta Guide",
      description: "Meta and alternate teams for every Guild Raid boss, backed by replay research.",
      href: "/guild-raid/boss-meta/",
      image: "/images/boss-meta.png",
      thumbnail: "/images/thumbnails/boss-meta-thumb.png",
      category: "raid"
    },
    {
      title: guildWars.title,
      href: "/guild-wars/attack/",
      description: guildWars.cardDescription,
      image: guildWars.infographic.png,
      thumbnail: guildWars.infographic.thumbnail,
      category: "guild-war"
    },
    {
      title: guildWarsDefend.title,
      href: "/guild-wars/defend/",
      description: guildWarsDefend.cardDescription,
      image: guildWarsDefend.infographic.png,
      thumbnail: guildWarsDefend.infographic.thumbnail,
      category: "guild-war"
    },
    {
      title: "Hero Guides",
      href: "/heroes/",
      description: "Rankings for every Tacticus character",
      image: "/images/HeroGuideLogo.png",
      thumbnail: "/images/thumbnails/HeroGuideLogo-thumb.png",
      category: "heroes"
    },
    {
      title: "Top 10 Heroes",
      href: "/heroes/top-10/",
      description: "The best Tacticus heroes, ranked each month.",
      image: "/images/top-10.png",
      thumbnail: "/images/thumbnails/top-10-thumb.webp",
      category: "heroes"
    },
    {
      title: "Replay Library",
      href: "/replay-library",
      description: "Web exclusive feature! Search replays by Boss, Map, Team, or even specific Heroes",
      image: "/images/ReplayLibraryBanner.png",
      thumbnail: "/images/thumbnails/ReplayLibraryBanner-thumb.png",
      category: "raid"
    },
    {
      title: "Guild Raid Archive",
      href: "/guild-raid/archive",
      description: "Browse upcoming and past Guild Raid seasons and infographics.",
      image: currentGuildRaidSeason.image,
      thumbnail: "/images/thumbnails/guild-raid-s97-mythic-thumb.png",
      category: "raid"
    },
    {
      title: "Lysander LRE",
      href: "/lre/lysander",
      description: "Be ready for the First Captain on Dec 13",
      image: "/images/lysander-lre.png",
      thumbnail: "/images/thumbnails/lysander-lre-thumb.png",
      category: "legendary"
    },
    {
      title: "Farsight LRE",
      href: "/lre/farsight",
      description: "Be ready for the Tau Legendary on Jan 17",
      image: "/images/farsight-lre.png",
      thumbnail: "/images/thumbnails/lre-thumb.png",
      category: "legendary"
    },
    {
      title: "Uthar LRE",
      href: "/lre/uthar",
      description: "Be ready for the Votann Legendary on Feb 21",
      image: "/images/uthar-lre.png",
      thumbnail: "/images/thumbnails/uthar-lre-thumb.png",
      category: "legendary"
    },
    {
      title: "Fabius Bile LRE Guide",
      href: "/lre/fabius",
      description: "Be ready for his second event on March 28, 2027",
      image: "/images/fabius-lre.png",
      thumbnail: "/images/thumbnails/fabius-lre-thumb.png",
      category: "legendary"
    },
    {
      title: "Lucius LRE",
      href: "/lre/lucius",
      description: "Plan teams and requirements for the Lucius Legendary Release Event.",
      image: "/images/lucius-lre.png",
      thumbnail: "/images/thumbnails/lucius-lre-thumb.png",
      category: "legendary",
      lifecycle: "retired"
    },
    {
      title: "Campaign Event Guide",
      href: "/campaign-event",
      description: "Campaign routes, missions and required heroes",
      image: "/images/campaign-event.png",
      thumbnail: "/images/thumbnails/campaign-event-thumb.png",
      category: "event"
    },
    {
      title: "Reszan HRE Missions",
      href: "/hre/reszan/",
      description: "All 18 free missions, 14 days of Battle Pass tasks and Blue Star costs",
      image: "/images/hre-reszan.png",
      thumbnail: "/images/thumbnails/hre-reszan-thumb.png",
      category: "event"
    },
    {
      title: "Hero Release Events",
      href: "/hre",
      description: "Daily Oaths, crate rewards and the Daras mission archive",
      image: "/images/hre-reszan-dailies.png",
      thumbnail: "/images/thumbnails/hre-reszan-dailies-thumb.png",
      category: "event"
    },
    {
      title: "Incursion / MoW",
      href: "/incursion-mow",
      description: "Machine of War unlock guides and Incursion teams",
      image: "/images/incursion-mow.png",
      thumbnail: "/images/thumbnails/incursion-mow-thumb.png",
      category: "event"
    },
    ...incursionGuides.flatMap((guide) => {
      const infographic = guide.infographic;
      return infographic ? [{
        title: guide.title,
        href: `/incursion-mow/${guide.slug}`,
        description: guide.subtitle,
        image: infographic.fullSizeSrc,
        thumbnail: infographic.thumbnailSrc || infographic.src,
        category: "event",
      }] : [];
    }),
    {
      title: "About Me",
      href: "/about",
      description: "More about Terminus Maximus.",
      image: "/images/terminus-maximus.png",
      thumbnail: "/images/thumbnails/about-thumb.png",
      category: "about"
    },
    {
      title: "Whale Server",
      href: "/about/whale-server/",
      description: "Meet the Discord crew: Tacticus talk, big rosters, and whale banter.",
      image: "/images/whale-server/banner.webp",
      thumbnail: "/images/whale-server/card.webp",
      recommendationImage: "/images/whale-server/card.webp",
      category: "about"
    },
  ];

export const graphics: Graphic[] = graphicDefinitions.map((graphic) => ({
  ...graphic,
  lifecycle: graphic.lifecycle ?? "active",
  thumbnail: thumbnailUrl(graphic.thumbnail),
  recommendationImage: graphic.recommendationImage ?? graphic.image
    .replace(/^\/images\//, "/images/web/")
    .replace(/\.[^.]+$/, ".webp"),
}));

export const discoveryGraphics: Graphic[] = graphics.filter(
  (graphic) => graphic.lifecycle === "active",
);
