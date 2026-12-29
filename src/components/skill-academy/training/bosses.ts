// One move from each campaign boss write-up. Prefer the existing exercise
// when it teaches that exact interaction. The battle finder can still select
// a more specific solution for a difficult stage.
import {
  area,
  choice,
  distance,
  frame,
  mark,
  same,
  unit,
  type Hex,
  type Piece,
} from '../../battle-tips/position.ts';
import { ally, avoid, foe, formation, hero, lengthText, random, splash, type Check, type Drill } from './field.ts';
import { puzzle } from './puzzle.ts';

export const bossKeys: Record<string, string> = {
  makhotep: 'march-of-the-flayed-one',
  imospekh: 'intercept-the-infiltrator',
  'aleph-null': 'beat-the-claw',
  thutmose: 'thutmose-and-the-marksman',
  anuphet: 'block-the-orb',
  vindicta: 'vindicta-gap',
  bellator: 'no-landing-for-bellator',
  certus: 'certus-through-the-line',
  tigurius: 'scatter-before-the-storm',
  calgar: 'out-of-the-gauntlets',
  kut: 'survive-the-frag-bomb',
  sibyll: 'armour-isnt-enough',
  thaddeus: 'after-the-barrage',
  celestine: 'close-the-last-gap',
  creed: 'break-creed-escort',
  angrax: 'caught-by-angrax',
  archimatos: 'last-gate-of-incursion',
  volk: 'volk-and-the-bullgryn',
  haarken: 'haarken-through-kut',
  abaddon: 'thaddeus-isolate-abaddon',
  burchard: 'beyond-boltstorm',
  godswyl: 'after-the-shove',
  thoread: 'gulgortz-isolate-thoread',
  jaeger: 'beat-the-duellist',
  helbrecht: 'outside-the-crusade',
  snappawrecka: 'scratch-the-armour',
  gibbascrapz: 'deny-the-tank',
  snotflogga: 'out-of-grot-reach',
  tanksmasha: 'off-the-charge',
  gulgortz: 'boss-before-the-rush',
  toth: 'cover-then-finish',
  abraxas: 'block-the-horror',
  yazaghor: 'no-swap-target',
  thaumachus: 'out-of-possession',
  ahriman: 'count-the-flames',
  calandis: 'evade-the-net',
  aethana: 'off-the-flight-line',
  eldryon: 'break-the-doom-ring',
  'jain-zar': 'break-the-chain',
  'maugan-ra': 'past-the-reaper',
};

export const bossDrills: Drill[] = [];
function stand(
  boss: string,
  track: string,
  lead: string,
  goal: string,
  rule: string,
  intro: string,
  a: Check,
  b: Check,
) {
  // The threatened ally must be a legal first target of the named attack.
  const targetRange: Record<string, number> = { kut: 1, volk: 3, tigurius: 2, 'jain-zar': 1 };
  const accept = (points: Hex[]) => !targetRange[boss] || distance(points[0], points[1]) <= targetRange[boss];
  bossDrills.push(
    formation({
      accept,
      key: bossKeys[boss],
      track,
      lead,
      goal,
      skill: 'counterplay',
      rule,
      intro,
      checks: [a, b],
      title: hero(boss).name,
    }),
  );
}
const beyond = (s: string, r: number, why: string): Check => ({ ...avoid(hero(s).name, r, '', s), why });
const aim = (s: string, r: number, why: string) =>
  foe(s, hero(s).name, r, r, 'Shoot ' + hero(s).name + ' from ' + r + ' hexes.', why);
const flank = (s: string) =>
  ally(
    s,
    2,
    'Stay within two hexes of ' + hero(s).name + '.',
    'The plan keeps the pair within two hexes of each other.',
  );
const laser = () => avoid('the Lascannon Team', 4, 'Laser', 'gun');
const marksman = () => avoid('the Deathmark', 3, 'Snipe', 'deathmark');

stand(
  'thutmose',
  'Indomitus',
  'certus',
  'Dodge lightning and a sniper',
  'HarbingerOfDestruction',
  'Thutmose has finished moving. Check the active and the sniper separately.',
  beyond('thutmose', 2, 'The active hits enemies up to two hexes away, even after Thutmose has moved.'),
  marksman(),
);
stand(
  'tigurius',
  'Indomitus Mirror',
  'imospekh',
  'Scatter before Storm of Wrath',
  'StormOfWrath',
  'Varro will target Aleph-Null. Leave a gap and keep a two-hex shot on Varro.',
  splash('aleph-null'),
  aim('tigurius', 2, 'Imospekh needs a distance of two hexes for the ranged shot.'),
);
stand(
  'calgar',
  'Indomitus Mirror',
  'makhotep',
  'Fire from beyond the gauntlets',
  'GauntletsOfUltramar',
  'Calgar has finished moving. Keep the repair ready at the start of the next turn.',
  aim('calgar', 3, 'Makhotep can shoot from three. Calgar hits everyone within two and hits neighbours twice.'),
  ally(
    'imospekh',
    1,
    'Stand beside Imospekh for Relentless March.',
    'The repair checks adjacency when Imospekh starts his turn.',
    'RelentlessMarch',
  ),
);
stand(
  'kut',
  'Fall of Cadia',
  'archimatos',
  'Clear the Frag Bomb',
  'FragBomb',
  'Kut is throwing at Angrax. Line up a ranged attack against Kut without taking the splash.',
  splash('angrax'),
  aim('kut', 2, 'Archimatos fires from two hexes.'),
);
stand(
  'sibyll',
  'Fall of Cadia',
  'angrax',
  'Respect Psychic Maelstrom',
  'PsychicMaelstrom',
  'Sibyll will stay put. A Psychic hit bypasses the first-hit protection on Terminator Armour.',
  beyond('sibyll', 2, 'Even Angrax needs to clear the two-hex Psychic attack.'),
  laser(),
);
stand(
  'thaddeus',
  'Fall of Cadia',
  'haarken',
  'Approach after the barrage',
  'BasiliskBarrage',
  'The barrage is spent. Thaddeus will hold his ground. Watch for the other gun too.',
  beyond(
    'thaddeus',
    3,
    'The normal shot reaches three. Before he spends his barrage, distance alone cannot protect you.',
  ),
  laser(),
);
stand(
  'volk',
  'Fall of Cadia Mirror',
  'sibyll',
  'Avoid Frenzied Firing',
  'FrenziedFiring',
  'Kut will take the first volley. Stay clear of both a direct shot and the splash.',
  beyond('volk', 3, 'Volk can choose a target within three hexes.'),
  splash('kut'),
);
stand(
  'burchard',
  'Octarius',
  'snappawrecka',
  'Outrange the Boltstorm',
  'Boltstorm',
  'Fire at Burchard before he moves and keep the repairer in reach.',
  aim('burchard', 3, 'Even the splash of his normal attack stops at two hexes. Snappawrecka reaches three.'),
  ally('gibbascrapz', 1, 'Stay next to Gibbascrapz.', 'The repairer only reaches neighbours.', 'Mechanic'),
);
stand(
  'jaeger',
  'Octarius',
  'gulgortz',
  'Shoot past Martial Superiority',
  'MartialSuperiority',
  'Boss cannot survive a counter. A normal ranged shot avoids the melee reaction.',
  foe(
    'jaeger',
    'Jaeger',
    2,
    3,
    'Fire from two or three hexes.',
    'A melee hit would let Jaeger strike first. Boss can fire from two or three.',
  ),
  ally(
    'gibbascrapz',
    1,
    'Keep the Armour bonus from Gibbascrapz.',
    'Kustom Force Field needs adjacency.',
    'KustomForceFieldReworked',
  ),
);
stand(
  'snotflogga',
  'Octarius Mirror',
  'godswyl',
  'Step beyond the new Grots',
  'GetEmRuntz',
  'Snotflogga is calling Grots from here. Stay outside the reach of a Grot’s immediate melee attack.',
  beyond(
    'snotflogga',
    2,
    'A Grot appears beside Snotflogga and can attack one hex farther to Taunt. It cannot move yet.',
  ),
  ally('thoread', 2, 'Stay under Thoread’s banner.', 'The extra melee hit reaches two hexes.', 'AstartesBanner'),
);
stand(
  'yazaghor',
  'Saim-Hann',
  'calandis',
  'Deny the Psyker swap',
  'SorcerousFacade',
  'Calandis is the only possible target. Yazaghor has stopped moving with no Range bonus.',
  aim(
    'yazaghor',
    3,
    'Calandis can shoot from three. Yazaghor needs someone within two to attack before the swap.',
  ),
  avoid('the Rubric Marine', 2, 'Rubric', 'rubric'),
);
stand(
  'thaumachus',
  'Saim-Hann',
  'calandis',
  'Keep the rifle out of possession',
  'AttemptedPossession',
  'Thaumachus is ready to turn an attacker against your team. Keep the damage bonus while you shoot.',
  aim('thaumachus', 3, 'Calandis can fire from three while Attempted Possession reaches two.'),
  ally('aethana', 2, 'Stand within Path of Command.', 'Aethana’s bonus reaches two hexes.', 'PathOfCommand'),
);
stand(
  'calandis',
  'Saim-Hann Mirror',
  'abraxas',
  'Avoid Wireweave Net',
  'WireweaveNet',
  'Overwatch is spent. The first normal melee attack could still trigger her net.',
  aim('calandis', 2, 'The two-hex Psychic shot never triggers the melee reaction.'),
  ally(
    'toth',
    1,
    'Keep Toth next to Abraxas for Infernal Pacts.',
    'Toth needs adjacency for the extra Psychic hit on his normal shot.',
    'InfernalPacts',
  ),
);
stand(
  'jain-zar',
  'Saim-Hann Mirror',
  'toth',
  'Break Silent Death’s chain',
  'SilentDeath',
  'Jain Zar will start her throw on Yazaghor. They are the only other units here.',
  aim('jain-zar', 2, 'The bolter reaches two hexes. Shooting avoids Jain Zar’s melee penalty.'),
  {
    ...splash('yazaghor'),
    task: 'Leave a gap from Yazaghor.',
    why: 'Silent Death can jump to a neighbour of the first victim. A gap ends the chain.',
  },
);
stand(
  'maugan-ra',
  'Saim-Hann Mirror',
  'yazaghor',
  'Approach the stationary Reaper',
  'Overwatch',
  'Maugan Ra still has Overwatch. Pick a staging hex before the next advance.',
  beyond(
    'maugan-ra',
    3,
    'A stationary Maugan Ra covers three hexes. Wait for the shot to be spent before entering.',
  ),
  flank('toth'),
);

// Each of these boards asks the player to take the last available hex.
// An adjacent landing at the victim and an adjacent spawn at the caster
// are deliberately different. Occupied rocks or allies already close five.
const origin: Hex = [0, 0];
const neighbours = area(origin);
function block(
  boss: string,
  track: string,
  lead: string,
  rule: string,
  goal: string,
  victim: string | undefined,
  other: string,
  setup: string,
  why: string,
) {
  const key = bossKeys[boss],
    rand = random(key);
  const name = hero(lead).name,
    centre = victim ?? boss;
  const ring = neighbours.slice();
  const free = ring.splice(rand(6), 1)[0];
  const occupied = ring.splice(rand(5), 1)[0];
  const nearEnd = ring.splice(rand(4), 1)[0];
  const pieces: Piece[] = [
    unit(hero(centre).unit_id, origin),
    unit(hero(other).unit_id, occupied),
    ...ring.map((p) => unit('rock', p)),
    victim ? unit(hero(boss).unit_id, nearEnd) : unit('rock', nearEnd),
  ];
  const options: Hex[] = [free, [free[0] * 2, free[1] * 2], [occupied[0] * 2, occupied[1] * 2]];
  options.splice(rand(3), 0, options.shift()!);
  const choices = options.map((at) => {
    const occupied = [...pieces, unit(hero(lead).unit_id, at)];
    const gaps = neighbours.filter((p) => !occupied.some(([h]) => same(h, p)));
    const ok = !gaps.length;
    const result = ok ? 'All six blocked' : 'One opening';
    const reason = (ok ? name + ' closes the final gap. ' : 'The highlighted neighbour is still empty. ') + why;
    return choice(
      at,
      'Place ' + name,
      lengthText(distance(at, origin)) + ' from ' + hero(centre).name + '.',
      ok,
      result,
      reason,
      [
        frame(result, reason, {
          pieces: occupied,
          layers: [mark('outline', neighbours), mark(ok ? 'hit' : 'miss', ok ? [at] : gaps)],
        }),
      ],
    );
  });
  bossDrills.push(
    puzzle({
      key,
      track,
      lead,
      actors: victim ? [other, victim] : [other],
      opponents: [boss],
      rules: [rule],
      goal,
      skill: 'summons',
      question: 'Where should ' + name + ' stand to close the last gap beside ' + hero(centre).name + '?',
      setup,
      choices,
      start: { pieces },
      takeaway: why,
    }),
  );
}
block(
  'anuphet',
  'Indomitus',
  'bellator',
  'ResurrectionOrb',
  'Crowd out Resurrection Orb',
  undefined,
  'tigurius',
  'Anuphet is about to use the Orb here. Two rounds have passed. Every rock is impassable.',
  'Even with enough rounds for Warriors, the Orb needs a free neighbour of Anuphet.',
);
block(
  'bellator',
  'Indomitus Mirror',
  'aleph-null',
  'DeathFromAbove',
  'Deny an Inceptor landing',
  'makhotep',
  'imospekh',
  'Makhotep is the target. Bellator is already in melee. Count the occupied spaces around Makhotep.',
  'The Inceptors land around the victim. One gap is enough for one attack.',
);
block(
  'archimatos',
  'Fall of Cadia Mirror',
  'thaddeus',
  'Incursion',
  'Close the Bloodletter gate',
  'kut',
  'sibyll',
  'Kut is the intended victim and can survive one hit. Ignore what happens on later turns.',
  'Incursion needs a free neighbour of Kut even while he survives.',
);
block(
  'gibbascrapz',
  'Octarius Mirror',
  'godswyl',
  'GrotTank',
  'Deny the Grot Tank',
  undefined,
  'burchard',
  'Gibbascrapz must call his tank from this hex. Rocks cannot be used for deployment.',
  'The tank needs a free neighbour of the Mek and can shoot as soon as it arrives.',
);
block(
  'abraxas',
  'Saim-Hann',
  'aethana',
  'MasterOfTheTutelaries',
  'Block the first Horror',
  undefined,
  'eldryon',
  'Abraxas has reached his summoning hex. The rocks block movement and summons.',
  'The Pink Horror and later Screamers all need a free neighbour of Abraxas.',
);

// Trace a line from one known attacker through a front-line ally. Compare an
// exposed rear hex with a flank and a safe hex outside the stated support area.
function through(
  boss: string,
  track: string,
  lead: string,
  front: string,
  rule: string,
  goal: string,
  reach: number,
  why: string,
) {
  const key = bossKeys[boss];
  const shooter: Hex = boss === 'tanksmasha' ? [-2, 0] : [-1, 0];
  const lane = Array.from({ length: reach }, (_, i): Hex => [i + 1, 0]);
  const pieces = [unit(hero(boss).unit_id, shooter), unit(hero(front).unit_id, origin)];
  const options: Hex[] = [lane[0], [0, 1], [-2, 2]];
  const rand = random(key);
  options.splice(rand(3), 0, options.splice(1, 1)[0]);
  const choices = options.map((at) => {
    const hit = lane.some((p) => same(at, p)),
      near = distance(at, origin) === 1,
      ok = !hit && near;
    const result = hit ? 'Both hit' : near ? 'Covered flank' : 'Too far';
    const reason = hit
      ? why
      : near
        ? 'This neighbour is off the attack line. ' + why
        : 'The attack misses this hex but you leave a gap to ' + hero(front).name + '.';
    return choice(
      at,
      'Stand here',
      lengthText(distance(at, origin)) +
        ' from ' +
        hero(front).name +
        (hit ? ', directly behind.' : ', off the line.'),
      ok,
      result,
      reason,
      [
        frame(result, reason, {
          pieces: [...pieces, unit(hero(lead).unit_id, at)],
          arrows: [[shooter, origin, 'attack']],
          layers: [mark('lane', lane), mark(ok ? 'hit' : 'miss', [at])],
        }),
      ],
    );
  });
  bossDrills.push(
    puzzle({
      key,
      track,
      lead,
      actors: [front],
      opponents: [boss],
      rules: [rule],
      goal,
      skill: 'counterplay',
      question: 'Where can ' + hero(lead).name + ' stay beside ' + hero(front).name + ' and avoid the second hit?',
      setup:
        hero(boss).name +
        ' is attacking straight through ' +
        hero(front).name +
        '. Both will survive the first contact. Check the line before you move.',
      choices,
      start: { pieces, arrows: [[shooter, origin, 'attack']] },
      takeaway: why,
    }),
  );
}
through(
  'haarken',
  'Fall of Cadia Mirror',
  'sibyll',
  'kut',
  'HeraldOfTheApocalypse',
  'Step aside behind Kut',
  1,
  'Herald of the Apocalypse also hits the hex directly behind Kut.',
);
through(
  'tanksmasha',
  'Octarius Mirror',
  'thoread',
  'godswyl',
  'UnstoppableMomentumReworked',
  'Leave the charge lane',
  3,
  'Tanksmasha continues straight through Godswyl. The next victim takes a harder hit.',
);
through(
  'aethana',
  'Saim-Hann Mirror',
  'abraxas',
  'toth',
  'Loki_SwoopingHawk',
  'Dodge the flyover',
  2,
  'Aethana can hit two more enemies in the line behind Toth.',
);

// Doom has a hole in the middle. The other condition rules out a distant
// staging hex without implying that every distance greater than two is bad.
{
  const boss = 'eldryon',
    track = 'Saim-Hann Mirror',
    lead = 'yazaghor',
    key = bossKeys[boss];
  const ally: Hex = [2, 1],
    pieces = [unit(hero(boss).unit_id, origin), unit(hero('abraxas').unit_id, ally)];
  const ring = area(origin, 2, 2);
  const options: Hex[] = [
    [2, 0],
    [3, 0],
    [1, 0],
  ];
  const choices = options.map((at) => {
    const d = distance(origin, at),
      boost = distance(ally, at) === 1;
    const ok = boost && d !== 2;
    const result = d === 2 ? 'On the Doom ring' : boost ? 'Inside the ring' : 'Pacts lost';
    const reason =
      d === 2
        ? 'Two hexes is the exact distance that exposes Yazaghor to bonus damage.'
        : boost
          ? 'Three hexes clears Doom and leaves Abraxas beside Yazaghor.'
          : 'One hex clears Doom but breaks contact with Abraxas.';
    return choice(
      at,
      'Stage here',
      lengthText(d) + ' from Eldryon, ' + lengthText(distance(ally, at)) + ' from Abraxas.',
      ok,
      result,
      reason,
      [
        frame(result, reason, {
          pieces: [...pieces, unit(hero(lead).unit_id, at)],
          layers: [mark('ring', ring), mark(ok ? 'hit' : 'miss', [at])],
        }),
      ],
    );
  });
  bossDrills.push(
    puzzle({
      key,
      track,
      lead,
      actors: ['abraxas'],
      opponents: [boss],
      rules: ['Doom', 'InfernalPacts'],
      goal: 'Step off the Doom ring',
      skill: 'positioning',
      question: 'Where can Yazaghor stay beside Abraxas and avoid Doom?',
      setup:
        'Eldryon will hold his ground. Doom adds damage for his allies at exactly two hexes. Stay adjacent to Abraxas for a later ranged attack.',
      choices,
      start: { pieces },
      takeaway:
        'Both one and three hexes are off the Doom ring. Check your other position requirement before moving.',
    }),
  );
}
