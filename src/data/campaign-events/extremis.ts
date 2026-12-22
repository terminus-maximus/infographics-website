import { heroArt } from '../../lib/heroArt';
import { raidArt } from '../../lib/raidArt';
import type { campaignEventCatalog } from './catalog';

type Slug = typeof campaignEventCatalog[number]['slug'];
type PlanLink = {
  hero: string;
  target: 'lowest-seen' | 'tactics' | 'supports' | 'stage-rules' | 'replays';
  title: string;
  text: string;
};
export type EventOpening = {
  art: { scene: string; figure?: string; framing?: string };
  summary: string;
  plan: [PlanLink, PlanLink];
  farmHero: string;
  supportNote: string;
  alternateNote?: string;
};

function characterCover(id: string, scene: string, mobileLeft = 79) {
  const art = heroArt(id);
  return {
    ...art,
    scene,
    framing: `${art.framing};--art-mobile-left:${mobileLeft}%;--art-mobile-top:36%`,
  };
}

// The subject is the final opponent. Armageddon rewards Blood Angels shards but ends against Yarrick.
// The third shortcut uses the configured farm and chest data for the named reward hero.
export const eventOpenings: Record<Slug, EventOpening> = {
  admech: {
    art: raidArt('Cawl'),
    summary: 'Keep Maladus, Corrodius and Pestillian alive while Khârn takes on Cawl.',
    plan: [
      { hero: 'deathRotbone', target: 'lowest-seen', title: 'Hold the line with Rotbone',
        text: 'Put Maladus and Nauseous Rotbone in front. Keep Corrodius and Pestillian behind them.' },
      { hero: 'worldKharn', target: 'tactics', title: 'Take on Cawl with Khârn',
        text: 'Clear the lower group on E28 and E29. On E30, let Khârn go after the boss.' },
    ],
    farmHero: 'Vitruvius',
    supportNote: 'Each E30 build here uses Rotbone and Khârn.',
    alternateNote: 'Compare the same five heroes in a QA replay and a community recommendation.',
  },
  'blood-angels': {
    art: characterCover('astraYarrick', 'ork', 76),
    summary: 'Prepare your Orks for Yarrick on Armageddon. The E30 targets are provisional.',
    plan: [
      { hero: 'orksRuntherd', target: 'tactics', title: 'Unlock Extremis',
        text: 'Finish Normal and own Snotflogga, Tanksmasha and Zapspitta to start Extremis.' },
      { hero: 'orksNob', target: 'stage-rules', title: 'Plan for E23 and E26',
        text: 'Only the required trio can deploy on these stages. You can bring five heroes on E24.' },
    ],
    farmHero: 'Mephiston',
    supportNote: 'The infographic pairs Gulgortz with Gibbascrapz. Snappawrecka is also eligible. Support rankings await a clear.',
  },
  'dark-angels': {
    art: raidArt('Lion'),
    summary: 'Let the Lion’s forces close in before you send out your scarabs.',
    plan: [
      { hero: 'necroSpyder', target: 'stage-rules', title: 'Get the trio through E24',
        text: 'Aleph-Null, Imospekh and Thutmose fight alone here. Neither support can join them.' },
      { hero: 'necroDestroyer', target: 'tactics', title: 'Look for high ground',
        text: 'Use Imospekh’s active from high ground. With Makhotep, keep scarabs beside him for reactivation.' },
    ],
    farmHero: 'Azrael',
    supportNote: 'The community team uses Thothmek and Anuphet. The test server replay pairs Anuphet with Makhotep.',
    alternateNote: 'NoxTempest recorded this team on the test server before Anuphet’s rework. The replay shows ranks but no ability levels.',
  },
  'death-guard': {
    art: raidArt('Mortarion'),
    summary: 'Keep the Sisters near Isabella and save Helbrecht’s melee buff for Mortarion.',
    plan: [
      { hero: 'adeptHospitaller', target: 'tactics', title: 'Stay close to Isabella',
        text: 'On E25 and E26, the trio fights alone. Approach from the right and use Vindicta’s fire to control the path.' },
      { hero: 'templHelbrecht', target: 'replays', title: 'Time Helbrecht’s buff',
        text: 'Clear the opening enemies first. Buff the team before Isabella and Celestine attack Mortarion.' },
    ],
    farmHero: 'Typhus',
    supportNote: 'Celestine and Helbrecht feature in the current team. The replays also show Godswyl and Morvenn Vahl.',
    alternateNote: 'The previous Lowest Seen team appears first. Compare it with the other replays and the player report.',
  },
  sisters: {
    art: characterCover('adeptCelestine', 'worlds/chapel'),
    summary: 'Build Wrask’s shields early and protect Tarvakh as you fight your way to Celestine.',
    plan: [
      { hero: 'worldTerminator', target: 'lowest-seen', title: 'Use the opening kills',
        text: 'Build Wrask’s shields before trading hits. On E24, Wrask, Azkor and Tarvakh fight alone.' },
      { hero: 'blackPossession', target: 'tactics', title: 'Bring summons on E22',
        text: 'Let Archimatos and Khârn take the pressure off the trio. The E30 replay uses Abaddon instead of Archimatos.' },
    ],
    farmHero: 'Morvenn Vahl',
    supportNote: 'Pair Khârn with Archimatos for summons or see how Abaddon builds his damage buff in the QA replay.',
    alternateNote: 'This QA replay uses Abaddon with Khârn. The creator reported the ability levels and the opening depends on early kills.',
  },
  tau: {
    art: { ...raidArt('Riptide'), scene: 'worlds/uprising' },
    summary: 'Keep Xybia and Neurothrope safe as you stack Neuroparasite on the Riptide.',
    plan: [
      { hero: 'genesBiophagus', target: 'tactics', title: 'Buff Judh before he moves',
        text: 'On E6, buff Judh with Hollan. Send hybrids into overwatch before using Judh’s active.' },
      { hero: 'tyranNeurothrope', target: 'lowest-seen', title: 'Keep Neurothrope safe',
        text: 'Build Neuroparasite stacks on E30. The earlier E24 replay uses Winged Prime and earns one medal.' },
    ],
    farmHero: 'Shadowsun',
    supportNote: 'Isaak and Neurothrope support the E30 team. Winged Prime appears in the one-medal E24 replay.',
    alternateNote: 'The community recommendation uses the same support pair as the E30 QA replay, with different investments.',
  },
  tyranids: {
    art: raidArt('Tyrant'),
    summary: 'Keep the trio in healing range while Dante and Mephiston take on the Hive Tyrant.',
    plan: [
      { hero: 'ultraApothecary', target: 'lowest-seen', title: 'Stay in healing range',
        text: 'Keep Bellator and Titus close enough for Incisus to heal them. Use Bellator’s summons in the final fight.' },
      { hero: 'bloodDante', target: 'supports', title: 'Stay mobile with Dante',
        text: 'Pair Dante with Mephiston for the final battle. The E24 replay pairs Dante with Calgar.' },
    ],
    farmHero: 'Deathleaper',
    supportNote: 'The reported team uses Dante and Mephiston. Calgar and Lucien also appear together in an E30 report.',
    alternateNote: 'Caoryn’s earlier team appears first, followed by two player reports and a six-hero community support pool.',
  },
};
