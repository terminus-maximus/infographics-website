import type { Skill } from '../records.ts';
import { choice, frame, mark, type Piece, type Tag, type Hex } from '../../battle-tips/position.ts';
import { hero, random, type Drill } from './field.ts';
import { puzzle } from './puzzle.ts';

const skillByKey: Record<string, Skill> = {
  'five-scarabs': 'targeting',
  'divide-again': 'targeting',
  'incisus-first-loss': 'survival',
  'rotbone-odds': 'survival',
  'havoc-first': 'overwatch',
  'shroud-clock': 'overwatch',
  'tank-first-shot': 'summons',
  'tank-weapon': 'targeting',
  'deny-the-split': 'counterplay',
  'swap-destination': 'positioning',
  'avoid-the-duel': 'counterplay',
  'kill-the-healer': 'targeting',
  'last-stand-two-points': 'survival',
  'save-the-refresh': 'survival',
  'cap-after-fourteen': 'survival',
  'repair-or-attack': 'survival',
  'spend-the-melee-hits': 'targeting',
  'one-eliminator': 'overwatch',
  'repair-only-one': 'targeting',
  'one-lascannon': 'overwatch',
  'bloodletter-charge': 'counterplay',
  'one-hit-past-guard': 'counterplay',
  'stop-the-grots': 'targeting',
  'push-past-the-tank': 'positioning',
  'choose-bolter': 'targeting',
  'intercept-the-infiltrator': 'overwatch',
  'vindicta-gap': 'positioning',
  'certus-through-the-line': 'overwatch',
  'break-creed-escort': 'counterplay',
  'close-the-last-gap': 'summons',
  'shield-the-second-havoc': 'overwatch',
  'suppress-the-havoc': 'overwatch',
  'watch-the-burrow': 'positioning',
  'rippers-at-the-banner': 'targeting',
  'warrior-cleave': 'positioning',
  'all-is-dust': 'counterplay',
  'one-ghost-left': 'counterplay',
  'flee-the-warlock': 'counterplay',
  'imperial-rescue': 'survival',
  'chronometron-stun': 'counterplay',
  'pin-the-gunner': 'overwatch',
  'death-guard-finish': 'targeting',
  'march-of-the-flayed-one': 'positioning',
  'beat-the-claw': 'targeting',
  'caught-by-angrax': 'counterplay',
  'after-the-shove': 'positioning',
  'outside-the-crusade': 'targeting',
  'scratch-the-armour': 'counterplay',
  'boss-before-the-rush': 'summons',
  'count-the-flames': 'counterplay',
};
export type Spot = [slug: string, q: number, r: number, tag?: string];
export type Pick = [Spot, string, string, string, Hex[]?];
export const decisions: Drill[] = [];
// First pick is the solution in the source. Shuffle once per permanent key.
// A plus sign indicates a diagram symbol. A minus sign marks an enemy hero.
export function decision(
  track: string,
  key: string,
  lead: string,
  rules: string[],
  goal: string,
  question: string,
  setup: string,
  fixed: Spot[],
  correct: Pick,
  other: Pick,
  last?: Pick,
  unplaced: string[] = [],
) {
  const actors: string[] = [...unplaced],
    opponents: string[] = [],
    tags: Tag[] = [];
  const picks = [correct, other, ...(last ? [last] : [])];
  const rand = random(key);
  picks.splice(rand(picks.length), 0, picks.shift()!);
  const pieces: Piece[] = [...fixed, ...picks.map((p) => p[0])].map(([s, q, r, tag]) => {
    if (tag) tags.push([[q, r], tag]);
    if (s.startsWith('+')) return [[q, r], s.slice(1)];
    const enemy = s.startsWith('-'),
      slug = enemy ? s.slice(1) : s;
    (enemy ? opponents : actors).push(slug);
    return [[q, r], hero(slug).unit_id];
  });
  const choices = picks.map((p) => {
    const [[, q, r], label, result, reason] = p,
      at: Hex = [q, r],
      ok = p === correct;
    const trace = p[4];
    const focus = ok ? 'hit' : 'miss';
    const frames = [
      frame(result, reason, {
        tags,
        layers: [mark(focus, [at])],
        ...(trace
          ? { arrows: trace.map((to) => [at, to, ok ? 'safe' : 'attack'] as [Hex, Hex, 'safe' | 'attack']) }
          : {}),
      }),
    ];
    return choice(at, label, label + '. ' + (p[0][3] ?? ''), ok, result, reason, frames);
  });
  return puzzle({
    key,
    track,
    lead,
    actors,
    opponents,
    rules,
    goal,
    question,
    setup,
    choices,
    start: { pieces, tags },
    skill: skillByKey[key] ?? 'turn-order',
    takeaway: correct[3],
  });
}
function next(...args: Parameters<typeof decision>) {
  decisions.push(decision(...args));
}
next(
  'Indomitus',
  'five-scarabs',
  'bellator',
  ['Hero'],
  'Clear the fresh swarm',
  'Who can clear all five Scarabs with one normal attack?',
  'Every hit kills one Scarab. There are no extra attacks or hit bonuses. Bellator has six hits and Certus has one.',
  [['+foeSwarm', 0, 0, '5']],
  [
    ['bellator', 0, 1],
    'Bellator',
    'Swarm gone',
    'Five of his six hits are enough. Save the sniper shot for one sturdy enemy.',
  ],
  [['certus', 2, -1], 'Certus', 'Four left', 'Even a huge single hit removes just one member of the swarm.'],
);
next(
  'Indomitus',
  'divide-again',
  'bellator',
  ['Hero'],
  'Stop the next split',
  'Which swarm should Bellator clear first?',
  'One swarm can still multiply. The other has already used its split. Either falls to six melee hits. No other ally can act.',
  [['bellator', 0, 0]],
  [
    ['+foeSwarm', -1, 1, 'Ready'],
    'Ready',
    'No new swarm',
    'The ready swarm is the only one that can create another. Spend the six-hit attack here.',
  ],
  [
    ['+foeSwarm', 1, 0, 'Spent'],
    'Spent',
    'Split still possible',
    'Removing the spent swarm leaves the ready one free to multiply.',
  ],
);
next(
  'Indomitus',
  'incisus-first-loss',
  'incisus',
  ['Narthecium'],
  'Save the third medal',
  'Which lethal hit can Incisus undo?',
  'Both allies are adjacent. His rescue is unused. Compare the attacks separately.',
  [['incisus', 0, 0]],
  [
    ['certus', -1, 1, 'Lethal'],
    'Lethal hit',
    'Certus returns',
    'A living neighbour killed without Overkill can return. Incisus gets one rescue this turn.',
  ],
  [
    ['tigurius', 1, 0, 'Overkill'],
    'Overkill',
    'Varro falls',
    'Overkill prevents this rescue even with Incisus beside Varro.',
  ],
);
next(
  'Indomitus Mirror',
  'scarab-relay',
  'makhotep',
  ['AdaptiveStrategy', 'ScarabHive'],
  'Earn a second swarm attack',
  'Who should act first?',
  'Aleph-Null can put Scarabs beside the enemy. Makhotep can then reach both. There are no summons yet.',
  [['+guard', 0, 0]],
  [
    ['aleph-null', -1, 0],
    'Aleph-Null',
    'Swarms arrive',
    'Use Scarab Hive first. Move Makhotep beside the new swarms and trigger Adaptive Strategy while a target is available.',
  ],
  [
    ['makhotep', 1, 1],
    'Makhotep',
    'No recipients',
    'Adaptive Strategy cannot give characters another action. Let the swarms arrive first.',
  ],
);
next(
  'Indomitus Mirror',
  'hold-for-two',
  'imospekh',
  ['Overwatch', 'InescapableDeath'],
  'Stop two incoming Guardsmen',
  'Which order covers both incoming moves?',
  'The far Guardsmen will enter range two one at a time. The first will fall to Overwatch. The nearby one stays put.',
  [
    ['+guard', -3, 1],
    ['+guard', 3, -1],
  ],
  [
    ['imospekh', 0, 0],
    'Hold fire',
    'Two reactions',
    'Skip the normal attack. The first Overwatch kill leaves Imospekh ready for the second with one fewer hit.',
  ],
  [
    ['+guard', 0, 2],
    'Fire now',
    'No reaction',
    'A normal attack costs the Overwatch you need for the incoming pair.',
  ],
);
next(
  'Fall of Cadia',
  'cut-the-call',
  'haarken',
  ['Flying'],
  'Silence a reinforcement call',
  'Which kill prevents the next call?',
  'The Vox-caster will call more Guardsmen next turn. No strike is pending. Haarken can reach and kill either enemy.',
  [['haarken', 0, 0]],
  [
    ['+guard', -2, 1, 'Vox'],
    'Vox-caster',
    'Call stopped',
    'The caster supplies the next wave. Flight lets Haarken reach the caller first.',
  ],
  [
    ['+guard', 1, 0, 'Guard'],
    'Guardsman',
    'Caller survives',
    'Clearing the nearest body leaves the reinforcement source in play.',
  ],
);
next(
  'Fall of Cadia',
  'rotbone-odds',
  'nauseous',
  ['TaintedNarthecium'],
  'Find the rescue chance',
  'Which ally has a chance to return after Overkill?',
  'Rotbone has not tried a rescue this turn. Both allies are next to him.',
  [['nauseous', 0, 0]],
  [
    ['angrax', -1, 0],
    'Angrax',
    'A chance to return',
    'Angrax is a living Chaos ally. Rotbone has a 75% chance even after Overkill.',
  ],
  [
    ['sekhetar-robot', 1, 0],
    'Sekhetar',
    'No rescue',
    'The robot is Mechanical. Rotbone’s adjacent rescue excludes it.',
  ],
);
next(
  'Fall of Cadia Mirror',
  'havoc-first',
  'thaddeus',
  ['SuppressiveFire'],
  'Spend the safe shot first',
  'Who should open a crossing against this Havoc?',
  'The Havoc covers two hexes. Thaddeus has a clear normal shot at three. Kut has no Infiltrate and must close to melee.',
  [['+havoc', 0, 0, 'OW']],
  [
    ['thaddeus', 3, -1],
    'Thaddeus',
    'Overwatch stops',
    'Suppress from outside the two-hex zone. Kut can move after the hit.',
  ],
  [
    ['kut', -3, 1],
    'Kut',
    'Overwatch fires',
    'Kut must cross the firing zone before he can attack. Take the safe shot first.',
  ],
);
next(
  'Fall of Cadia Mirror',
  'shroud-clock',
  'sibyll',
  ['Nightshroud'],
  'Check the start of turn',
  'Who can enter Overwatch safely thanks to Sibyll?',
  'These are the starting positions. Neither ally has native Infiltrate. One plans to walk past Sibyll on the way.',
  [
    ['sibyll', 0, 0],
    ['+havoc', 3, 0],
  ],
  [['kut', 0, 1], 'Kut', 'Infiltrate active', 'Kut starts beside Sibyll. He keeps the effect when he moves away.'],
  [
    ['thaddeus', -2, 0],
    'Thaddeus',
    'Too late',
    'Passing Sibyll during movement cannot give him the start-of-turn effect.',
  ],
);
next(
  'Octarius',
  'full-health-snappa',
  'snappawrecka',
  ['PowerTrip', 'Mechanic'],
  'Restore the extra hit',
  'Who should act first for a stronger normal shot?',
  'Snappawrecka is wounded. An adjacent repair will fill his Health. The target survives either order.',
  [['+enemy', 2, 0]],
  [
    ['gibbascrapz', -1, 0],
    'Repair',
    'Power Trip ready',
    'Repair to full before firing. The normal attack gains a hit and reduces Armour.',
  ],
  [
    ['snappawrecka', 0, 0],
    'Shoot',
    'Extra hit lost',
    'A later repair cannot add the full-Health hit to a shot already fired.',
  ],
);
next(
  'Octarius',
  'waaagh-before-moving',
  'gulgortz',
  ['Waaagh'],
  'Bring both Boyz',
  'What should Boss do before the charge?',
  'Waaagh! is ready. There are two free neighbours, and the enemy is already within charge reach.',
  [['+enemy', 2, 0]],
  [
    ['gulgortz', 0, 0],
    'Call now',
    'Two Boyz',
    'Use Waaagh! before moving so the two free hexes can fill with Boyz.',
  ],
  [
    ['+open', 1, 0],
    'Step closer',
    'No new Boyz',
    'Boss loses the summon part once he has moved. Let the ability move him.',
  ],
);
next(
  'Octarius Mirror',
  'thoread-before-fire',
  'thoread',
  ['UnbreakableDuty'],
  'Save the wounded Templar',
  'When should Thoread use Unbreakable Duty?',
  'The next volley kills Godswyl without protection. He survives with the damage reduction. He is about to leave the two-hex area.',
  [['+gun', 3, 0]],
  [
    ['thoread', -2, 0],
    'Before he moves',
    'Protected',
    'Cast while Godswyl is within two hexes. The reduction lasts until the start of the next turn.',
  ],
  [
    ['godswyl', 0, 0],
    'After he moves',
    'Out of range',
    'Godswyl will be outside the area when the effect is granted.',
  ],
);
next(
  'Octarius Mirror',
  'tank-weapon',
  'burchard',
  ['Boltstorm'],
  'Choose the Power attack',
  'Which attack uses Burchard’s melee weapon against the tank?',
  'The bolter volley is struggling against Armour. Both positions are reachable and the same tank survives the approach.',
  [['+gun', 0, 0, 'Tank']],
  [['+open', 1, 0], 'Close in', 'Power damage', 'Attack from the adjacent hex to switch to the Power weapon.'],
  [
    ['+open', 0, 2],
    'Stay at two',
    'Bolter damage',
    'Two hexes keeps the ranged attack and Boltstorm. There are no nearby enemies to catch.',
  ],
);
next(
  'Saim-Hann',
  'deny-the-split',
  'calandis',
  ['HeavyWeapon'],
  'Stop two Blue Horrors',
  'Which enemy should get the one available Overkill?',
  'The other enemy will die normally. The Terminator has a time ghost on a free hex. Its first revival is still available.',
  [['calandis', 0, 0]],
  [
    ['+pink', 2, 0],
    'Pink Horror',
    'No split',
    'Overkill prevents the Pink Horror splitting. Occupy the ghost to prevent the Terminator’s return.',
  ],
  [
    ['+rubric', -2, 0, 'Term'],
    'Terminator',
    'Still returns',
    'An uncovered time ghost brings the Terminator back even after Overkill. The Horror can still split.',
  ],
);
next(
  'Saim-Hann',
  'cover-then-finish',
  'aethana',
  ['Flying', 'TimeFlux'],
  'Deny Time Flux',
  'Who should act before the lethal shot?',
  'Toth has moved. His ghost is still on the marked tile. Calandis will Overkill him. Aethana can land on the ghost.',
  [
    ['-toth', 0, 0],
    ['+open', -1, 0, 'Ghost'],
  ],
  [
    ['aethana', -2, 1],
    'Aethana',
    'Ghost removed',
    'Move onto the old hex first. Toth loses the ghost before Calandis fires.',
  ],
  [
    ['calandis', 2, 0],
    'Calandis',
    'Toth returns',
    'Overkill alone does not prevent Time Flux. Cover the ghost first.',
  ],
);
next(
  'Saim-Hann Mirror',
  'reserve-the-psychic-hit',
  'abraxas',
  ['MasterOfTheTutelaries', 'InfernalPacts'],
  'Save the summon trigger',
  'Who acts first to turn Toth’s shot into a summon trigger?',
  'Abraxas has empty neighbours and has not used his active. Toth can fire a normal ranged attack beside him.',
  [['+enemy', 2, 0]],
  [
    ['abraxas', 0, 1],
    'Abraxas',
    'Chain ready',
    'Start the summon chain first. Toth’s normal shot beside Abraxas adds Psychic damage during the active window.',
  ],
  [
    ['toth', 0, 0],
    'Toth',
    'Early Psychic hit',
    'The extra Psychic damage lands before the summon window opens. It cannot count later.',
  ],
);
next(
  'Saim-Hann Mirror',
  'swap-destination',
  'yazaghor',
  ['SorcerousFacade'],
  'Read the return hex',
  'Where will Yazaghor finish after swapping with Abraxas?',
  'Yazaghor has a target in range. Both allies survive and stay in place until the swap.',
  [['+enemy', 2, 0]],
  [
    ['abraxas', -2, 1],
    'Abraxas’s hex',
    'Positions traded',
    'Yazaghor attacks, then takes the Psyker’s old position. Check this hex for danger before committing.',
  ],
  [
    ['yazaghor', 0, 0],
    'Starting hex',
    'Abraxas lands here',
    'The starting hex is the destination for the Psyker. Yazaghor must take the other end.',
  ],
);
next(
  'Guild Raid · Laviscus',
  'outrage-last',
  'laviscus',
  ['RefusalToBeOutdone'],
  'Bank the strongest hit',
  'Who should make the last normal attack this turn?',
  'Both can hit the boss. Kariyan has a hard non-psychic hit ready. Laviscus starts with zero Outrage.',
  [['+raider', 0, 0]],
  [
    ['laviscus', 1, 0],
    'Laviscus',
    'Outrage spent well',
    'Let Kariyan hit first. Laviscus can use the stored Outrage before the normal attack resets it.',
  ],
  [
    ['kariyan', -1, 0],
    'Kariyan',
    'Too late',
    'Kariyan’s hit comes after the normal attack you wanted to strengthen.',
  ],
);
next(
  'Guild Raid · Laviscus',
  'master-opening',
  'vitruvius',
  ['MasterAnnihilator'],
  'Add a non-psychic hit',
  'Who should attack first?',
  'Both attacks are normal and non-psychic. The raid target is unmarked. The goal is an extra hit for Laviscus.',
  [['+raider', 0, 0]],
  [
    ['vitruvius', -2, 0],
    'Vitruvius',
    'Target marked',
    'A normal hit from Vitruvius applies Master Annihilator before the finisher.',
  ],
  [['laviscus', 1, 0], 'Laviscus', 'No extra hit', 'A later mark cannot affect an earlier attack.'],
);
next(
  'Guild Raid · Neuro',
  'seed-before-suppress',
  'neurothrope',
  ['Neuroparasite', 'SuppressiveFire'],
  'Seed before stacking',
  'Who should hit the uninfected boss first?',
  'The boss resists Suppression. Toth has a normal ranged attack and Neurothrope can deal Psychic damage.',
  [['+raider', 0, 0]],
  [
    ['neurothrope', -3, 0],
    'Neurothrope',
    'Parasite applied',
    'Infect first. An attack that would Suppress adds a level even against a resistant boss.',
  ],
  [
    ['toth', 2, 0],
    'Toth',
    'Stack missed',
    'There is no Neuroparasite yet. Save the suppressing attack until it can add a level.',
  ],
);
next(
  'Guild Raid · Neuro',
  'parasite-cap',
  'neurothrope',
  ['Neuroparasite'],
  'Check the stack cap',
  'With 14 levels already applied, what can raise Neuroparasite to 15?',
  'Compare a Psychic attack and an ordinary Physical melee hit. Neither heals or defeats the target.',
  [['+raider', 0, 0, '14']],
  [['ahriman', 2, 0], 'Psychic', 'Cap reached', 'Psychic damage adds one level. The cap is 15.'],
  [['+cadian', -1, 0], 'Physical', 'Still 14', 'A Physical hit with no Suppression does not build the parasite.'],
);
next(
  'Guild Raid · Battlesuits',
  'marker-before-pulse',
  'darkstrider',
  ['StructuralAnalyser', 'CyclicIonBlaster'],
  'Mark before Re’vas fires',
  'Who acts first against this unmarked, non-Mechanical target?',
  'Both have a normal ranged attack. Get the Markerlight bonus on the Particle hits.',
  [['+raider', 0, 0]],
  [
    ['darkstrider', -2, 0],
    'Darkstrider',
    'Markerlight applied',
    'Darkstrider’s ranged hit marks the enemy for Re’vas.',
  ],
  [
    ['revas', 2, 0],
    'Re’vas',
    'Particle bonus lost',
    'The enemy has neither Markerlight nor Mechanical when these hits land.',
  ],
);
next(
  'Guild Raid · Battlesuits',
  'anuphet-choice',
  'anuphet',
  ['MyWillBeDoneOverlord'],
  'Remove the second candidate',
  'Who needs to move away before Anuphet ends his turn?',
  'Both Mechanical allies can attack the boss. Only Re’vas should be eligible for the bonus attack.',
  [
    ['anuphet', 0, 0],
    ['+raider', 0, -2],
  ],
  [
    ['farsight', 1, -1],
    'Farsight',
    'Re’vas alone',
    'Move Farsight off the adjacent hex before Anuphet ends his turn.',
  ],
  [
    ['revas', -1, 0],
    'Re’vas',
    'Wrong ally left',
    'Moving Re’vas out leaves Farsight as the only adjacent Mechanical ally.',
  ],
);
next(
  'Guild Raid · AdMech',
  'rho-before-tan',
  'exitor-rho',
  ['OptimizedGait'],
  'Claim the contact hex',
  'Who acts first to secure Rho’s follow-up?',
  'Rho is two hexes away. The boss survives Tan’s normal shot. The marked contact hex is open.',
  [
    ['+raider', 0, 0],
    ['+open', -1, 0, 'Gap'],
  ],
  [
    ['exitor-rho', -2, 0],
    'Move Rho',
    'Follow-up ready',
    'Take the gap first. Rho needs to be beside the target when the other Mechanical unit attacks.',
  ],
  [['tan-gida', 2, 0], 'Fire Tan', 'Follow-up missed', 'Rho is still two hexes from the boss as the shot lands.'],
);
next(
  'Guild Raid · AdMech',
  'choose-the-imperative',
  'tan-gida',
  ['ControlEdict'],
  'Use the existing Vanguard',
  'Which stance gives the adjacent Mechanical summon an immediate attack?',
  'Tan is about to attack. His Skitarii is beside him and can reach the same target. Choose the stance in effect at the hit.',
  [
    ['tan-gida', 0, 0],
    ['+raider', 2, 0],
    ['+vanguard', 1, 0, 'Skit'],
  ],
  [
    ['+open', -1, 1],
    'Conqueror',
    'Vanguard attacks',
    'Conqueror triggers adjacent Mechanical summons with a target in range.',
  ],
  [
    ['+open', 0, -1],
    'Protector',
    'A new body',
    'Protector can add a Vanguard. The existing one needs Conqueror to fire again.',
  ],
);
next(
  'Guild War',
  'double-howl',
  'aunshi',
  ['WarHowl', 'InspiredToGreatness'],
  'Reset War Howl',
  'Ragnar just howled without moving. Who acts next for a second howl?',
  'Both heroes are adjacent. Aun’Shi still has his active. A normal attack would finish Ragnar’s action.',
  [['+enemy', 2, 0]],
  [
    ['aunshi', -1, 0],
    'Aun’Shi',
    'Howl restored',
    'Reset the spent ability now. Ragnar can howl again before moving. The reset level limits the second use.',
  ],
  [['ragnar', 0, 0], 'Attack', 'Window lost', 'Finishing Ragnar’s action first loses the immediate second howl.'],
);
next(
  'Guild War',
  'avoid-the-duel',
  'jaeger',
  ['MartialSuperiority'],
  'Bypass the melee intercept',
  'Which attacker can hit Jaeger without triggering Martial Superiority?',
  'Use only normal attacks. Jaeger is defending and has no ranged retaliation from allies.',
  [['-jaeger', 0, 0]],
  [
    ['certus', 3, 0],
    'Certus',
    'Clean shot',
    'The reaction checks incoming melee attacks. A ranged shot leaves it idle.',
  ],
  [
    ['godswyl', -1, 0],
    'Godswyl',
    'Jaeger strikes first',
    'A melee attack against the adjacent defender triggers his intercept.',
  ],
);
next(
  'Guild War',
  'hold-the-ghost',
  'toth',
  ['TimeFlux'],
  'Remove Toth’s fallback',
  'Which tile should the attacker occupy before Toth falls?',
  'He moved from the marked ghost. This would be his first defeat. Either empty tile is reachable.',
  [
    ['-toth', 0, 0],
    ['bellator', -2, 0],
  ],
  [
    ['+open', -1, 1, 'Ghost'],
    'Old hex',
    'No revival',
    'Occupying the ghost hex removes the destination for Time Flux.',
  ],
  [
    ['+open', 1, -1, 'Open'],
    'Other hex',
    'Ghost survives',
    'Standing beside Toth elsewhere leaves the ghost intact.',
  ],
);
next(
  'Guild War',
  'cannon-after-cast',
  'toth',
  ['HellfyreMissileRack', 'InfernalPacts'],
  'Collect the missile bonus',
  'Who attacks first to give Toth a second missile on this enemy?',
  'The target has taken no Psychic damage this turn and survives both attacks. Toth can use his missile rack.',
  [['+enemy', 0, 0]],
  [
    ['abraxas', -2, 0],
    'Abraxas',
    'Two missiles',
    'Land Psychic damage first, then aim the rack at the same enemy for a direct hit and the bonus.',
  ],
  [['toth', 2, 0], 'Toth', 'One missile', 'The target is still unmarked when the rack fires.'],
);
next(
  'Guild War',
  'kill-the-healer',
  'nauseous',
  ['TaintedNarthecium'],
  'Avoid a revival roll',
  'Both defenders are in guaranteed lethal range. Which one should fall first?',
  'Reinforcements can finish either target. Rotbone’s rescue is unused. Neither defender has any other source of revival.',
  [['+cadian', 1, 1]],
  [
    ['-nauseous', 0, 0],
    'Rotbone',
    'No rescue left',
    'Remove Rotbone before hitting his neighbour. This prevents the 75% revival attempt.',
  ],
  [
    ['-maladus', 1, 0],
    'Maladus',
    'Revival possible',
    'Rotbone is next to the living Chaos ally. Even Overkill cannot guarantee a permanent kill.',
  ],
);
next(
  'Guild War',
  'reset-the-stance',
  'nicodemus',
  ['BloodChalice', 'SanguinaryPriest'],
  'Time the half-Health bonus',
  'Which event should happen last to leave Dante at half Health?',
  'Nicodemus will finish beside Dante. Compare the movement heal with Blood Chalice. Ignore other healing.',
  [['nicodemus', 0, 0]],
  [
    ['dante', 1, 0],
    'Blood Chalice',
    'Half Health',
    'Let the movement heal resolve first. The active then sets the adjacent living ally to half Health.',
  ],
  [
    ['+open', 0, 1],
    'Movement heal',
    'Above half',
    'Healing after the Health change can undo the half-Health setup.',
  ],
);
next(
  'Survival',
  'last-stand-two-points',
  'actus',
  ['GalvanicField', 'Mechanic'],
  'Restore repairs on living allies',
  'One Strategic Point is lost. What must happen before Actus can repair Kariyan?',
  'Use Machine Spirit Resurgent rules. The second point is empty. Bellator can retake it. Actus is beside Kariyan.',
  [
    ['kariyan', 0, 0],
    ['+objective', 2, 0, 'Point'],
  ],
  [
    ['bellator', 1, -1],
    'Retake it',
    'Bionic Endurance',
    'Hold both Strategic Points first. The event then lets Actus repair a living ally.',
  ],
  [['actus', -1, 0], 'Repair now', 'Still living', 'One point leaves the normal Mechanical restriction in place.'],
);
next(
  'Survival',
  'save-the-refresh',
  'dreir',
  ['LeadingTheCharge'],
  'Use an active refresh',
  'Who should take the refresh if the goal is another call for Death Riders?',
  'Dreir has used his active. Tan’s active is ready. Both can reach the power-up.',
  [['+objective', 0, 0, 'Reset']],
  [
    ['dreir', 1, 0, 'Used'],
    'Dreir',
    'Charge restored',
    'The refresh gives Dreir another use of Leading the Charge. Check space for the riders.',
  ],
  [['tan-gida', -1, 0, 'Ready'], 'Tan Gi’da', 'No second charge', 'Tan cannot restore Dreir’s spent active.'],
);
next(
  'Survival',
  'cap-after-fourteen',
  'dreir',
  ['LeadingTheCharge'],
  'Summon at the new cap',
  'Wave 14 has one enemy left. Which ally should act before Dreir summons?',
  'The last enemy can be removed safely. Wait for the cap increase if you want stronger incoming Riders.',
  [['+deathmark', 0, 0, 'Last']],
  [
    ['thaddeus', -3, 0],
    'Clear wave 14',
    'Mythic cap',
    'Clear the Necron wave before creating the next Riders. The Mythic book arrived a wave earlier.',
  ],
  [
    ['dreir', 1, 0],
    'Summon now',
    'Old cap',
    'The wave 13 book did not raise the cap. Existing summons miss the new deployment level.',
  ],
);
next(
  'Survival',
  'repair-or-attack',
  'actus',
  ['GalvanicField', 'EcogSupport'],
  'Give Tan another attack',
  'Which repair lets Tan fire immediately?',
  'Tan is wounded and already has a target in range. Both repairers can reach him.',
  [
    ['tan-gida', 0, 0],
    ['+ork', 0, -2],
  ],
  [
    ['actus', 1, 0],
    'Actus',
    'Immediate shot',
    'Galvanic Field triggers an attack from the repaired unit. Tan still has a target.',
  ],
  [
    ['vynn', -1, 0],
    'Vynn',
    'Different support',
    'Vynn can add an E-COG, but his repair does not trigger Tan’s attack.',
  ],
);
next(
  'Survival',
  'spend-the-melee-hits',
  'kariyan',
  ['LegacyOfCombat'],
  'Spend the melee pickup',
  'Who can use the four extra melee hits on the planned normal attack?',
  'Kariyan attacks the adjacent Ork. Thaddeus fires at range. Both can collect the pickup before attacking.',
  [['+ork', 0, 0]],
  [
    ['kariyan', 1, 0],
    'Kariyan',
    'Melee hits added',
    'Kariyan is making a normal melee attack. The melee-only pickup applies.',
  ],
  [
    ['thaddeus', -3, 0],
    'Thaddeus',
    'Ranged attack',
    'The four-hit pickup only applies in melee. A normal shot cannot use it.',
  ],
);
next(
  'Indomitus Mirror',
  'one-eliminator',
  'aleph-null',
  ['Flying', 'Overwatch'],
  'Draw just one shot',
  'Where can a healthy Aleph-Null draw exactly one Eliminator’s Overwatch?',
  'Both guns have range three and clear sight. Fly to a marked hex. Count only the landing. Keep Imospekh back.',
  [
    ['+gun', -2, 0, '3'],
    ['+gun', 2, 0, '3'],
    ['aleph-null', -1, 4],
  ],
  [
    ['+open', -2, 2],
    'Outer edge',
    'One gun',
    'The near gun is two hexes away. The other is four away and cannot shoot this landing.',
  ],
  [['+open', 0, 1], 'Middle', 'Two guns', 'Both guns cover this hex. The distances are three and two.'],
  [['+open', -2, 4], 'Far side', 'No shot', 'Both guns are at least four hexes away. Neither spends Overwatch.'],
);
next(
  'Indomitus Mirror',
  'repair-only-one',
  'aleph-null',
  ['FabricatorClawArray'],
  'Remove the random repair',
  'Where can Aleph-Null finish a move to guarantee the repair goes to Imospekh?',
  'Both allies are damaged. The repair picks a random adjacent Mechanical ally.',
  [
    ['imospekh', 0, 0],
    ['makhotep', 2, 0],
    ['aleph-null', 0, 2],
  ],
  [
    ['+open', 0, 1],
    'By Imospekh',
    'Only one patient',
    'Imospekh is adjacent and Makhotep is two hexes away. The claw has only one choice.',
  ],
  [
    ['+open', 1, 0],
    'Between them',
    'Random patient',
    'Both allies touch the landing. The repair could go to Makhotep.',
  ],
  [['+open', 1, 1], 'By Makhotep', 'Wrong patient', 'Only Makhotep is adjacent to this landing.'],
);
next(
  'Fall of Cadia',
  'one-lascannon',
  'angrax',
  ['TeleportStrike', 'Overwatch'],
  'Cross one firing line',
  'Which proposed drop takes only one Lascannon shot?',
  'Compare the range overlays at these possible landings. Both guns reach four hexes and have clear sight.',
  [
    ['+gun', -3, 0, '4'],
    ['+gun', 3, 0, '4'],
  ],
  [['+open', -2, 1], 'Flank', 'One shot', 'The far gun is five hexes away. Angrax faces only the nearer one.'],
  [['+open', 0, 1], 'Centre', 'Two shots', 'The guns are four and three hexes away. Both cover this tile.'],
);
next(
  'Fall of Cadia Mirror',
  'bloodletter-charge',
  'sibyll',
  ['Psyker'],
  'Count the charge hits',
  'Which defender would take three hits from the charging Bloodletter?',
  'Compare one charge at a time. It starts with one hit, adds one for charging and one against a Psyker.',
  [['+enemy', 0, 0, 'Daemon']],
  [
    ['sibyll', -2, 0],
    'Sibyll',
    'Three hits',
    'Sibyll is a Psyker. The charge and the Psyker bonus both apply. Keep her farther back.',
  ],
  [['kut', 2, 0], 'Kut', 'Two hits', 'Kut gets the extra charge hit but has no Psyker trait.'],
);
next(
  'Fall of Cadia Mirror',
  'one-hit-past-guard',
  'sibyll',
  ['Psyker'],
  'Aim past the Terminator',
  'Which normal ranged attack keeps every hit on the wounded Guardsman?',
  'The adjacent Chaos Terminator takes half the hits intended for his neighbour, rounded down. Compare only the original target’s hits.',
  [
    ['+guard', 0, 0, 'Hurt'],
    ['+enemy', 0, -1, 'Term'],
  ],
  [
    ['sibyll', -2, 0, '1 hit'],
    'Sibyll',
    'One stays',
    'Half of one rounds down to zero. The Terminator takes no hits from the original target.',
  ],
  [
    ['thaddeus', 3, 0, '3 hits'],
    'Thaddeus',
    'One diverted',
    'Half of three rounds down to one. Only two of those hits stay on the Guardsman.',
  ],
);
next(
  'Octarius',
  'tank-first-shot',
  'gibbascrapz',
  ['GrotTank'],
  'Fire on arrival',
  'Which free neighbour gives the new Grot Tank an immediate ranged target?',
  'Compare the two possible spawn hexes. The tank has range three and cannot move this turn. The gun crew is the only enemy.',
  [
    ['gibbascrapz', 0, 0],
    ['+gun', 3, 0, 'Gun'],
  ],
  [
    ['+open', 1, 0],
    'Forward',
    'Two hexes away',
    'The tank already has a shot on arrival. Judge range from the spawn, not from Gibbascrapz.',
  ],
  [['+open', -1, 0], 'Rear', 'Four hexes away', 'The crew is one hex beyond range. The tank has to wait to move.'],
);
next(
  'Octarius Mirror',
  'stop-the-grots',
  'burchard',
  ['Boltstorm'],
  'Stop two Grot calls',
  'Where should Burchard aim to wound both full-Health Grots?',
  'All three are within two hexes. Each Boltstorm hit wounds but does not kill. Only full-Health Grots can call another.',
  [['burchard', 0, 0]],
  [
    ['+ork', 2, -1, 'Hurt'],
    'Wounded Grot',
    'Both calls stopped',
    'The wounded Grot touches both full-Health Grots. Boltstorm reaches both neighbours and stops both calls.',
  ],
  [
    ['+ork', 2, 0, 'Full'],
    'First full Grot',
    'One still ready',
    'The other full Grot is two hexes from this target and escapes the splash.',
  ],
  [
    ['+ork', 2, -2, 'Full'],
    'Second full Grot',
    'One still ready',
    'Only the wounded Grot is adjacent to this target. One call remains possible.',
  ],
);
next(
  'Octarius Mirror',
  'push-past-the-tank',
  'godswyl',
  ['ThunderousAssault'],
  'Check the landing after a push',
  'Which push leaves Godswyl outside the tank’s three-hex reach?',
  'Both Boyz survive and can be pushed. Godswyl follows onto the old target hex. The Grot Tank stays still.',
  [
    ['godswyl', 0, 0],
    ['+gun', 3, 0, 'Tank'],
  ],
  [
    ['+ork', -1, 0],
    'Far Boy',
    'Four hexes away',
    'Godswyl follows into the vacated hex on the far side, outside the tank’s range.',
  ],
  [
    ['+ork', 1, 0],
    'Near Boy',
    'Two hexes away',
    'The Boy moves away but Godswyl takes his old place, well inside the firing zone.',
  ],
);
next(
  'Saim-Hann Mirror',
  'choose-bolter',
  'toth',
  ['InfernalPacts', 'HellfyreMissileRack'],
  'Trigger Infernal Pacts',
  'Which action adds a Psychic hit from Abraxas?',
  'Toth is beside Abraxas and the enemy is two hexes away. Compare a normal shot with the active.',
  [
    ['abraxas', 0, 1],
    ['+enemy', 2, 0],
  ],
  [
    ['toth', 0, 0],
    'Normal shot',
    'Extra Psychic hit',
    'A normal ranged attack from the adjacent Chaos ally gets the extra hit.',
  ],
  [
    ['+open', -1, 1],
    'Missile rack',
    'No bonus hit',
    'The missile rack is an active ability. It can exploit earlier Psychic damage, but it does not receive this bonus.',
  ],
);
next(
  'Saim-Hann Mirror',
  'second-attacker',
  'yazaghor',
  ['Hero'],
  'Keep a second shot',
  'The Harlequin blocked the first attack and moved to the marked tile. Who can still shoot it?',
  'Both allies are stationary with a range of two. The first block ended the previous attack. Count from the new position.',
  [
    ['+enemy', 0, 0, 'Now'],
    ['+open', -1, 0, 'Old'],
  ],
  [
    ['yazaghor', 2, 0],
    'Yazaghor',
    'In range',
    'Yazaghor has a fresh two-hex attack. Plan the backup shot before committing the first one.',
  ],
  [
    ['toth', -3, 0],
    'Toth',
    'Too far',
    'Toth was two hexes from the original position. His normal shot is now one hex short.',
  ],
);

// Short decisions drawn from the difficult-stage cards. These isolate one
// mechanic rather than reproducing a particular level or assuming a gear rank.
next(
  'Indomitus',
  'intercept-the-infiltrator',
  'certus',
  ['Infiltrate', 'Overwatch'],
  'Slip past Imospekh',
  'Which move keeps Imospekh’s Overwatch ready to hit the next hero?',
  'Either hero can enter his two-hex range. No one is going to attack or engage him in melee. Both moves would survive a shot.',
  [['-imospekh', 0, 0, 'OW']],
  [
    ['certus', -3, 1],
    'Move Certus',
    'Still armed',
    'Certus has Infiltrate. He slips past the reaction and leaves it ready. Plan a separate crossing for Varro.',
  ],
  [
    ['tigurius', 3, 0],
    'Move Varro',
    'Shot spent',
    'Varro takes a hit. Because he lives, the Overwatch chain stops.',
  ],
);
next(
  'Indomitus',
  'burn-before-landing',
  'vindicta',
  ['FireOfAbsolution'],
  'Keep Bellator out of the Fire',
  'Who should go first if both attacks must hit the same Warrior?',
  'Vindicta can shoot now. Bellator plans to fly next to the Warrior for a melee attack. The Warrior will survive either first attack.',
  [['+warrior', 0, 0]],
  [
    ['vindicta', 2, -1],
    'Vindicta',
    'Clear blast',
    'Her ranged splash hits every adjacent unit. Shoot while the landing is empty, then check for Fire.',
  ],
  [
    ['bellator', -2, 0],
    'Bellator',
    'Caught in the blast',
    'After Bellator lands he is a neighbour too. Friendly units can take the splash.',
  ],
);
next(
  'Indomitus Mirror',
  'vindicta-gap',
  'makhotep',
  ['FireOfAbsolution'],
  'Step out of Vindicta’s splash',
  'Which destination keeps Makhotep clear when Vindicta fires at Aleph-Null?',
  'Aleph-Null is the locked target. Both positions are free. Ignore future movement and Fire on the ground.',
  [
    ['-vindicta', 2, 0],
    ['aleph-null', 0, 0],
    ['makhotep', -2, 0],
  ],
  [
    ['+open', -2, 1],
    'Leave a gap',
    'Outside the blast',
    'There are two hexes to Aleph-Null. The splash stops at the first ring around the target.',
  ],
  [
    ['+open', -1, 1],
    'Move beside it',
    'Both take damage',
    'Vindicta’s shot hits every neighbour of her target. Makhotep would be one of them.',
  ],
);
next(
  'Indomitus Mirror',
  'certus-through-the-line',
  'imospekh',
  ['Infiltrate', 'Overwatch'],
  'Spot the Overwatch bypass',
  'Which enemy could enter Imospekh’s range without drawing his shot?',
  'The next enemy enters range two in clear sight. Neither enemy will attack until after that move.',
  [['imospekh', 0, 0, 'OW']],
  [
    ['-certus', 3, -1],
    'Certus',
    'No reaction',
    'Infiltrate lets Certus cross the line. Keep another answer for him even with Imospekh ready.',
  ],
  [
    ['+guard', -3, 2],
    'Guardsman',
    'Reaction fires',
    'This Guardsman has no Infiltrate. Imospekh can react as soon as he enters range.',
  ],
);
next(
  'Fall of Cadia',
  'break-creed-escort',
  'haarken',
  ['SwornProtector'],
  'Predict Kell’s interception',
  'Which hex will Creed occupy after Haarken attacks him?',
  'Kell has already appeared. He starts beside Creed and both survive the hit. Plan the second attack from Archimatos before you commit.',
  [
    ['haarken', 0, 0],
    ['archimatos', 3, 0],
  ],
  [
    ['+enemy', 1, -1, 'Kell'],
    'Kell’s hex',
    'Creed moves',
    'Kell swaps places with Creed to take the hit. Creed is now three hexes from Archimatos, beyond his normal range.',
  ],
  [
    ['-creed', 1, 0],
    'Creed’s hex',
    'Kell takes this hex',
    'The adjacent protector changes both positions. Move Archimatos or remove Kell first to get a clear shot.',
  ],
);
next(
  'Fall of Cadia',
  'close-the-last-gap',
  'angrax',
  ['GeminaeSuperia'],
  'Deny a Gemina',
  'Where can Angrax stand to leave Celestine no room for a new guard?',
  'One Gemina can still appear. The rocks block four neighbours and Haarken holds another. Angrax moves before the attack.',
  [
    ['-celestine', 0, 0],
    ['haarken', 0, 1],
    ['+rock', -1, 1],
    ['+rock', -1, 0],
    ['+rock', 0, -1],
    ['+rock', 1, -1],
  ],
  [
    ['+open', 1, 0],
    'Close the ring',
    'No free neighbour',
    'Angrax fills the last adjacent hex. Geminae Superia needs an empty one to intercept.',
  ],
  [
    ['+open', 2, 0],
    'Stay back',
    'A guard can appear',
    'The gap next to Celestine is enough for one more interception.',
  ],
);
next(
  'Fall of Cadia Mirror',
  'shield-the-second-havoc',
  'thaddeus',
  ['SuppressiveFire', 'Nightshroud'],
  'Cover the other Havoc',
  'Which Havoc needs Thaddeus’s shot before Sibyll steps onto the marked hex?',
  'Kut started beside Sibyll and will engage the gun marked Kut using Infiltrate. Each Havoc covers two hexes. Thaddeus can suppress either from here.',
  [
    ['kut', -2, 2],
    ['sibyll', -1, 2],
    ['+open', 0, 0, 'Goal'],
    ['thaddeus', 0, -1],
  ],
  [
    ['+havoc', 2, 0, 'Free'],
    'Free gun',
    'Both quiet',
    'Kut ties up one Havoc. Suppress the other so Sibyll can cross without a reaction.',
  ],
  [
    ['+havoc', -2, 0, 'Kut'],
    'Kut’s gun',
    'One gun still up',
    'Both allies spent their answer on the same gun. The second still covers the crossing.',
  ],
);
next(
  'Fall of Cadia Mirror',
  'suppress-the-havoc',
  'thaddeus',
  ['SuppressiveFire', 'TerminatorArmour'],
  'Choose the suppressible enemy',
  'Who loses Overwatch to a Suppressive Fire hit?',
  'Both enemies are three hexes away in clear sight. The Chaos Terminator is immune to Suppression. The Havoc is covering the next move.',
  [['thaddeus', 0, 0]],
  [
    ['+havoc', -3, 2, 'OW'],
    'Havoc',
    'Safe approach',
    'A normal shot suppresses the gun. Check for other firing lines before moving Sibyll.',
  ],
  [
    ['+enemy', 3, 0, 'Term'],
    'Terminator',
    'Gun still armed',
    'A hit on the Terminator leaves the Havoc free to fire. Spend the suppression on the gun.',
  ],
);
next(
  'Octarius',
  'watch-the-burrow',
  'gibbascrapz',
  ['Hero'],
  'Save hits for the Rippers',
  'Which attack can finish the four remaining swarm members in melee?',
  'The Rippers have surfaced beside both Orks. Each hit removes one member. Count only the base melee weapon, with no extra hits or follow-ups.',
  [['+ripper', 0, 0, '4']],
  [
    ['gibbascrapz', -1, 0, '4 hits'],
    'Gibbascrapz',
    'All four removed',
    'Four hits can remove four swarm members. Keep a multi-hit attack near a vulnerable Ork while Rippers are underground.',
  ],
  [
    ['snappawrecka', 0, 1, '3 hits'],
    'Snappawrecka',
    'One survives',
    'Three base hits only remove three members, even if the damage of each hit is high.',
  ],
);
next(
  'Octarius Mirror',
  'rippers-at-the-banner',
  'burchard',
  ['Boltstorm'],
  'Rescue the banner from Rippers',
  'Whose normal attack has three separate hits for the Rippers?',
  'Three swarm members have surfaced beside Thoread. Each hit kills one member. Burchard can shoot and Godswyl can move into melee. Ignore passive attacks.',
  [
    ['+ripper', 0, 0, '3'],
    ['thoread', -1, 0],
  ],
  [
    ['burchard', 1, 1, '3 hits'],
    'Burchard',
    'Swarm cleared',
    'Fire from two hexes. Three ranged hits can remove the last three swarm members.',
  ],
  [
    ['godswyl', -2, 1, '1 hit'],
    'Godswyl',
    'Too few hits',
    'Godswyl’s base melee attack has one hit. Even one extra banner hit would leave a survivor.',
  ],
);
next(
  'Octarius Mirror',
  'warrior-cleave',
  'thoread',
  ['AstartesBanner'],
  'Avoid the Warrior’s second hit',
  'Where can Thoread stay beside Burchard without taking the Warrior’s follow-up?',
  'The Warrior attacks Burchard. It can hit a second enemy touching both of them. Both positions grant the banner bonus.',
  [
    ['burchard', 0, 0],
    ['+enemy', 1, 0, 'Claw'],
  ],
  [
    ['+open', -1, 0],
    'Behind Burchard',
    'Safe support',
    'Thoread touches Burchard and is two away from the Warrior. Keep the bonus without sharing the hit.',
  ],
  [
    ['+open', 1, -1],
    'Between them',
    'Shared neighbour',
    'This position touches the Warrior and its target. The extra attack can reach Thoread.',
  ],
);
next(
  'Saim-Hann',
  'all-is-dust',
  'eldryon',
  ['Psyker'],
  'Pierce All Is Dust',
  'Which ranged attack keeps its normal pierce against this Rubric Marine?',
  'All Is Dust reduces pierce of 35% or less to 1%. Eldryon uses Psychic damage. Calandis uses Energy damage.',
  [['+rubric', 0, 0]],
  [
    ['eldryon', 2, 0, '100%'],
    'Eldryon',
    'Full pierce',
    'Psychic damage clears the threshold. Save the Energy shot for a target such as a Pink Horror.',
  ],
  [
    ['calandis', -3, 1, '30%'],
    'Calandis',
    'Reduced to 1%',
    'Energy is below the cut-off. A long shot may be safe, but the armour will blunt it.',
  ],
);
next(
  'Saim-Hann',
  'one-ghost-left',
  'aethana',
  ['Flying'],
  'Find the right time ghost',
  'Which ghost must Aethana occupy before Eldryon finishes the wounded Terminator?',
  'Each unit left a ghost at its previous position. The tags pair the two enemies with their own ghosts. Toth is staying alive this turn.',
  [
    ['aethana', 0, 0],
    ['+enemy', 2, 0, 'Term'],
    ['-toth', -1, 1, 'Toth'],
    ['eldryon', 2, -2],
  ],
  [
    ['+open', 1, 0, 'Term'],
    'Terminator’s ghost',
    'One life only',
    'Stand on the old hex of the actual target. Eldryon can finish it without a revival.',
  ],
  [
    ['+open', -1, 0, 'Toth'],
    'Toth’s ghost',
    'Wrong ghost',
    'Toth loses his return, but the Terminator still has an empty ghost to use.',
  ],
);
next(
  'Saim-Hann Mirror',
  'flee-the-warlock',
  'toth',
  ['SuppressiveFire'],
  'Remove the Warlock’s protection',
  'Which kill removes the protection that stops both Guardians fleeing?',
  'The Warlock protects both adjacent Guardians from Battle Fatigue. Toth can finish either marked target. No other Warlock is in reach.',
  [
    ['toth', 0, 0],
    ['+enemy', 2, -2, 'Guard'],
  ],
  [
    ['+enemy', 2, -1, 'Lock'],
    'Warlock',
    'The Guardians can flee',
    'Remove the Warlock first. The Guardians can now fail a Battle Fatigue check, although flight is never guaranteed.',
  ],
  [
    ['+enemy', 2, 0, 'Guard'],
    'Guardian',
    'Protection remains',
    'The Warlock still protects the surviving Guardian. A kill alone cannot make it flee while that protection lasts.',
  ],
);

// The ten attack cores each have a direct route from the corresponding guide.
next(
  'Guild War',
  'hollan-before-judh',
  'hollan',
  ['TwistedScience', 'HeroicFusillade'],
  'Prepare Judh’s burst at full Health',
  'Who should act first to improve Judh’s damage?',
  'Judh is at full Health beside Hollan. She has never received Twisted Science and her burst is ready.',
  [['+guard', 2, 0]],
  [
    ['hollan', 0, 1],
    'Heal Judh',
    'Buff ready',
    'Hollan can heal an unaffected ally at full Health. Judh gets the Genestealer Cults damage bonus before her burst.',
  ],
  [
    ['judh', 0, 0],
    'Fire now',
    'Unbuffed attack',
    'Using the burst first leaves no way to apply the bonus to those hits.',
  ],
);
next(
  'Guild War',
  'imperial-rescue',
  'isabella',
  ['RitesOfRestoration'],
  'Choose a resurrection candidate',
  'Which fallen unit can return beside Isabella?',
  'Two Imperial characters have been defeated. The portraits mark their old positions. One free adjacent hex remains for the resurrection.',
  [
    ['isabella', 0, 0],
    ['+rock', 1, -1],
    ['+rock', 1, 0],
    ['+rock', -1, 0],
    ['+rock', 0, 1],
    ['+rock', -1, 1],
  ],
  [
    ['dreir', 2, 0],
    'Dreir',
    'Eligible character',
    'Dreir is a non-Mechanical Imperial character. He returns beside Isabella and cannot act this turn.',
  ],
  [
    ['actus', -2, 1],
    'Actus',
    'Mechanical',
    'Actus is Imperial, but Rites of Restoration excludes Mechanical units.',
  ],
);
next(
  'Guild War',
  'prime-the-cannon',
  'typhus',
  ['PlagueWind', 'HellfyreMissileRack'],
  'Prime two missile targets',
  'Which attack should open the turn to give Toth two bonus missiles?',
  'Both defenders survive. They are adjacent. Neither has taken Psychic damage yet. Toth can aim at the near defender.',
  [
    ['+guard', 0, 0],
    ['+guard', 0, -1],
  ],
  [
    ['typhus', -2, 0],
    'Plague Wind',
    'Two marked',
    'Plague Wind hits the target and its neighbour with Psychic damage. Toth can now hit both again with his missile rack.',
  ],
  [
    ['toth', 2, 0],
    'Missile rack',
    'No bonus targets',
    'Toth checks earlier Psychic damage when he fires. Plague Wind has to land first.',
  ],
);
next(
  'Guild War',
  'chronometron-stun',
  'thothmek',
  ['Chronometron'],
  'Distinguish a summon from a character',
  'Which enemy will be Stunned by Chronometron?',
  'The summoned Guardsman and Varro are each two hexes from Thothmek. Neither has an immunity.',
  [['thothmek', 0, 0]],
  [
    ['+guard', -2, 1, 'Summon'],
    'Guardsman',
    'Stunned',
    'A Summon within two hexes gets Stunned instead of Suppressed.',
  ],
  [
    ['-tigurius', 2, 0],
    'Varro',
    'Suppressed',
    'Varro is a character. He takes the usual Suppression, leaving the Stun for the summon.',
  ],
);
next(
  'Guild War',
  'pin-the-gunner',
  'ramus',
  ['SpecialIssueCombiMelta'],
  'Spend the three-hex shot',
  'Which firing hex lets Ramus Suppress the gunner with a normal attack?',
  'The target survives. Both firing positions have clear sight. Silence the gun before the next ally moves.',
  [['+havoc', 0, 0, 'OW']],
  [
    ['+open', 3, -1],
    'Three away',
    'Gun suppressed',
    'The combi-melta applies Suppression at exactly three hexes. The next ally can cross.',
  ],
  [
    ['+open', 0, 2],
    'Two away',
    'Extra hit instead',
    'Two hexes earns a Bolter hit. It does not switch off Overwatch.',
  ],
);
next(
  'Guild War',
  'fresh-after-swap',
  'archimatos',
  ['MasterOfTheTutelaries', 'SorcerousFacade'],
  'Save a hit for the second landing',
  'Who can add a Psychic hit after Yazaghor has finished the swap?',
  'Abraxas still has a free neighbour. Yazaghor has already attacked and swapped. Archimatos has not acted. The wounded Guard will survive.',
  [
    ['abraxas', 0, 1],
    ['+guard', 0, 0],
  ],
  [
    ['archimatos', -2, 1],
    'Archimatos',
    'Another trigger',
    'His fresh Psychic attack can trigger a Screamer beside Abraxas at the new location.',
  ],
  [
    ['yazaghor', 2, 0],
    'Yazaghor',
    'Already spent',
    'Yazaghor attacks before swapping. That attack cannot trigger a second summon after landing.',
  ],
);
next(
  'Guild War',
  'death-guard-finish',
  'maladus',
  ['FlailSwing', 'Narthecium'],
  'Take away Incisus’s rescue',
  'Which attack prevents Incisus from returning the adjacent Guardsman?',
  'Both attacks are lethal. The ordinary one falls short of Overkill. Incisus can still rescue a neighbour this turn.',
  [
    ['-incisus', 1, 0],
    ['+guard', 0, 0],
  ],
  [
    ['maladus', -1, 0],
    'Flail Swing',
    'Forced Overkill',
    'A unit defeated by Flail Swing is always Overkilled. Incisus cannot return this Guardsman.',
  ],
  [
    ['abaddon', 0, 1],
    'Normal attack',
    'Rescue available',
    'Incisus is adjacent and the normal attack does not Overkill. A lethal hit alone leaves the rescue open.',
  ],
);
next(
  'Guild War',
  'howl-normal-only',
  'ragnar',
  ['WarHowl', 'KillMaimBurn'],
  'Choose a War Howl attack',
  'Which action can use the normal melee damage bonus from War Howl?',
  'Ragnar has howled. Khârn has a single adjacent enemy. Compare only the first attack.',
  [
    ['kharn', 0, 0],
    ['ragnar', -1, 0],
  ],
  [
    ['+guard', 1, 0],
    'Normal melee',
    'Howl applies',
    'Khârn has no normal ranged weapon. A normal melee attack uses the bonus.',
  ],
  [
    ['+open', 0, 1],
    'Kill! Maim! Burn!',
    'No normal hit',
    'The active starts with an ability attack. War Howl boosts normal melee attacks.',
  ],
);

// Boss encounters with a fixed sequence, target or consequence to identify.
next(
  'Indomitus',
  'march-of-the-flayed-one',
  'certus',
  ['RelentlessMarch'],
  'Count the extra step',
  'Which hex keeps Certus out of melee?',
  'The Flayed One starts next to Makhotep. It normally moves three hexes. Relentless March adds one and the path is clear.',
  [
    ['-makhotep', -1, 0],
    ['+enemy', 0, 0, 'Flay'],
  ],
  [
    ['+open', 5, 1],
    'Six hexes',
    'One step short',
    'It can move four and hit an adjacent enemy. Certus needs six hexes of separation.',
  ],
  [
    ['+open', 5, 0],
    'Five hexes',
    'In melee',
    'It moves four, then strikes the fifth hex. Remember the extra step from Makhotep.',
  ],
);
next(
  'Indomitus',
  'beat-the-claw',
  'certus',
  ['FabricatorClawArray'],
  'Choose a wound that will stick',
  'Which Warrior can Certus wound without the claw repairing it?',
  'Both start healthy and will survive the shot. Aleph-Null stays in place. Only its passive repair matters here.',
  [
    ['certus', 0, 0],
    ['-aleph-null', 3, -1],
  ],
  [
    ['+warrior', -2, 1],
    'Isolated Warrior',
    'Outside the claw',
    'The passive repair only reaches adjacent Mechanical units. The distant Warrior keeps the wound.',
  ],
  [
    ['+warrior', 2, 0],
    'Near the claw',
    'Repair in reach',
    'This Warrior is the only wounded neighbour. The claw can undo the damage at the end of the turn.',
  ],
);
next(
  'Fall of Cadia Mirror',
  'caught-by-angrax',
  'sibyll',
  ['HatefulAssault'],
  'Leave without a reaction',
  'Which retreat avoids Hateful Assault?',
  'Each hero wants to retreat one step away from Angrax. Neither has a way to ignore his passive.',
  [['-angrax', 0, 0]],
  [
    ['sibyll', 2, -1],
    'Move Sibyll',
    'No reaction',
    'Sibyll starts two hexes away. Hateful Assault checks the hex a unit leaves.',
  ],
  [
    ['kut', -1, 1],
    'Move Kut',
    'Reaction triggered',
    'Kut starts beside Angrax. Moving farther away still triggers the hit.',
  ],
);
next(
  'Octarius',
  'after-the-shove',
  'gibbascrapz',
  ['ThunderousAssault'],
  'Plan for Godswyl’s follow-up',
  'Where should Gibbascrapz wait to repair the survivor and stay away from Godswyl?',
  'Godswyl will push Boss one step straight back and take his place. Boss survives. Leave the landing hex open.',
  [
    ['-godswyl', -1, 0],
    ['gulgortz', 0, 0],
    ['+open', 1, 0, 'Land'],
  ],
  [
    ['+open', 2, 0],
    'Behind the landing',
    'Ready to repair',
    'Gibbascrapz will be one hex from Boss and two from Godswyl once the shove is complete.',
  ],
  [
    ['+open', 0, 1],
    'At the old flank',
    'Exposed to Godswyl',
    'Godswyl steps into the old position of Boss. The repairer is now next to both of them.',
  ],
);
next(
  'Octarius',
  'outside-the-crusade',
  'snappawrecka',
  ['CrusadeOfWrath'],
  'Pull one Initiate away',
  'Which Initiate missed the melee bonus?',
  'Helbrecht has just used Crusade of Wrath. These are their positions at activation. Snappawrecka can shoot either one.',
  [
    ['-helbrecht', 0, 0],
    ['snappawrecka', 2, 2],
  ],
  [
    ['+enemy', 3, 0, 'Blade'],
    'Outer Initiate',
    'No boost',
    'Three hexes is outside the effect. This is the safer Initiate to draw into melee.',
  ],
  [
    ['+enemy', 0, 2, 'Blade'],
    'Inner Initiate',
    'Stronger melee',
    'This one was inside two hexes when Helbrecht activated. The boost lasts this round and the next.',
  ],
);
next(
  'Octarius Mirror',
  'scratch-the-armour',
  'burchard',
  ['PowerTrip'],
  'Break Power Trip',
  'Where should Burchard put the only shot to prevent extra hits and Armour loss?',
  'Both Orks are about to make normal attacks. Snappawrecka has full Health. Your shot wounds either target and no repair is available.',
  [['burchard', 0, 0]],
  [
    ['-snappawrecka', -2, 1, 'Full'],
    'Snappawrecka',
    'Bonus lost',
    'Even a small wound removes the full-Health extra hit and Armour reduction. His normal attacks still ignore some Armour.',
  ],
  [
    ['+ork', 2, -1, 'Boy'],
    'Ork Boy',
    'Power Trip ready',
    'The Boy is too far from Snappawrecka for Boltstorm to splash onto him. The full-Health bonus stays active.',
  ],
);
next(
  'Octarius Mirror',
  'boss-before-the-rush',
  'godswyl',
  ['Waaagh'],
  'Crowd the Boyz out',
  'Where can Godswyl reduce the number of Boyz before the charge?',
  'Boss has not moved. He can call two Boyz beside him before he charges. Four neighbouring hexes are already blocked.',
  [
    ['-gulgortz', 0, 0],
    ['+rock', -1, 0],
    ['+rock', 0, -1],
    ['+rock', -1, 1],
    ['+rock', 1, -1],
  ],
  [
    ['+open', 0, 1],
    'Close a neighbour',
    'One Boy fits',
    'Only one adjacent hex stays free. The summon happens before the charge.',
  ],
  [
    ['+open', 2, 0],
    'Block farther out',
    'Two Boyz fit',
    'The two empty neighbours can both be used. A block farther along the charge comes too late.',
  ],
);
next(
  'Saim-Hann',
  'count-the-flames',
  'eldryon',
  ['Doombolt'],
  'Count the burning hexes',
  'Which ally takes all five hits of Doombolt?',
  'Two hexes are on Fire. Doombolt starts at three hits and adds one per burning hex anywhere. The two heroes shown are the only possible victims.',
  [
    ['-ahriman', 0, 0],
    ['+warning', 0, -2, 'Fire'],
    ['+warning', -3, 1, 'Fire'],
  ],
  [
    ['eldryon', -2, 0],
    'Eldryon',
    'Five hits',
    'Eldryon alone is within two hexes. Even the fire outside that range adds a hit.',
  ],
  [
    ['calandis', 3, -1],
    'Calandis',
    'Outside Doombolt',
    'Fire anywhere adds hits, but only enemies within two hexes share them. Calandis is three away.',
  ],
);
