// Historical Last Stand rules. Each board shows a local decision during or
// just after its named wave, drawn from the event roster and wave table.
import event from '../../../data/news/machine-spirit-resurgent.json' with { type: 'json' };
import { decision, type Pick, type Spot } from './decisions.ts';
import type { Skill } from '../records.ts';
import type { Drill } from './field.ts';

export const waves: Drill[] = [];
function wave(
  n: number,
  lead: string,
  skill: Skill,
  rule: string,
  goal: string,
  question: string,
  setup: string,
  fixed: Spot[],
  win: Pick,
  miss: Pick,
  extra?: Pick,
) {
  const data = event.waves[n - 1];
  const map = decision(
    'Survival',
    'last-stand-wave-' + n,
    lead,
    rule.split(' '),
    'Wave ' + n + ' · ' + goal,
    question,
    setup,
    fixed,
    win,
    miss,
    extra,
  );
  map.skill = skill;
  map.lesson.when = 'Machine Spirit Resurgent · Wave ' + n;
  map.aliases += ' Last Stand ' + data.enemies.map((e) => e.name).join(' ');
  waves.push(map);
}
wave(
  1,
  'bellator',
  'survival',
  'Flying',
  'Save the open point',
  'Which Flayed One could capture the empty Strategic Point on its next move?',
  'Bellator can reach and finish either enemy. Both Flayed Ones can move three hexes. The point stays yours until an enemy takes it.',
  [
    ['+objective', 0, 0, 'Pad'],
    ['bellator', 0, 2],
  ],
  [
    ['+enemy', -2, 1, 'Flay'],
    'Near side',
    'Point protected',
    'Two steps are enough for this enemy to take the point. Bellator can eliminate it without parking on the pad himself.',
    [[0, 0]],
  ],
  [
    ['+enemy', 4, -1, 'Flay'],
    'Far side',
    'Immediate threat remains',
    'This one needs four steps. The other can capture the point next turn.',
  ],
);
wave(
  2,
  'vindicta',
  'targeting',
  'FireOfAbsolution',
  'Protect the point holder',
  'Which normal ranged shot catches two Grots and misses Tan?',
  'Tan holds the point. The two Grots are touching. Vindicta’s normal ranged attack splashes onto all neighbours, including allies.',
  [
    ['vindicta', 0, 0],
    ['tan-gida', 3, 0],
  ],
  [
    ['+ork', 2, -1, 'Grot'],
    'Outer Grot',
    'Two enemies only',
    'The other Grot is a neighbour but Tan is two away from the centre.',
    [[2, 0]],
  ],
  [
    ['+ork', 2, 0, 'Grot'],
    'Grot by Tan',
    'Friendly fire',
    'Tan is adjacent to the target and would take Flame damage.',
    [[3, 0]],
  ],
);
wave(
  3,
  'tigurius',
  'targeting',
  'StormOfWrath',
  'Cast through the centre',
  'Which target lets Storm of Wrath hit both Guardians and their Warlock?',
  'The active reaches two hexes. It can also hit enemies beside its target, even if those neighbours are beyond the casting range.',
  [
    ['tigurius', 0, 0],
    ['+enemy', 3, 0, 'Guard'],
  ],
  [
    ['+enemy', 2, 0, 'Lock'],
    'Warlock',
    'Three hits',
    'Both Guardians touch the Warlock. One is beyond casting range but is still in the blast.',
    [
      [3, 0],
      [2, -1],
    ],
  ],
  [
    ['+enemy', 2, -1, 'Guard'],
    'Guardian',
    'Two hits',
    'The other Guardian is two steps away from this one. Centre the cast on their shared neighbour.',
  ],
);
wave(
  4,
  'tyrith',
  'positioning',
  'UnwaveringSentinel',
  'Keep two return shots',
  'Where can Tyrith fire back at both Fire Warriors?',
  'They fire in sequence. Both need to be at two hexes. A Kroot in melee would shorten her retaliation range to one.',
  [
    ['+enemy', -2, 1, 'Fire'],
    ['+enemy', 1, 0, 'Fire'],
    ['+enemy', -1, -1, 'Kroot'],
  ],
  [
    ['+open', -1, 2],
    'Outer walkway',
    'Both in reach',
    'Both shooters are two away and the Kroot is three away. Tyrith can answer both attacks.',
  ],
  [
    ['+open', 0, -1],
    'Near Kroot',
    'Reaction shortened',
    'The Kroot is adjacent. Tyrith loses the two-hex return shot.',
  ],
  [
    ['+open', -2, 2],
    'By the point',
    'Second shooter lost',
    'One Fire Warrior is three steps away. The normal two-hex retaliation cannot reach it.',
  ],
);
wave(
  5,
  'sibyll',
  'targeting',
  'Psyker TerminatorArmour',
  'Get past Terminator Armour',
  'Which attack ignores the first-attack reduction on this Terminator?',
  'It has taken no attacks this turn. Both heroes have clear ranged attacks. Compare damage types only.',
  [['+enemy', 0, 0, 'Term']],
  [
    ['sibyll', -2, 1],
    'Sibyll',
    'Psychic damage',
    'Terminator Armour excludes Psychic hits. Use the Psyker to reach a vulnerable enemy in the crowd.',
  ],
  [
    ['thaddeus', 3, 0],
    'Thaddeus',
    'First attack reduced',
    'A normal Blast shot is subject to the reduction. Suppression also fails against Terminator Armour.',
  ],
);
wave(
  6,
  'certus',
  'turn-order',
  'HeavyWeapon',
  'Clear the last Horror',
  'Which shot ends wave six without another split?',
  'This is the last enemy of the wave. Both heroes can kill it. Certus has a stationary Overkill lined up and Tan would score a regular kill.',
  [['+pink', 0, 0]],
  [
    ['certus', -3, 0],
    'Certus',
    'Clear secured',
    'An Overkill prevents the two Blue Horrors. Finish this wave to collect the Epic books and the active refresh.',
  ],
  [
    ['tan-gida', 0, 2],
    'Tan',
    'Two Blue Horrors',
    'An ordinary kill can leave the fight going. The reward comes after the wave clears.',
  ],
);
wave(
  7,
  'kariyan',
  'positioning',
  'LegacyOfCombat BigTarget',
  'Control the extra attack',
  'Where should Kariyan stand to hit both Hormagaunts with Legacy of Combat?',
  'This is his first attack. All enemies survive it. If a Big Target is adjacent, his follow-up goes into that target instead.',
  [
    ['+enemy', 0, 0, 'Bug'],
    ['+enemy', 1, 0, 'Bug'],
    ['-tyrant-guard', 0, 2, 'Big'],
  ],
  [
    ['+open', 1, -1],
    'Away from Guard',
    'Both bugs hit',
    'Both Hormagaunts are adjacent. The Tyrant Guard is out of melee, so the attack can hit both bugs.',
    [
      [0, 0],
      [1, 0],
    ],
  ],
  [
    ['+open', 0, 1],
    'Near the Guard',
    'Big Target takes priority',
    'The Guard is beside Kariyan. Legacy of Combat switches to a single Piercing hit.',
    [[0, 2]],
  ],
);
wave(
  8,
  'certus',
  'overwatch',
  'Infiltrate Overwatch',
  'Preserve a path for Actus',
  'Who should cross first to spend Imospekh’s Overwatch?',
  'Either hero can enter his two-hex range. Bellator survives the shot. No one engages Imospekh in melee. Actus has to cross afterward.',
  [
    ['-imospekh', 0, 0, 'OW'],
    ['actus', 0, -3],
  ],
  [
    ['bellator', -3, 0],
    'Bellator',
    'Reaction spent',
    'Bellator takes the shot and lives. Imospekh does not get a kill to keep the chain going.',
  ],
  [
    ['certus', 3, 0],
    'Certus',
    'Still armed',
    'Infiltrate gets Certus across but leaves Overwatch ready for Actus.',
  ],
);
wave(
  9,
  'thaddeus',
  'turn-order',
  'TaintedNarthecium',
  'Take Rotbone out first',
  'Which opening kill removes the chance of a revival this turn?',
  'Rotbone and Maladus are next to each other. Both are on their last Health and each hit here is lethal, including through Resilient. Two shooters can act.',
  [
    ['thaddeus', 0, 0],
    ['sy-gex', 0, 1],
  ],
  [
    ['-nauseous', 2, 0],
    'Rotbone',
    'Rescue removed',
    'Rotbone cannot rescue himself. Removing him also protects the follow-up kill from a revival roll.',
  ],
  [
    ['-maladus', 2, -1],
    'Maladus',
    'Revival possible',
    'Rotbone still has a chance to return his neighbour to the fight, even after an Overkill.',
  ],
);
wave(
  10,
  'calgar',
  'survival',
  'GauntletsOfUltramar',
  'Clear the point before the next wave',
  'Where should Calgar use his active to hit all three Berzerkers?',
  'These are the last three enemies. The gauntlets reach two hexes. Clearing the wave raises the cap to Legendary if earlier waves have cleared.',
  [
    ['+enemy', -2, 0, 'Axe'],
    ['+enemy', 0, 2, 'Axe'],
    ['+enemy', 2, -1, 'Axe'],
  ],
  [['+open', 0, 0], 'Centre', 'Three targets', 'Each enemy is two steps from the centre. All three are in range.'],
  [
    ['+open', -1, 0],
    'Near flank',
    'Two escape',
    'Only one Berzerker is within two hexes here. The nearer hit gets stronger but leaves more work.',
  ],
  [
    ['+open', 1, 0],
    'Far flank',
    'One escapes',
    'The opposite Berzerker is three hexes away. Move back to cover the full group.',
  ],
);
wave(
  11,
  'thaddeus',
  'targeting',
  'SuppressiveFire',
  'Silence the live Overwatch',
  'Who should Thaddeus shoot to make the point safe from Overwatch?',
  'The Wraithguard still covers the point at range two. Thaddeus stands three away. The Guardian can shoot later but has no reaction.',
  [
    ['thaddeus', 0, 0],
    ['+objective', 1, 0, 'Pad'],
  ],
  [
    ['+gun', 3, 0, 'OW'],
    'Wraithguard',
    'Reaction disabled',
    'A normal ranged hit suppresses the Wraithguard from outside its two-hex reach. Move the point holder next.',
  ],
  [
    ['+enemy', -2, 1, 'Guard'],
    'Guardian',
    'Reaction live',
    'Suppressing the Guardian still leaves the Wraithguard covering the point.',
  ],
);
wave(
  12,
  'actus',
  'synergy',
  'GalvanicField OptimizedGait',
  'Trigger Rho from a repair',
  'Who can Actus repair to trigger Rho against the Aberrant?',
  'Both allies are Mechanical and beside Actus. The Aberrant survives. The extra attack must come from another Mechanical ally while Rho is beside the target.',
  [
    ['actus', 0, 0],
    ['+enemy', 2, 0, 'Hulk'],
  ],
  [
    ['tan-gida', 0, 1],
    'Tan',
    'Follow-up ready',
    'Tan can shoot from two. Rho is already touching the target when the extra attack lands.',
    [[2, 0]],
  ],
  [
    ['exitor-rho', 1, 0],
    'Rho',
    'No chain',
    'Rho can make the repair attack himself, but his own attack cannot trigger Optimized Gait.',
  ],
);
wave(
  13,
  'sy-gex',
  'targeting',
  'HeavyGravCannon',
  'Pick the tank threatening Actus',
  'Which Grot Tank can hit the point holder without moving?',
  'Sy-gex can reach either tank with a normal shot and finish it. The Grot Tanks each have range three. Actus cannot leave the point.',
  [
    ['actus', -2, 0, 'Pad'],
    ['sy-gex', 0, 0],
  ],
  [
    ['+gun', -2, 2, 'Tank'],
    'Near tank',
    'Point covered',
    'Actus is only two hexes away. Remove this tank to keep the repairer safe from the next shot.',
    [[-2, 0]],
  ],
  [
    ['+gun', 3, -1, 'Tank'],
    'Distant tank',
    'Near gun remains',
    'The distant tank is five hexes from Actus. Prioritise the tank already in range.',
  ],
);
wave(
  14,
  'bellator',
  'survival',
  'Flying',
  'Finish the cap wave',
  'Which enemy should Bellator finish to trigger the Mythic rarity cap?',
  'All earlier waves are clear. Wave 15 has arrived before the last Necron fell. Bellator can finish either marked target.',
  [['bellator', 0, 0]],
  [
    ['+deathmark', -2, 1, '14'],
    'Wave 14',
    'Cap earned',
    'The Mythic book came from wave 13. The rarity cap itself rises after this Necron wave is clear.',
  ],
  [
    ['+pink', 2, -1, '15'],
    'Wave 15',
    'Wrong wave',
    'Check the wave number. The cap upgrade is attached to clearing wave 14.',
  ],
);
wave(
  15,
  'tigurius',
  'targeting',
  'Psyker',
  'Keep the rifle off the Marine',
  'Who should take the Rubric Marine while Certus saves a shot for the Horror?',
  'All Is Dust reduces the pierce of ordinary low-pierce shots. Both allies can reach the Marine. Use the damage type that gets past this protection.',
  [
    ['+rubric', 0, 0],
    ['+pink', -2, 2],
    ['certus', -2, 0],
  ],
  [
    ['tigurius', 2, 0],
    'Varro',
    'Psychic pierce',
    'Varro’s Psychic attack keeps its pierce. Aim the sniper’s potential Overkill at the Horror.',
  ],
  [
    ['thaddeus', 1, 1],
    'Thaddeus',
    'Low pierce',
    'Thaddeus’s normal Blast shot has 15% pierce. All Is Dust cuts that to 1%.',
  ],
);
wave(
  16,
  'tan-gida',
  'counterplay',
  'Hero',
  'Count the clone’s hits',
  'Which fighter keeps the extra hits from the pickup?',
  'The clone wave copies your current team at 80% Health. Tan picked up +2 hits earlier. Compare his normal shot with the copy’s, without outside bonuses.',
  [],
  [
    ['tan-gida', -1, 0, 'Ally'],
    'Your Tan',
    'Pickup retained',
    'Your Tan has the extra hits. The opposing copy enters without your power-ups.',
  ],
  [
    ['+enemy', 1, 0, 'Copy'],
    'The copy',
    'No pickup',
    'The copy mirrors the fighter, but your power-ups stay on your side.',
  ],
);
wave(
  17,
  'sibyll',
  'overwatch',
  'Nightshroud EarlyWarningOverride',
  'Cross Re’vas’s reaction zone',
  'Which ally can cross the two-hex zone without triggering Re’vas?',
  'These are the positions at the start of the turn. Re’vas has used Early Warning Override. Neither ally has Infiltrate of their own.',
  [
    ['sibyll', 0, 0],
    ['-revas', 3, 0, 'OW'],
  ],
  [
    ['kut', 0, 1],
    'Kut',
    'Crossing protected',
    'Kut starts beside Sibyll and gains Infiltrate. Plan a separate crossing for the next ally.',
  ],
  [
    ['thaddeus', 0, 2],
    'Thaddeus',
    'Outside Nightshroud',
    'Two hexes is too far. Passing beside Sibyll later cannot grant Infiltrate for this turn.',
  ],
);
wave(
  18,
  'bellator',
  'counterplay',
  'HatefulAssault Flying',
  'Check the take-off hex',
  'Which retreat avoids triggering Angrax?',
  'Both heroes can get beyond his melee range. Angrax reacts when an enemy leaves an adjacent hex, even if it can fly.',
  [['-angrax', 0, 0]],
  [
    ['actus', 0, 2],
    'Move Actus',
    'Clear departure',
    'Actus begins two away. Check the starting hex before spending the move.',
  ],
  [
    ['bellator', 1, 0],
    'Fly Bellator',
    'Reaction triggered',
    'Flying changes the route over obstacles. Bellator still leaves an adjacent hex.',
  ],
);
wave(
  19,
  'incisus',
  'survival',
  'Narthecium',
  'Save one ally before the final wave',
  'Which defeat could Incisus reverse?',
  'Compare the hits separately. Both allies are adjacent and neither hit is an Overkill. The rescue is unused. Both Strategic Points are held.',
  [
    ['incisus', 0, 0],
    ['-kharn', 0, -1],
  ],
  [
    ['bellator', -1, 0],
    'Bellator',
    'Living ally',
    'Narthecium can rescue the adjacent living ally. This keeps a defender for the final wave.',
  ],
  [
    ['tan-gida', 1, -1],
    'Tan',
    'Mechanical ally',
    'Holding both points lets mechanics repair living allies. It does not make a Mechanical unit eligible for Narthecium.',
  ],
);
wave(
  20,
  'thaddeus',
  'targeting',
  'Hero',
  'Hold a ranged shot for the last Destroyer',
  'Which enemy should Thaddeus take while Kariyan handles the other?',
  'Only a Warrior and an Ophydian Destroyer remain. Kariyan can reach either. The Destroyer takes reduced damage in melee. Thaddeus has one normal shot.',
  [
    ['thaddeus', 0, 0],
    ['kariyan', 0, 1],
  ],
  [
    ['+enemy', -2, 1, 'Drill'],
    'Destroyer',
    'Ranged finish',
    'Use the ranged shot against the melee reduction. Kariyan can then close on the Warrior.',
  ],
  [
    ['+warrior', 2, 0],
    'Warrior',
    'Harder melee finish',
    'Kariyan would be left fighting the enemy that takes reduced melee damage.',
  ],
);
