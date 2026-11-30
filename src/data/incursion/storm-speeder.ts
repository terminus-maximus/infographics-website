import type { IncursionGuide } from "./types";
import { incursionTierRewards } from "./game-rules";
import { summonCore, meleeCore, hybridCore, chaosRules, chaosReferences, chaosRelated } from "./chaos";

const discussion = "https://www.reddit.com/r/WH40KTacticus/comments/1rka792/are_hail_strike_da_overpowered/";

export const stormSpeederGuide: IncursionGuide = {
  slug: "storm-speeder", machine: "Storm Speeder", alliance: "Chaos",
  portrait: "/images/machines/portraits/darkaStormSpeeder.webp",
  title: "Storm Speeder Incursion Unlock Guide",
  seoTitle: "Storm Speeder Incursion Unlock Guide | Tacticus | Terminus Maximus",
  description: "Chaos team cores for the Storm Speeder Incursion, with Infiltrate priorities, overwatch and Hellblaster tactics, player-reported teams and shard rewards.",
  subtitle: "Chaos teams against Dark Angels, based on player reports and the track’s enemy rules.",
  updatedAt: "2026-11-29", draft: true,
  overview: {
    headline: "Get past Overwatch. Have a plan for the plasma.",
    text: "Start with Rotbone, Abraxas and Yazaghor, then add Archimatos and Ahriman. Give Infiltrate to the hero who needs to cross Overwatch to set up summons. It gets them into position, but they still need to survive the enemy turn. If your Khârn team is stronger, there’s also a reported Legendary I clear with melee, summons and shields.",
    principles: [
      { title: "Know which gun you’re facing", text: "Infiltrators have Overwatch. Hellblasters have range-three plasma, Heavy Weapon and Final Justice. Getting past Overwatch won’t stop a Hellblaster shooting when it dies." },
      { title: "Protect the setup hero", text: "Use Infiltrate on whoever must cross Overwatch. Once they arrive, use summons, cover or shields to help them survive the enemy turn." },
      { title: "Keep a flexible fifth", text: "Ahriman adds to the psychic combo, Wrask gives shields and Corrodius helps a slow team move. Bring the one that solves your problem on the map." },
    ],
  },
  strategies: [
    {
      id: "summoner", name: "Summoner", tag: "Player-reported starting point", recommended: true,
      fit: "Start here if you already use Abraxas and Yazaghor together.",
      core: summonCore, coreSummary: "Rotbone + Abraxas + Yazaghor",
      flex: ["blackPossession", "thousAhriman", "deathBlightbringer", "worldTerminator"],
      flexSummary: "Start with Archimatos + Ahriman. Swap a flex hero for Corrodius if movement is the problem, or Wrask if the team needs shields while it sets up.",
      principle: "Get the summons out before the enemy shoots.",
      explanation: "Give Infiltrate to whoever needs to cross Overwatch, often Yazaghor. Get Abraxas’s summons out before exposing the rest of your team, then use Archimatos to add more bodies. Keep Rotbone close enough to heal without leaving him in range of several plasma shots.",
      evidence: "Several players report using Abraxas / Yazaghor / Archimatos / Ahriman / Rotbone, with different Infiltrate picks. Those written accounts support this starting team; a full video clear hasn’t been reviewed for this draft.",
      caveat: "Infiltrate only stops that character triggering Overwatch. It gives no damage reduction, doesn’t protect teammates and won’t save a bad position on the enemy turn.",
    },
    {
      id: "melee-sustain", name: "Melee / Sustain", tag: "Reported Legendary I clear",
      fit: "Use this if Khârn, Rotbone and your shielding are already built.",
      core: meleeCore, coreSummary: "Rotbone + Maladus + Khârn",
      flex: ["blackPossession", "worldTerminator"],
      flexSummary: "Archimatos + Wrask complete the five in the Legendary I report. Their summons and shields help the melee heroes close the distance.",
      principle: "Keep the team protected while it advances.",
      explanation: "Let Maladus and summons take the approach. Shield exposed allies with Wrask and heal with Rotbone. Check the return fire before sending Khârn in: Infiltrate can get him past Overwatch, but he still has to survive the next turn. Watch his friendly fire too.",
      evidence: "Rendogog reports completing the Legendary I branches over two runs with Khârn / Archimatos / Maladus / Rotbone / Wrask and no losses. It’s one written account; the clears and build haven’t been visually checked for this draft.",
      caveat: "Another player reports losing an Infiltrate Khârn after pushing him too far forward. Check firing lanes and Hellblaster death shots even when your melee carry is strong.",
    },
    {
      id: "summons-sustain", name: "Summons / Sustain", tag: "Inferred alternative",
      fit: "An option to try without Ahriman or Khârn.",
      core: hybridCore, coreSummary: "Rotbone + Maladus + Abraxas + Archimatos",
      featuredFlex: { id: "worldTerminator", label: "Leading fifth · shields" },
      flex: ["thousTzaangor", "thousTerminator"],
      flexSummary: "Start with Wrask for shields. Swap him for Yazaghor to strengthen Abraxas’s opening, or try Toth if he’s already built and you need another character who can take hits. You have one fifth slot; change a core hero if you need more room.",
      principle: "Let summons take the fire.",
      explanation: "Use Abraxas and Archimatos to draw attacks onto summons while Maladus holds the front. Heal when you get a safe turn and shield exposed heroes with Wrask. This adapts the Biovore hybrid to Dark Angel guns. The extra NPC here is a Plague Marine, so don’t expect Biovore’s Havocs to do the damage.",
      evidence: "This exact five is a suggestion based on the Biovore team and Storm Speeder reports about summons, healing and shields. A separate psychic team with Toth and no Rotbone is reported at Uncommon II only; it doesn’t prove the same approach works at high tiers.",
      caveat: "Without Rotbone, stick to tiers your team can survive across several fights. Toth keeps himself going and Wrask gives shields, but neither heals the whole team.",
    },
  ],
  powerUps: {
    introduction: "Storm Speeder offers Infiltrate, Extra Hits, Lifesteal, Resurrection and a Plague Marine summon. First get your team into a position it can survive, then add the damage or healing it needs.",
    comparisonLabel: "Compare the Storm Speeder power-ups",
    approaches: [
      { strategyId: "summoner", heading: "Summoner", focus: "Infiltrate, then Extra Hits",
        text: "Players report giving Infiltrate to Yazaghor, Abraxas or Ahriman. Pick whoever needs to cross Overwatch on the next map. Extra Hits on Archimatos is another reported choice once you can get him into position.",
        link: { label: "Read the summon-team reports", url: discussion } },
      { strategyId: "melee-sustain", heading: "Melee / Sustain", focus: "Infiltrate and Lifesteal on the attacker",
        text: "Players report both on Khârn. Infiltrate gets him past Overwatch and Lifesteal helps him recover by attacking, but neither makes several plasma shots safe. Extra Hits only pays off if he survives to attack again.",
        link: { label: "Read the melee reports", url: discussion } },
      { strategyId: "summons-sustain", heading: "Summons / Sustain", focus: "Plague Marine support + recovery",
        text: "A Plague Marine gives the enemy another body to attack while you advance. If a key hero dies, check whether the route offers Resurrection before taking another damage upgrade." },
    ],
    notes: [
      { name: "Infiltrate", text: "Prevents the selected character from triggering Overwatch. It does not stop ordinary attacks, Hellblaster Final Justice or damage to the rest of your roster." },
      { name: "Extra Hits", text: "Adds two hits to one character’s normal attacks. Archimatos is a reported recipient; this does not automatically grant two extra hits to his Bloodletters." },
      { name: "Lifesteal", text: "Give it to someone who attacks and takes damage. They still have to survive until their next attack to get the healing." },
      { name: "Plague Marine", text: "Storm Speeder’s extra allied NPC is a Plague Marine. Use it to help draw attacks away from your characters; this track doesn’t offer Biovore’s Havocs." },
      { name: "Resurrection", text: "Brings back one selected fallen character. Check which branch offers it; don’t plan around a resurrection you can’t reach." },
    ],
  },
  rules: [
    ...chaosRules,
    { title: "Read the firing lanes before attacking", text: "Infiltrators fire Overwatch when you move into it. Hellblasters shoot exposed characters and can fire through Final Justice when killed. Check traits and range before moving or taking the kill." },
    { title: "Protect the back line from Deathwing Knights", text: "Deathwing Knights have Teleport Strike and Terminator Armour. Keep your back line protected. When you can, use a disposable attack to work through the armour before spending your strongest attack." },
  ],
  stageTips: {
    introduction: "These tips use the Tier 12 and Tier 14 enemy lists from production 1.44.88. They’re suggested responses to those enemies, rather than openings checked in a replay.",
    caveat: "These high-tier maps allow five characters. Lower tiers have different enemy mixes, so check the map, traits and starting positions before moving.",
    stages: [
      { stage: 3, title: "Azrael and Storm Speeder support", highlighted: true, advice: "Check Azrael’s support effects before crossing the firing lanes. Infiltrators and Hellblasters join him with Storm Speeder support. Get summons in front without leaving Rotbone open to ranged attacks." },
      { stage: 5, title: "Infiltrators and Deathwing Knights", advice: "Plan your way past Overwatch, then check where the Deathwing Knights can reach with Teleport Strike. Use a disposable attack to work through Terminator Armour before your main damage dealer attacks." },
      { stage: 6, title: "A field of Hellblasters", highlighted: true, advice: "Every high-tier enemy here is a Hellblaster. Check range-three plasma and who can take the Final Justice shot when you kill one. Infiltrate won’t solve either problem." },
      { stage: 8, title: "Forcas and Deathwing Knights", advice: "Keep summons between your characters and the Deathwing Knights. Forcas and Infiltrators join them; check Forcas’s abilities before treating this as another map of stationary guns." },
      { stage: 9, title: "Sarquael and concentrated plasma", highlighted: true, advice: "Don’t finish the summon setup with several characters in range of Sarquael and the Hellblasters. They also have MoW support. Infiltrate gets past Overwatch, but you need positioning and protection against this plasma." },
      { stage: 15, title: "Asmodai and a mixed finale", highlighted: true, advice: "Keep healing available and summons in front. Asmodai, Infiltrators, Hellblasters and Deathwing Knights bring three problems at once: Overwatch as you move, Final Justice when you kill, and melee attacks on the back line. Check all three before committing, with Storm Speeder support still in play." },
    ],
  },
  tierRewards: incursionTierRewards("darkaStormSpeeder"),
  relatedGuides: chaosRelated.filter(link => !link.url.includes("/storm-speeder/")),
  research: {
    summary: "These teams draw on written Storm Speeder reports and the other Chaos Incursion guides. Enemy traits, deployment limits and power-ups were checked against production 1.44.88. No Storm Speeder clear video was newly reviewed for this draft.",
    findings: [
      "Several players recommend summons and Infiltrate on the hero who sets them up. Their teams overlap, but they don’t all use the same five.",
      "The clearest tier-specific melee report is Legendary I with Khârn / Archimatos / Maladus / Rotbone / Wrask.",
      "The Toth / Thousand Sons report without Rotbone is at Uncommon II. It doesn’t establish a Legendary or Mythic clear.",
    ],
    creators: [],
    reportsIntroduction: "These are written player accounts from the linked discussion. Their teams, tiers and outcomes are self-reported.",
    reports: [
      { title: "Summons after Infiltrate", text: "TurboSnackage describes using Wrask and Angrax for the early approach, then moving to Archimatos / Abraxas / Yazaghor / Ahriman / Rotbone after gaining Infiltrate. Other players favour Infiltrate on Yazaghor or Abraxas and Extra Hits on Archimatos.", link: { label: "Read the summon discussion", url: discussion } },
      { title: "Legendary I melee and shields", text: "Rendogog reports clearing both branches over two Legendary I runs with Khârn / Archimatos / Maladus / Rotbone / Wrask and no losses. Their listed build describes that account, not a tested minimum.", link: { label: "Read the Legendary I report", url: discussion } },
      { title: "Lower-tier alternative", text: "Synicull reports clearing Uncommon II with Archimatos / Abraxas / Toth / Yazaghor / Ahriman after switching away from melee. It’s a lower-tier option without Rotbone; the report doesn’t show how far it can go.", link: { label: "Read the Uncommon II report", url: discussion } },
    ],
    references: [...chaosReferences, { label: "Tactifuchs: NPC overview · additional viewing, not a reviewed clear", url: "https://www.youtube.com/watch?v=_JRHrfcwy78&t=132s" }],
    limitations: "Checked November 29, 2026. The reports come from a launch-era discussion; exact post dates weren’t recovered. Rules and rewards use the stored production 1.44.88 data. The suggested swaps and battle tips haven’t been tested here, and no minimum builds or guaranteed clears are established.",
  },
};
