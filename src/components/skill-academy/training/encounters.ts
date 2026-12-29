// Reduce the mistake described on a difficult stage to one observable choice.
// Positions are small practice examples. They do not depend on the coordinates,
// deployment order or damage roll from a particular player's replay.
import { decision, type Pick, type Spot } from './decisions.ts';
import type { Skill } from '../records.ts';
import type { Drill } from './field.ts';

export const encounters: Drill[] = [];
function lesson(track: string) {
  return (
    key: string,
    lead: string,
    skill: Skill,
    rule: string,
    goal: string,
    question: string,
    setup: string,
    fixed: Spot[],
    win: Pick,
    miss: Pick,
    third?: Pick,
    unplaced?: string[],
  ) => {
    const map = decision(
      track,
      key,
      lead,
      rule.split(' '),
      goal,
      question,
      setup,
      fixed,
      win,
      miss,
      third,
      unplaced,
    );
    map.skill = skill;
    encounters.push(map);
  };
}
const ind = lesson('Indomitus');
ind(
  'certus-two-ranges',
  'certus',
  'positioning',
  'Hero',
  'Shoot without chasing the Flayed One',
  'Where can Certus fire on the Flayed One without a return shot from the Warrior?',
  'The Warrior will stand still and shoots up to two hexes. Certus wants a clear ranged shot from two or three.',
  [
    ['+enemy', 0, 0, 'Flay'],
    ['+warrior', 1, 0],
  ],
  [
    ['+open', -2, 0],
    'Near flank',
    'Two out, three back',
    'The Flayed One is two away. The extra step to the Warrior puts Certus beyond its reach.',
    [[0, 0]],
  ],
  [
    ['+open', 0, 2],
    'Far flank',
    'Return fire',
    'The Flayed One is in reach, but the Warrior is also two hexes away.',
    [[1, 0]],
  ],
  [
    ['+open', -4, 1],
    'Rear hex',
    'Lost the shot',
    'The Warrior cannot hit Certus here. The Flayed One is four hexes away, beyond his rifle.',
  ],
);
ind(
  'spread-against-thutmose',
  'tigurius',
  'survival',
  'HarbingerOfDestruction',
  'Leave Thutmose one target',
  'Where should Varro stand so only Bellator is in reach of the active?',
  'Bellator is committed. Thutmose has already moved. He can hit up to five enemies within two hexes.',
  [
    ['-thutmose', 0, 0],
    ['bellator', 1, 0],
  ],
  [
    ['+open', 2, 1],
    'Three away',
    'One target',
    'Both neighbours and enemies two steps out are in reach. The third ring keeps Varro clear.',
  ],
  [
    ['+open', 2, 0],
    'Behind Bellator',
    'Two targets',
    'Bellator cannot screen this active. Both heroes are within two hexes.',
  ],
  [
    ['+open', 0, -2],
    'Other flank',
    'Two targets',
    'Spreading the heroes apart does not help if both stay in the two-hex area.',
  ],
);
ind(
  'protect-certus-first',
  'bellator',
  'targeting',
  'Hero',
  'Cover Certus before chasing Scarabs',
  'Which enemy should Bellator finish to keep the Deathmark from shooting Certus?',
  'Bellator can reach and kill either enemy. Only a stationary Deathmark can hurt Certus this turn. The swarm has already split.',
  [
    ['bellator', 0, 0],
    ['certus', -3, 0],
  ],
  [
    ['+deathmark', -1, 0],
    'Deathmark',
    'Sniper removed',
    'Certus is two hexes from the sniper. Clear it now and leave the spent swarm for the next turn.',
    [[-3, 0]],
  ],
  [
    ['+foeSwarm', 3, -1],
    'Scarabs',
    'Sniper stays',
    'Flying after the swarm leaves an undisturbed Deathmark in range of Certus.',
  ],
);
ind(
  'finish-before-orb',
  'certus',
  'targeting',
  'ResurrectionOrb',
  'Stop a growing Resurrection Orb',
  'Which finishing shot prevents the next wave of Warriors?',
  'Both targets are wounded. Either shot will finish its target. Anuphet acts next, has room beside him and still has the Orb.',
  [['certus', 0, 0]],
  [
    ['-anuphet', 3, 0],
    'Anuphet',
    'No Orb',
    'Removing Anuphet stops the summon entirely, even if several Warriors were ready.',
  ],
  [
    ['+warrior', -2, 0],
    'Warrior',
    'Bigger summon',
    'Another defeated Mechanical unit can add a Warrior to the Orb. The caster still gets to act.',
  ],
);
ind(
  'range-before-the-burrower',
  'certus',
  'targeting',
  'Hero',
  'Reserve the sniper shot for the Destroyer',
  'Who needs the ranged attack before Bellator commits?',
  'An Ophydian Destroyer takes less damage in melee. Certus has one ranged shot. Bellator can finish the other target. Anuphet has already spent his Orb.',
  [
    ['certus', 0, 0],
    ['bellator', 1, 0],
  ],
  [
    ['+enemy', 0, 3, 'Drill'],
    'Destroyer',
    'Bypass the melee reduction',
    'Use the rifle on the Destroyer while Certus still has room. Bellator can reach Anuphet.',
  ],
  [
    ['-anuphet', 3, -1],
    'Anuphet',
    'Harder follow-up',
    'This leaves Bellator facing the melee reduction. Save the shot for the target he will struggle to finish.',
  ],
);

const mirror = lesson('Indomitus Mirror');
mirror(
  'space-beside-bellator',
  'imospekh',
  'summons',
  'ScarabHive',
  'Leave two gaps at Bellator',
  'Where can Imospekh wait without costing Aleph-Null a Piercing attack?',
  'Aleph-Null will release two Scarabs beside Bellator. Three rocks and Aleph-Null occupy four neighbouring hexes.',
  [
    ['-bellator', 0, 0],
    ['aleph-null', 1, 0],
    ['+rock', -1, 0],
    ['+rock', 0, -1],
    ['+rock', 1, -1],
  ],
  [
    ['+open', -2, 1],
    'Stand back',
    'Two swarms',
    'Both free neighbours stay open. Both swarms get the Piercing attack on arrival.',
  ],
  [
    ['+open', -1, 1],
    'Close from behind',
    'One swarm',
    'The move takes one of the two remaining landing hexes. The second Piercing attack is lost.',
  ],
  [
    ['+open', 0, 1],
    'Take the flank',
    'One swarm',
    'This is also beside Bellator. There is only one free neighbour after the move.',
  ],
);
mirror(
  'plug-the-flight-path',
  'makhotep',
  'positioning',
  'Flying',
  'Seal the Inceptor landing',
  'Where should Makhotep end to deny an Inceptor melee contact with Imospekh?',
  'An Inceptor can fly over the rocks and reach either marked hex. It needs an empty hex next to Imospekh to attack. Aleph-Null is already in place.',
  [
    ['imospekh', 0, 0],
    ['aleph-null', 1, -1],
    ['+rock', -1, 0],
    ['+rock', 0, -1],
    ['+rock', -1, 1],
    ['+rock', 0, 1],
    ['+enemy', 3, -1, 'Jump'],
  ],
  [
    ['+open', 1, 0],
    'Beside Imospekh',
    'Landing closed',
    'Makhotep occupies the only free neighbour. The Inceptor cannot finish its move on an occupied hex.',
  ],
  [
    ['+open', 2, 0],
    'On the approach',
    'Room to land',
    'The Inceptor can fly past Makhotep and land in the empty hex beside Imospekh.',
    [[1, 0]],
  ],
);
mirror(
  'incisus-beside-varro',
  'imospekh',
  'turn-order',
  'Narthecium',
  'Remove the rescue before Varro',
  'Who should Imospekh finish first so both enemies fall this turn?',
  'Both enemies are wounded. Imospekh and Makhotep each have a lethal shot at either one. Neither can Overkill. Incisus has not rescued anyone.',
  [
    ['imospekh', 0, 0],
    ['makhotep', 1, -1],
  ],
  [
    ['-incisus', 1, 1],
    'Incisus',
    'Two kills possible',
    'Incisus cannot rescue himself. With the healer gone, the next shot can finish Varro.',
  ],
  [
    ['-tigurius', 0, 2],
    'Varro',
    'Varro returns',
    'Incisus is adjacent and the shot is not an Overkill. A rescue would leave two enemies and only one attack.',
    [[1, 1]],
  ],
);
mirror(
  'one-lane-still-armed',
  'imospekh',
  'overwatch',
  'Overwatch',
  'Recheck both sniper lanes',
  'Certus has fired. Where can Imospekh step without triggering another shot?',
  'The Eliminator still has three-hex Overwatch. Certus has spent his shot. Compare only these two destinations on open ground.',
  [
    ['-certus', -2, 0, 'Spent'],
    ['+gun', 2, 0, 'OW'],
  ],
  [
    ['+open', -2, 1],
    'Near Certus',
    'Outside the live lane',
    'The remaining Eliminator is four hexes away. Certus has already reacted.',
  ],
  [
    ['+open', 0, -1],
    'Between the guns',
    'Second reaction',
    'The Eliminator is only three hexes away. Spending Certus’s shot did not disarm the other gun.',
    [[2, 0]],
  ],
);
mirror(
  'save-piercing-for-inceptors',
  'aleph-null',
  'turn-order',
  'ScarabHive',
  'Save the Piercing attacks',
  'When should Aleph-Null commit Scarab Hive?',
  'A regular attack will finish the Eliminator. The armoured Inceptor arrives next turn with room for both swarms. The normal attack will struggle against it.',
  [['aleph-null', 0, 0]],
  [
    ['+enemy', 3, 0, 'Next'],
    'Save for Inceptor',
    'Armour bypassed',
    'Both swarms use Piercing as they arrive. Spend those hits on the armoured Inceptor and use a normal attack now.',
  ],
  [
    ['+gun', 1, 0, 'Now'],
    'Use on Eliminator',
    'Piercing spent',
    'The swarms only get Piercing on arrival. They revert to their regular damage type afterward.',
  ],
);
mirror(
  'leave-anuphet-an-exit',
  'makhotep',
  'summons',
  'ResurrectionOrb',
  'Save the last revival hex',
  'Where can Makhotep wait without blocking Anuphet’s revival?',
  'Aleph-Null is down. Anuphet has a revival ready. Rocks and Imospekh occupy five of the six neighbours.',
  [
    ['anuphet', 0, 0],
    ['imospekh', -1, 0],
    ['+rock', 0, -1],
    ['+rock', -1, 1],
    ['+rock', 0, 1],
    ['+rock', 1, 0],
  ],
  [
    ['+open', 2, -1],
    'Outer ring',
    'One opening',
    'The hex beside Anuphet stays free. Aleph-Null has a place to return.',
  ],
  [
    ['+open', 1, -1],
    'Beside Anuphet',
    'Revival blocked',
    'This occupies the only empty neighbour. The Orb needs somewhere to put the returning character.',
  ],
);

const cadia = lesson('Fall of Cadia');
cadia(
  'shorten-the-barrage-clock',
  'archimatos',
  'turn-order',
  'Incursion BasiliskBarrage',
  'Beat the barrage clock',
  'Which action can stop the next barrage?',
  'Thaddeus has not fired his active. He can stay still. The Vox-caster has just acted. The target of Incursion will fall to its first Bloodletter.',
  [['archimatos', 0, 0]],
  [
    ['-thaddeus', 2, 0],
    'Summon on Thaddeus',
    'Barrage stopped',
    'Incursion reaches two hexes. Take Thaddeus out now, before another round improves his aim.',
  ],
  [
    ['+guard', -2, 1, 'Vox'],
    'Summon on the caller',
    'Barrage still ready',
    'The caster is in range too. Taking him out leaves Thaddeus free to fire anywhere.',
  ],
);
cadia(
  'sky-strike-support',
  'haarken',
  'positioning',
  'SkyStrike Flying',
  'Leave Haarken a counterattack',
  'Where can Haarken wait so Angrax can hit Celestine if she lands on the marked hex?',
  'Either stop gives Celestine room to use Sky Strike. The marked landing is beside each stop. Angrax has two steps and then a melee attack.',
  [
    ['angrax', 0, 0],
    ['-celestine', 1, -3],
    ['+warning', 3, 0, 'Land'],
    ['+warning', -5, 0, 'Land'],
  ],
  [
    ['+open', 2, 1],
    'Near stop',
    'Counter in reach',
    'The landing is three hexes from Angrax. Two straight steps bring him into melee. Haarken is off that line.',
  ],
  [
    ['+open', -4, 0],
    'Far stop',
    'Isolated',
    'Sky Strike can still reach Haarken. Angrax cannot reach the landing five hexes away.',
  ],
);
cadia(
  'deep-strike-short',
  'angrax',
  'positioning',
  'TeleportStrike',
  'Land short of the gun',
  'Which proposed Deep Strike is legal?',
  'Check placement only. Both guns have fired. The Vox-caster is an enemy too. Angrax cannot arrive beside any enemy using Deep Strike.',
  [
    ['+gun', -2, 0, 'Gun'],
    ['+gun', 3, 0, 'Gun'],
    ['+guard', 2, -2, 'Vox'],
  ],
  [
    ['+open', 0, 0],
    'Between the guns',
    'Clear for landing',
    'Both guns and the caller are at least two hexes away. To finish adjacent to a gun, use a normal move instead.',
  ],
  [
    ['+open', -1, 0],
    'Beside the gun',
    'Illegal landing',
    'The adjacent gun prevents this Deep Strike even with Overwatch spent.',
  ],
  [
    ['+open', 1, -1],
    'Past the guns',
    'Caller blocks it',
    'The guns are clear but the Vox-caster is still adjacent.',
  ],
);
cadia(
  'escape-together',
  'haarken',
  'positioning',
  'SkyStrike Flying',
  'Escape the smoke together',
  'Where can Haarken get clear of the air strike and stay beside Angrax?',
  'Celestine still has Sky Strike. Keep a counterattacker close. The incoming strike can hit the red smoke and neighbouring hexes.',
  [
    ['angrax', 0, 0],
    ['+warning', 1, 1, 'Red'],
    ['-celestine', 2, -3],
  ],
  [
    ['+open', -1, 0],
    'Inside flank',
    'Help nearby',
    'Three hexes to the smoke and just one to Angrax. A long flight away would still leave Haarken open to Sky Strike.',
  ],
  [['+open', 1, 0], 'Forward flank', 'Still in the blast', 'The marked neighbour can also take damage.', [[1, 1]]],
  [
    ['+open', -3, 1],
    'Far corner',
    'Alone',
    'The smoke is clear, but Angrax is three hexes away. Distance from Celestine does not prevent the jump.',
  ],
);
cadia(
  'angrax-first-volley',
  'angrax',
  'survival',
  'TerminatorArmour Overwatch',
  'Budget one protected hit',
  'Which destination draws a single Lascannon volley while Angrax still has his protection?',
  'Both teams can see four hexes. Neither has fired. Angrax has taken no attack this turn. Only the first ordinary attack is reduced.',
  [
    ['+gun', -3, 0, '4'],
    ['+gun', 2, 0, '4'],
  ],
  [
    ['+open', -2, -1],
    'Near flank',
    'One protected attack',
    'The far team is five away. The nearer gun fires into Terminator Armour.',
  ],
  [
    ['+open', -1, 1],
    'Middle',
    'One full attack',
    'Both teams can reach this hex. The second volley comes after the protection has been spent.',
  ],
  [
    ['+open', 1, -1],
    'Opposite flank',
    'Two angles',
    'The distant gun is exactly four away. Its shot still counts even at maximum range.',
  ],
);
cadia(
  'mortar-or-kell',
  'haarken',
  'counterplay',
  'Flying',
  'Reach the mortar without sharing a blast',
  'Which attack position lets Haarken engage the mortar and leave a gap from Angrax?',
  'The Lascannon has fired. A second mortar has already selected Angrax. Avoid the hexes next to him even if that gives Kell room near Creed.',
  [
    ['angrax', 0, 0],
    ['+gun', 2, 0, 'Fire'],
    ['+gun', -3, 1, 'Aim'],
    ['-creed', 0, -1],
  ],
  [
    ['+open', 2, -1],
    'Outer flank',
    'One target exposed',
    'The mortar is adjacent. Angrax is two steps away, so his incoming blast cannot catch Haarken.',
  ],
  [
    ['+open', 1, 0],
    'Inner flank',
    'Shared blast',
    'You reach the mortar but finish next to Angrax. The same shot can hurt both.',
  ],
  [
    ['+open', 1, -1],
    'Block Kell',
    'Two risks',
    'This blocks a neighbour of Creed but leaves you beside Angrax and two steps from the mortar.',
  ],
);

const astra = lesson('Fall of Cadia Mirror');
astra(
  'frag-away-from-sibyll',
  'kut',
  'targeting',
  'FragBomb',
  'Use Frag Bomb without hitting Sibyll',
  'Which Bloodletter can Kut bomb safely?',
  'Both are adjacent to Kut. Frag Bomb also strikes every neighbour of the target except Kut himself.',
  [
    ['kut', 0, 0],
    ['sibyll', -2, 1],
  ],
  [
    ['+bloodletter', 1, -1],
    'Outer Bloodletter',
    'Sibyll is clear',
    'The target is three steps from Sibyll. Kut is exempt from his own splash.',
  ],
  [
    ['+bloodletter', -1, 0],
    'Inner Bloodletter',
    'Friendly fire',
    'Sibyll is a neighbour of this Bloodletter and would take three hits.',
    [[-2, 1]],
  ],
);
astra(
  'all-hits-on-the-bloodletter',
  'thaddeus',
  'targeting',
  'Hero',
  'Keep all three hits on a Bloodletter',
  'Where can Thaddeus land all three normal ranged hits on a Bloodletter?',
  'The Chaos Terminator intercepts half the hits on an adjacent ally, rounded down. Neither Bloodletter has other protection.',
  [
    ['thaddeus', 0, 0],
    ['+enemy', 3, -1, 'Term'],
  ],
  [
    ['+bloodletter', -2, 1],
    'Exposed target',
    'Three hits stay',
    'The isolated Bloodletter has nobody beside it to intercept a hit.',
  ],
  [
    ['+bloodletter', 2, 0],
    'Protected target',
    'One hit diverted',
    'The Terminator is one step away. Half of three rounds down to one intercepted hit.',
    [[3, -1]],
  ],
);
astra(
  'block-the-charge',
  'kut',
  'positioning',
  'Hero',
  'Close the route to Sibyll',
  'Where can Kut block the only three-step charge to Sibyll?',
  'The Bloodletter can move three hexes and strike an adjacent hero. It cannot pass through Kut. A detour takes at least one extra step.',
  [
    ['+bloodletter', -2, 0],
    ['sibyll', 2, 0],
  ],
  [
    ['+open', 0, 0],
    'Centre',
    'Direct path closed',
    'Four hexes separate the Bloodletter from Sibyll. All three movement steps must be straight ahead to reach melee.',
  ],
  [
    ['+open', -1, 1],
    'Beside the attacker',
    'Charge still open',
    'Standing beside the attacker leaves its straight path along the centre free.',
  ],
  [
    ['+open', 1, -1],
    'Beside Sibyll',
    'Exposed approach',
    'The Bloodletter can still end one step directly in front of Sibyll. Guard that line.',
  ],
);
astra(
  'clean-ground',
  'sibyll',
  'survival',
  'Nightshroud',
  'Retreat onto clean ground',
  'Where can Sibyll set up Nightshroud for Kut without giving the Guardsman extra damage?',
  'The Traitor Guardsman can shoot any of the highlighted spaces. A ground effect under Sibyll will make him hit harder. Stay next to Kut for the start of the next turn.',
  [
    ['kut', 0, 0],
    ['+guard', 1, 2],
  ],
  [
    ['+open', 0, 1, 'Clear'],
    'Near, clear',
    'Both conditions met',
    'Sibyll is next to Kut on clear ground. The shot can still hit but gains no ground bonus.',
  ],
  [
    ['+open', 1, 0, 'Fire'],
    'Near, Fire',
    'Extra damage',
    'Staying beside Kut is useful. Standing on a ground effect gives the shooter a bonus.',
  ],
  [
    ['+open', 2, 0, 'Clear'],
    'Far, clear',
    'Nightshroud lost',
    'Clear ground avoids the extra damage but Kut is two hexes away when the new turn starts.',
  ],
);

const orks = lesson('Octarius');
orks(
  'one-laser-one-repair',
  'gulgortz',
  'overwatch',
  'Mechanic Overwatch',
  'Keep the repair after crossing',
  'Where can Boss take just one Lascannon shot and stay in reach of Gibbascrapz?',
  'Consider the final position. Both guns cover four hexes. Boss survives one volley. Gibbascrapz cannot move before repairing.',
  [
    ['+gun', -3, 0, '4'],
    ['+gun', 3, 0, '4'],
    ['gibbascrapz', -1, 0],
  ],
  [
    ['+open', -2, 1],
    'Near the Mek',
    'One volley and a repair',
    'The nearer crew can fire, the second is five away and the Mek is adjacent.',
  ],
  [
    ['+open', 0, 0],
    'Between the guns',
    'Two volleys',
    'Both crews are three hexes away. The chance to repair only comes after both shots.',
  ],
  [
    ['+open', 2, -1],
    'Across the field',
    'No repair',
    'Only one gun reaches Boss, but the Mek is three hexes away.',
    [[-1, 0]],
  ],
);
orks(
  'thin-the-termagants',
  'snappawrecka',
  'targeting',
  'Hero',
  'Break up the Termagants',
  'Which shot removes the only Termagant touching both other shooters?',
  'The marked bugs gain hits from nearby Termagants. Each target can be finished with one shot. Leave the distant Initiate for Boss.',
  [
    ['snappawrecka', 0, 0],
    ['+enemy', -3, 1, 'Blade'],
  ],
  [
    ['+enemy', 2, 0, 'Bug'],
    'Centre bug',
    'Two isolated shooters',
    'Removing this one leaves the two remaining shooters two hexes apart. Neither has a neighbouring Termagant.',
    [
      [2, -1],
      [2, 1],
    ],
  ],
  [
    ['+enemy', 2, -1, 'Bug'],
    'Near bug',
    'Pair remains',
    'Two Termagants still touch. They can support one another.',
  ],
  [['+enemy', 2, 1, 'Bug'], 'Far bug', 'Pair remains', 'The centre bug and the near one are still adjacent.'],
);
orks(
  'wait-out-duty',
  'gulgortz',
  'turn-order',
  'UnbreakableDuty',
  'Fire beyond Thoread’s protection',
  'Which Initiate can Boss shoot for full damage now?',
  'Thoread has used Unbreakable Duty. Positions have not changed since activation. Boss can reach both targets with a normal ranged attack.',
  [
    ['gulgortz', 0, 0],
    ['-thoread', 3, 0],
  ],
  [
    ['+enemy', 0, 2, 'Blade'],
    'Flank',
    'No damage reduction',
    'This Initiate stood three steps from Thoread. Unbreakable Duty only covered allies within two.',
  ],
  [
    ['+enemy', 2, 0, 'Blade'],
    'Centre',
    'Protected',
    'The Initiate was beside Thoread. Save this target until the protection expires.',
  ],
);
orks(
  'one-extra-step',
  'gibbascrapz',
  'positioning',
  'Mechanic',
  'Allow for the Initiate’s extra step',
  'Where can Gibbascrapz stay beside Boss and finish clear of the Initiate?',
  'The Initiate just attacked Boss. Assume he can now move one more hex. Keep the Mek more than one hex from his possible landing.',
  [
    ['gulgortz', 0, 0],
    ['+enemy', 1, 0, 'Blade'],
    ['+warning', 1, -1, 'Next'],
  ],
  [
    ['+open', -1, 0],
    'Rear hex',
    'Space to repair',
    'The Initiate will finish two steps from the Mek. Boss is still adjacent.',
  ],
  [
    ['+open', 0, -1],
    'Near flank',
    'Pinned',
    'One extra step puts the Initiate next to Gibbascrapz on this flank.',
    [[1, -1]],
  ],
  [
    ['+open', -2, 0],
    'Far back',
    'Too far to repair',
    'There is room to breathe but the repair target is two steps away.',
  ],
);
orks(
  'deny-the-pack',
  'snappawrecka',
  'positioning',
  'Hero',
  'Avoid a Hormagaunt surround',
  'Where would Snappawrecka have only one Hormagaunt in melee?',
  'The three Hormagaunts have reached their final positions. Each nearby attacker makes the surround more dangerous. Count enemies touching each hex.',
  [
    ['+enemy', 0, 0, 'Bug'],
    ['+enemy', 1, 0, 'Bug'],
    ['+enemy', 0, 1, 'Bug'],
  ],
  [
    ['+open', -1, 0],
    'Outside edge',
    'One contact',
    'Only one Hormagaunt reaches this hex. The other two are both two steps away.',
  ],
  [
    ['+open', 1, 1],
    'Between two',
    'Double contact',
    'Two adjacent Hormagaunts can benefit from fighting together.',
  ],
  [
    ['+open', 1, -1],
    'Upper gap',
    'Double contact',
    'The gap still touches two Hormagaunts. Move to the outside of the pack.',
  ],
);
orks(
  'psyker-in-the-line',
  'gulgortz',
  'counterplay',
  'DestroyTheWitch Psyker',
  'Count Helbrecht’s extra move',
  'Which starting hex puts Boss outside Helbrecht’s melee reach?',
  'Zapspitta is on the field. Helbrecht normally moves three hexes and gains one against a team with a Psyker. The lane is clear.',
  [
    ['-helbrecht', 0, 0],
    ['zapspitta', 2, -2],
  ],
  [
    ['+open', 6, 0],
    'Six away',
    'Beyond melee',
    'Helbrecht can move four and attack one farther. The sixth hex is beyond that reach.',
  ],
  [
    ['+open', 5, 0],
    'Five away',
    'One step short',
    'Zapspitta enables a fourth movement step. The fifth hex is a valid melee target.',
  ],
);

const templars = lesson('Octarius Mirror');
templars(
  'banner-behind-burchard',
  'thoread',
  'positioning',
  'AstartesBanner',
  'Measure from the tank',
  'Where can Thoread keep Burchard under the banner and stay beyond Grot Tank range?',
  'The tank can shoot three hexes and Burchard does not block its line of sight. The banner reaches two.',
  [
    ['+gun', 0, 0, 'Tank'],
    ['burchard', 2, 0],
  ],
  [
    ['+open', 4, 0],
    'Outer ring',
    'Protected support',
    'Four from the tank and two from Burchard. The bonus stays active.',
  ],
  [
    ['+open', 3, 0],
    'Directly behind',
    'Still in range',
    'The tank can reach the third hex even with Burchard in front.',
  ],
  [
    ['+open', 5, -1],
    'Far flank',
    'Banner too far',
    'Thoread is safe but Burchard is three steps from the banner.',
  ],
);
templars(
  'too-big-to-push',
  'godswyl',
  'counterplay',
  'BigTarget ThunderousAssault',
  'Check the shove before committing',
  'Which attack can push a target off the front line?',
  'Both enemies survive the hit. The hex directly behind each is empty. Test displacement only. Boss is a Big Target.',
  [['godswyl', 0, 0]],
  [
    ['+ork', 0, 1, 'Boy'],
    'Ork Boy',
    'Push succeeds',
    'The Boy can be pushed one step. Godswyl can follow him onto the vacated hex.',
    [[0, 2]],
  ],
  [
    ['-gulgortz', 1, 0],
    'Boss',
    'No displacement',
    'Big Target prevents the push. Keep Thoread away from Boss even after the attack.',
  ],
);
templars(
  'delay-the-armoured-warrior',
  'godswyl',
  'targeting',
  'ThunderousAssault',
  'Wait out the Warrior’s Armour',
  'Which use of Godswyl’s stun stops the next shot at Thoread?',
  'The Warrior has double Armour this round and is three steps from Thoread. The tank is three steps from Thoread. Godswyl can strike either in melee.',
  [
    ['godswyl', 0, 0],
    ['thoread', -2, 0],
  ],
  [
    ['+gun', 1, 0, 'Tank'],
    'Stun the tank',
    'Shot prevented',
    'Stun the only threat to the banner now. The Warrior’s double Armour will expire.',
    [[-2, 0]],
  ],
  [
    ['+enemy', 0, 1, 'Claw'],
    'Stun the Warrior',
    'Tank still fires',
    'Even while Godswyl fights the Warrior, the tank keeps an unobstructed three-hex shot.',
  ],
);
templars(
  'suppress-before-waaagh',
  'burchard',
  'targeting',
  'Waaagh Boltstorm',
  'Suppress before the extra turn',
  'Which normal shot can suppress three Boyz before Boss uses Waaagh!?',
  'Each Boy survives. Boltstorm can also hit neighbours within two hexes of Burchard. Boss has not moved.',
  [
    ['burchard', 0, 0],
    ['-gulgortz', 3, 0],
    ['+ork', -2, 0, 'Boy'],
    ['+ork', -2, 1, 'Boy'],
  ],
  [
    ['+ork', 2, -1, 'Boy'],
    'Middle Boy',
    'Three suppressed',
    'The middle Boy touches both others. All three are at range two, so all take Boltstorm before the bonus turn.',
    [
      [2, 0],
      [2, -2],
    ],
  ],
  [
    ['+ork', 2, 0, 'Boy'],
    'Nearest Boss',
    'Two suppressed',
    'The far Boy is two hexes from the chosen target and escapes the splash.',
  ],
  [
    ['+ork', 2, -2, 'Boy'],
    'Outside edge',
    'Two suppressed',
    'The shot misses the Boy beside Boss. Aim at the one linking the group.',
  ],
);

const eldar = lesson('Saim-Hann');
eldar(
  'blue-or-no-blue',
  'calandis',
  'targeting',
  'Hero',
  'Leave room for the Screamer',
  'Which kill removes the Horror without bringing in a pair of Blue Horrors?',
  'Calandis can finish either one. The hit preview shows an Overkill on the wounded target and a regular kill on the other. Both have room to split.',
  [
    ['calandis', 0, 0],
    ['+screamer', -3, 0],
  ],
  [
    ['+pink', 2, 0, 'Weak'],
    'Wounded Horror',
    'No split',
    'Spend the Overkill here. Calandis can turn to face the Screamer without two more enemies appearing.',
  ],
  [
    ['+pink', 0, 3, 'Full'],
    'Healthy Horror',
    'Two more enemies',
    'A normal kill leaves two Blue Horrors. The incoming Screamer is still a threat.',
  ],
);
eldar(
  'assign-the-rifle',
  'eldryon',
  'targeting',
  'Psyker',
  'Save the Psychic shot for armour',
  'Which enemy should Eldryon take so Calandis can use her rifle effectively?',
  'Both heroes have one shot. The Pink Horror is weak enough for Calandis to Overkill. The Rubric Marine has All Is Dust. Each hero can reach both targets.',
  [
    ['eldryon', 0, 0],
    ['calandis', 1, 0],
  ],
  [
    ['+rubric', 0, 2],
    'Rubric Marine',
    'Pierce preserved',
    'Eldryon’s Psychic attack gets past All Is Dust. Leave the weakened Horror for the rifle.',
  ],
  [
    ['+pink', 1, -2, 'Weak'],
    'Pink Horror',
    'Wrong weapon left',
    'The remaining Energy shot falls to 1% pierce against the Marine. Switch the assignments.',
  ],
);
eldar(
  'ahriman-second-cast',
  'calandis',
  'counterplay',
  'Doombolt',
  'Deny a second Doombolt',
  'Which shot keeps the wounded Calandis beyond Ahriman’s normal ranged attack?',
  'Doombolt is spent. One ranged hit will kill Calandis and refresh it. Ahriman will stay in place. Calandis must still be able to shoot him.',
  [['-ahriman', 0, 0]],
  [
    ['+open', 3, -1],
    'Three hexes',
    'No ranged kill',
    'Calandis still has a shot. Ahriman needs a normal ranged kill from two hexes to get Doombolt back.',
  ],
  [
    ['+open', 0, 2],
    'Two hexes',
    'Refresh available',
    'A normal ranged kill from here restores Doombolt, putting the rest of the team at risk.',
  ],
  [
    ['+open', -4, 2],
    'Four hexes',
    'No attack',
    'The extra step costs Calandis her own shot. Her rifle reaches three.',
  ],
);
eldar(
  'choose-the-overkill',
  'calandis',
  'targeting',
  'TimeFlux',
  'Spend the Overkill on the Horror',
  'Which enemy should Calandis Overkill to prevent it returning or splitting?',
  'Either target will be Overkilled. The Terminator has a free time ghost. No ally can cover it yet. There is room for the Horror to split.',
  [
    ['calandis', 0, 0],
    ['+open', 2, -1, 'Ghost'],
  ],
  [
    ['+pink', -2, 1],
    'Pink Horror',
    'Split prevented',
    'The Overkill stops both Blue Horrors. Save a separate move to cover the Terminator’s ghost.',
  ],
  [
    ['+enemy', 2, 0, 'Term'],
    'Terminator',
    'Still returns',
    'Overkill cannot block an open time ghost. The Terminator can return at full Health.',
    [[2, -1]],
  ],
);
eldar(
  'doom-for-overkill',
  'eldryon',
  'positioning',
  'Doom',
  'Turn the kill into an Overkill',
  'Where can Eldryon put the Pink Horror under Doom for Calandis?',
  'The normal shot will only Overkill with Doom. Check the distance from Eldryon to the victim, even though Calandis is the attacker.',
  [
    ['+pink', 0, 0],
    ['calandis', 3, 0],
  ],
  [
    ['+open', 0, -2],
    'Two hexes from Horror',
    'No split',
    'The victim is on the two-hex ring. The boosted shot prevents the two Blue Horrors.',
  ],
  [
    ['+open', 1, 0],
    'Beside Horror',
    'Too close',
    'Eldryon is two from the attacker. Doom checks the victim instead.',
  ],
  [['+open', 3, -1], 'Beside Calandis', 'Too far', 'The Horror is three hexes away and outside Doom.'],
);
eldar(
  'reposition-onto-ghost',
  'calandis',
  'positioning',
  'FireAndReposition',
  'Use the second move on the ghost',
  'Where should Calandis end Fire and Reposition before Eldryon finishes the Terminator?',
  'Aethana has used her move. Calandis has just fired. The weakened Terminator will return to its own old hex unless it is occupied.',
  [
    ['calandis', 0, 0],
    ['+enemy', 2, 0, 'Term'],
    ['+rubric', -2, 1],
    ['eldryon', 0, 2],
  ],
  [
    ['+open', 2, -1, 'Ghost'],
    'Old hex',
    'Revival blocked',
    'Fire and Reposition allows another normal move. Two steps reach the old hex in time.',
  ],
  [
    ['+open', -1, 1],
    'Beside Marine',
    'Ghost left open',
    'Closing on the Marine leaves no ally on the Terminator’s ghost. It can return after the hit.',
  ],
);
eldar(
  'two-different-ghosts',
  'aethana',
  'positioning',
  'Flying',
  'Pair the ghost with the victim',
  'Which old hex must Aethana occupy to stop the wounded Terminator from returning?',
  'Both Terminators moved. The numbers pair each enemy with its own ghost. Eldryon can finish only the first one this turn.',
  [
    ['aethana', 0, 0],
    ['+enemy', 2, 0, '1'],
    ['+enemy', -2, 1, '2'],
    ['eldryon', 0, 2],
  ],
  [
    ['+open', 1, 0, 'Old 1'],
    'Ghost 1',
    'Right ghost blocked',
    'Covering the old position of the unit about to fall prevents that revival.',
  ],
  [
    ['+open', -2, 0, 'Old 2'],
    'Ghost 2',
    'First ghost open',
    'The other Terminator is still alive. Covering its ghost cannot stop the first one returning.',
  ],
);
eldar(
  'fourth-out-of-line',
  'maugan-ra',
  'positioning',
  'Hero',
  'Put the fourth hero off the dive',
  'Where can Maugan Ra finish beside Eldryon and avoid the Screamer’s follow-through?',
  'The Screamer is diving straight through Eldryon. Keep the pair adjacent without giving it another target.',
  [
    ['eldryon', 0, 0],
    ['+screamer', -1, 0],
  ],
  [['+open', 0, 1], 'Flank', 'Next to Eldryon', 'This hex touches Eldryon without extending the dive line.'],
  [
    ['+open', 1, 0],
    'Behind',
    'Second victim',
    'A Screamer can hit two more heroes lined up behind the first. This is the first extra hex.',
  ],
  [
    ['+open', 2, 0],
    'One gap',
    'Still in line',
    'This is the second hex behind Eldryon. It also breaks the adjacent formation.',
  ],
);
eldar(
  'off-the-flames',
  'calandis',
  'survival',
  'PsychicStalk',
  'Get the wounded shooter off Fire',
  'Where can Calandis avoid the burning-ground bonus while staying in rifle range of Ahriman?',
  'Compare the next Psychic hit. Ahriman increases Psychic and Flame damage on a burning hex. Doombolt can count Fire anywhere, even after Calandis steps off it.',
  [['-ahriman', 0, 0]],
  [
    ['+open', 2, 0, 'Clear'],
    'Clear, two away',
    'No Fire bonus',
    'Ahriman can reach Calandis, but this is clear ground. She can still shoot and avoids the extra damage for standing in Fire.',
  ],
  [
    ['+warning', 0, 2, 'Fire'],
    'Fire, two away',
    'Bonus applies',
    'A Psychic hit on this hex can deal extra damage.',
  ],
  [
    ['+open', 4, -1, 'Clear'],
    'Clear, four away',
    'Rifle out of reach',
    'The tile is clear but the rifle reaches only three hexes.',
  ],
);

const sorcerers = lesson('Saim-Hann Mirror');
sorcerers(
  'after-the-guardian-moves',
  'yazaghor',
  'positioning',
  'SorcerousFacade',
  'Recheck range after the Guardian moves',
  'Which hex still allows Yazaghor to attack and trade places with Abraxas?',
  'The Guardian moved one step from the old marker. There is no bonus to Range and no other enemy. The swap needs a target within two hexes.',
  [
    ['abraxas', 0, -2],
    ['+open', 0, 0, 'Old'],
    ['+enemy', 1, 0, 'Now'],
  ],
  [
    ['+open', 1, -2],
    'New angle',
    'Swap possible',
    'The Guardian is two steps away. Yazaghor can attack and then trade positions.',
    [[1, 0]],
  ],
  [
    ['+open', -2, 0],
    'Old angle',
    'No target',
    'The old hex is two away. The actual Guardian is now three steps from this position.',
    [[1, 0]],
  ],
);
sorcerers(
  'fresh-screamer-contact',
  'abraxas',
  'summons',
  'MasterOfTheTutelaries',
  'Find an immediate Screamer attack',
  'Which free hex beside Abraxas also puts the next Screamer in melee?',
  'A Guardian has stepped out of reach. The Warlock stays. The new Screamer can attack but cannot move this turn.',
  [
    ['abraxas', 0, 0],
    ['+enemy', 2, 0, 'Lock'],
    ['+enemy', -3, 1, 'Guard'],
  ],
  [
    ['+open', 1, 0],
    'Toward Warlock',
    'Instant attack',
    'This is beside both the summoner and the Warlock. The Screamer can attack immediately.',
    [[2, 0]],
  ],
  [
    ['+open', -1, 0],
    'Toward Guardian',
    'One step short',
    'There are two hexes to the Guardian. The Screamer cannot take that extra step yet.',
  ],
  [
    ['+open', -2, 1],
    'Beside Guardian',
    'Beyond summon range',
    'This site reaches the Guardian but is two hexes from Abraxas. The Screamer needs a free neighbour of the caster.',
  ],
);
sorcerers(
  'withdraw-after-reveal',
  'yazaghor',
  'survival',
  'Hero',
  'Withdraw the Revealed hero',
  'Where can Yazaghor finish beyond the next two Guardian shots?',
  'A Warlock has Revealed Yazaghor after a kill. Both Guardians are staying put. Each can shoot up to two hexes on clear ground.',
  [
    ['+enemy', -2, 0, 'Guard'],
    ['+enemy', 2, 0, 'Guard'],
    ['+enemy', 0, -2, 'Lock'],
  ],
  [
    ['+open', 0, 3],
    'Far flank',
    'Both shots denied',
    'The Guardians are three and five steps away. Reveal cannot extend their range.',
  ],
  [
    ['+open', 0, 0],
    'Middle',
    'Two shots',
    'Each Guardian is exactly two steps away. Both can shoot the Revealed hero.',
  ],
  [['+open', 1, 1], 'Near flank', 'One shot', 'The far Guardian misses but the nearer one still covers this hex.'],
);
sorcerers(
  'rescue-at-the-return',
  'yazaghor',
  'positioning',
  'TaintedNarthecium SorcerousFacade',
  'Cover Yazaghor after the swap',
  'Where should Rotbone wait for a chance to revive Yazaghor after he swaps?',
  'Yazaghor can already attack. He will exchange places with Abraxas. Rotbone has an unused rescue. The old Abraxas hex is where the danger will be.',
  [
    ['yazaghor', -2, 0],
    ['abraxas', 2, 0],
    ['toth', 0, 0],
    ['+enemy', -2, 2, 'Guard'],
  ],
  [
    ['+open', 2, 1],
    'By Abraxas',
    'Rescue in reach',
    'Yazaghor will arrive next to Rotbone. The revival attempt is possible, never guaranteed.',
    [[2, 0]],
  ],
  [
    ['+open', -2, -1],
    'By Yazaghor',
    'Protects the wrong end',
    'Rotbone will be beside Abraxas after the exchange. Check the destination before placing him.',
  ],
  [
    ['+open', 0, -1],
    'By Toth',
    'Too far from the landing',
    'Rotbone must be beside the ally when that ally falls. His position near Toth cannot protect the arrival.',
  ],
  ['nauseous'],
);
sorcerers(
  'two-guns-and-a-line',
  'abraxas',
  'overwatch',
  'Overwatch',
  'Escape both guns and the follow-through',
  'Which hex keeps Abraxas clear of both Overwatch zones and out of the line behind Toth?',
  'Maugan Ra reaches three. The Wraithguard reaches two and its shot can also hit the hex behind Toth. Check the end position and the line through Toth separately.',
  [
    ['-maugan-ra', -2, 0, '3'],
    ['+gun', 2, -2, '2'],
    ['toth', 2, 0],
  ],
  [
    ['+open', 3, 1],
    'Outer flank',
    'Outside both zones',
    'Maugan Ra is six away. The Wraithguard is four away. The hex does not line up behind Toth.',
  ],
  [
    ['+open', 2, 1],
    'Behind Toth',
    'Direct hit risk',
    'Both ranges are clear, but this is the hex directly behind Toth. The Wraithguard’s follow-through can reach it.',
    [[2, 0]],
  ],
  [
    ['+open', 0, 1],
    'Inside flank',
    'Reaper in range',
    'Maugan Ra covers this hex at a distance of three. Check him before approaching the shorter gun.',
  ],
);
