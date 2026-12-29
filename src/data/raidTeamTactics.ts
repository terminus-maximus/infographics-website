import type { TeamName } from '../lib/raidTeams';

type Lesson = { title: string; text: string; video: string; link: string };
type Plan = {
  priority: string[]; starter: string[]; focus: string;
  reason: string; upgrade: string;
  lessons: Lesson[]; angle: string; search: string;
};
export const tactics: Record<TeamName, Plan> = {
  Laviscus: {
    priority: ['Boss', 'Aesoth', 'Vit', 'Dante', 'Atla', 'Kharn', 'Helb'],
    reason: 'Build Boss first to set up Laviscus’s final hit with Waaagh!',
    upgrade: 'Add Vitruvius third. He pairs with Boss on Rogal Dorn and Aesoth on Ghazghkull. Biovore works on both. That takes you from three bosses to five.',
    starter: ['Boss', 'Aesoth', 'm:Biovore', 'm:PBC'],
    focus: 'Save Laviscus’s normal attack for last',
    angle: 'Build around the final hit. Change the last two heroes to suit the boss.',
    search: 'Kariyan Trajann Lavi Gulgortz Aesoth Vitruvius Kharn burst',
    lessons: [
      {
        title: 'Plan the last turn first',
        text: 'Get Laviscus next to the boss. Open the burst turn with Kariyan’s active. Make sure Boss Gulgortz is next to Laviscus when he uses Waaagh! Your allies’ hardest non-psychic hit builds Outrage. Finish with Laviscus’s normal attack before it resets.',
        video: 'y18L4IbEiq4&t=720s', link: 'Zwaard sets up the final hit',
      },
      {
        title: 'Choose a second partner',
        text: 'Use Vitruvius’s normal attack on the boss to give your team an extra non-psychic hit. Pair him with Boss Gulgortz for Rogal Dorn or Aesoth for Ghazghkull. Bring Biovore for both.',
        video: 'GNY38c3TXM4&t=180s', link: 'Mawg compares early investments',
      },
      {
        title: 'Check how the extra hit works',
        text: 'Against a target with Parry, the extra hit from Boss can disappear while the Vitruvius hit still lands. The test uses Jaeger. Use it to understand the interaction, then check the raid boss and map in the lineup.',
        video: '6EBgpreF6GU&t=85s', link: 'cpunerd tests Parry on Jaeger',
      },
    ],
  },
  Battlesuits: {
    priority: ['Actus', 'Darkstrider', 'Aethana', 'Anu'],
    reason: 'Build Actus first for the extra attack he gives Re’vas, then Darkstrider to mark the boss.',
    upgrade: 'Bring Biovore for Szarekh. For Rogal Dorn, swap Darkstrider for Aethana and take Plagueburst Crawler. On Magnus, pair Darkstrider with Anuphet and bring Reanimator.',
    starter: ['Actus', 'Darkstrider', 'm:PBC'],
    focus: 'Make the second attack count',
    angle: 'Keep Re’vas in position for a second attack. Check your machines first.',
    search: 'Battlesuit Suits Farsight Revas Re’vas Lhykhis Actus Anuphet Aethana Darkstrider Tau T’au',
    lessons: [
      {
        title: 'Leave Actus a way in',
        text: 'Mark the boss with Darkstrider and keep Re’vas within two hexes of Farsight. Leave Actus a hex where he can repair Re’vas while she has a target in range. She gets another attack even if he repairs her at full health.',
        video: '48gBqlc6lqg&t=50s', link: 'Sorcerous shows the setup for Actus',
      },
      {
        title: 'Watch who gets the extra attack',
        text: 'Trying Anuphet in place of Actus? Put him next to Re’vas and keep Farsight out of that adjacent hex. If Anuphet touches both, Farsight can take the extra attack you wanted on Re’vas.',
        video: 'goLsnRgU1gM&t=720s', link: 'Zwaard shows the positioning trap',
      },
      {
        title: 'Try a machine before a sixth hero',
        text: 'Actus and Darkstrider can stay in the lineup against several bosses. Compare Plagueburst Crawler on Ghazghkull with Biovore on Szarekh. On Magnus M3, you can keep Actus and Darkstrider on two maps. Take Reanimator on map 01 or Plagueburst Crawler on map 04.',
        video: 'IMOG3CFlzQE&t=21s', link: 'Watch Nandi on Szarekh via cpunerd',
      },
    ],
  },
  Neuro: {
    priority: ['Archi', 'Abaddon'],
    reason: 'Build Archimatos first for his psychic attacks and summons, then Abaddon to help the team survive.',
    upgrade: 'Build Z’Kar alongside these five. The same lineup is the Alternate for Avatar, Cawl, the Lion and Riptide.',
    starter: ['Archi', 'Abaddon', 'm:Zkar'],
    focus: 'Give your summons room to work',
    angle: 'Stack Neuroparasite. One complete lineup can cover several bosses.',
    search: 'Neurothrope Ahriman Abraxas Archimatos Abaddon Zkar psykers neuroparasite',
    lessons: [
      {
        title: 'Set up the first stacks',
        text: 'Hit the boss with Neurothrope first to apply Neuroparasite. Psychic damage and attacks that would suppress the boss build up to 15 stacks. Leave hexes open next to Abraxas. His summons can attack immediately but can’t move on arrival.',
        video: 'qc5Dv41Nses&t=720s', link: 'Sorcerous walks through the opening',
      },
      {
        title: 'Survive the Riptide opener',
        text: 'Check which nearby enemies can reach your psykers. Use Abaddon to help clear the threat and keep the team alive long enough for those stacks to pay off. Copy the opening that fits your map.',
        video: 'dbnGdlMgY0U&t=60s', link: 'See Sorcerous open against M3 Riptide',
      },
      {
        title: 'Decide what the next upgrade buys',
        text: 'Check Z’Kar alongside Archimatos and Abaddon. If you already have that lineup, Yazaghor can give Neurothrope another attack after the stacks are up. Weigh that extra hit against building a team for a boss you still skip.',
        video: '3QjVZMzSYHY&t=60s', link: 'Zwaard explains the Yazaghor swap',
      },
    ],
  },
  AdMech: {
    priority: ['Anu', 'Ammuk', 'Traj', 'Vit', 'Actus', 'Helb', 'Aleph'],
    reason: 'Build Anuphet first. He gives a nearby mechanical ally an extra attack that can trigger Exitor-Rho.',
    upgrade: 'Start with Riptide. Swap Trajann for Vitruvius to add Screamer-Killer. Keep Reanimator for both.',
    starter: ['Anu', 'Ammuk', 'Traj', 'm:Reanimator'],
    focus: 'Save a hex for Exitor-Rho',
    angle: 'Start with two core heroes. Match a full trio of partners to each boss.',
    search: 'Adeptus Mechanicus Exitor Rho Tan Gi’da Anuphet Actus Reanimator mechanical',
    lessons: [
      {
        title: 'Put Rho in place first',
        text: 'Exitor-Rho needs to be next to the target when another mechanical ally attacks it. Claim that hex before the summons crowd in. If the boss moves, get Rho back alongside it before you spend the next attacks.',
        video: '0bxQdHxr-bc&t=240s', link: 'Sorcerous shows how to follow Rogal Dorn',
      },
      {
        title: 'Change one partner at a time',
        text: 'Bring Anuphet, Âmmuk and Trajann with Reanimator for Riptide. Swap Âmmuk for Vitruvius on Rogal Dorn L4, map 06. That lineup qualifies as Viable on this map.',
        video: 'pWz67KNChKs&t=630s', link: 'Sorcerous explains the Anuphet setup',
      },
      {
        title: 'Keep Actus in mind for Mortarion',
        text: 'If you built Actus for an earlier version of AdMech, look at Mortarion. Bring Helbrecht and Aleph-Null with him. That changes all three partners, so check the complete five before spending upgrades.',
        video: 'l8tKrjXY8u8&t=750s', link: 'Mawg explains the role of Actus',
      },
    ],
  },
};
