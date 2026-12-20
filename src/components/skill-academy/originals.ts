import type { Review, Difficulty } from './records.ts';
import { verified } from './records.ts';

// Authored relationships. A unit on the board or in a replay is not a guide placement.
const varro = 'ultraTigurius', bellator = 'ultraInceptorSgt', certus = 'ultraEliminatorSgt';
const burchard = 'templAggressor', godswyl = 'templSwordBrother';
const kut = 'astraBullgryn', sibyll = 'astraPrimarisPsy', thaddeus = 'astraOrdnance';
const toth = 'thousTerminator', abraxas = 'thousInfernalMaster', yaz = 'thousTzaangor';
const imospekh = 'necroDestroyer', makhotep = 'necroWarden', aleph = 'necroSpyder';
const eldryon = 'eldarFarseer', aethana = 'eldarAutarch', calandis = 'eldarRanger';
const angrax = 'blackTerminator', archi = 'blackPossession';
const snappa = 'orksKillaKan', gibba = 'orksBigMek', boss = 'orksWarboss';

function review(primary: string[], supporting: string[], rules: string[], takeaway: string,
  difficulty: Difficulty = 'Starter', feature: Record<string, number> = { [primary[0]]: 1 },
  family?: string): Review {
  return { primary, supporting, difficulty, takeaway, feature, family, verified, rules,
    places: ['academy', 'daily', ...(Object.keys(feature).length ? ['hero' as const] : [])] };
}
const landing = (others: string[], rank = 0) => review([bellator], [aleph, makhotep, ...others],
  ['DeathFromAbove','Flying'], 'Count Bellator’s landing hex before you count his summons.', 'Starter',
  rank ? { [bellator]: rank } : {}, 'inceptor-landings');
export const originals: Record<string, Review> = {
  wrath: review([varro], [], ['StormOfWrath'], 'Hit the cluster from its near edge. Only the first target has to be in range.'),
  boltstorm: review([burchard], [], ['Boltstorm'], 'Check that each neighbour is also in shooting range.'),
  'frag-bomb': review([kut], [sibyll], ['FragBomb'], 'Check the allies around the target before throwing the bomb.', 'Starter', undefined, 'blast-radius'),
  missiles: review([toth], [], ['HellfyreMissileRack'], 'Pick a marked enemy when it needs two hits.', 'Starter', undefined, 'missile-targets'),
  overwatch: review([imospekh], [], ['InescapableDeath','Overwatch'], 'Hold fire and make sure that first Overwatch attack kills.', 'Intermediate'),
  nightshroud: review([sibyll], [kut, thaddeus], ['Nightshroud'], 'Start beside Sibyll to cross Overwatch safely.'),
  doom: review([eldryon], [calandis, aethana], ['Doom'], 'Count two hexes to each enemy you want to debuff.'),
  command: review([aethana], [calandis, eldryon], ['PathOfCommand','Doom'], 'Keep the attacker inside Aethana’s aura and the enemy on Doom’s ring.'),
  assault: review([angrax], [], ['HatefulAssault','TeleportStrike'], 'Stand by the hexes the enemy will leave.', 'Starter', undefined, 'departure'),
  push: review([godswyl], [], ['ThunderousAssault'], 'Check the tile behind the target before committing to the push.'),
  'bellator-1': landing([], 1),
  'bellator-2': landing([varro, certus]),
  'bellator-3': landing([varro, certus], 2),
  shock: review([bellator], [], ['ShockAssault'], 'Attack from beside both Inceptors so each can join in.', 'Intermediate', { [bellator]: 3 }),
  strategy: review([makhotep], [aleph, imospekh], ['AdaptiveStrategy','ScarabHive','RelentlessMarch'], 'Get beside both swarms before giving them another action.'),
  horror: review([archi], [], ['Possession'], 'Take the killing shot at range for a Blue Horror.', 'Starter', undefined, 'possession'),
  bloodletter: review([archi], [], ['Possession'], 'Finish in melee for a Bloodletter.', 'Starter', { [archi]: 2 }, 'possession'),
  'power-trip': review([snappa], [gibba], ['PowerTrip','Mechanic','Mechanical'], 'Repair Snappa to full before his normal shot.', 'Intermediate'),
  waaagh: review([boss], [], ['Waaagh'], 'Use the active while stationary and leave room for the Boyz.'),
  'first-screamer': review([abraxas], [], ['MasterOfTheTutelaries','InfernalPacts'], 'Leave a landing hex beside both Abraxas and his target.', 'Intermediate'),
  swap: review([yaz, abraxas], [toth], ['SorcerousFacade','MasterOfTheTutelaries','InfernalPacts'], 'Yazaghor attacks before swapping. Save a shot for the new position.', 'Advanced', { [yaz]: 1, [abraxas]: 2 }),
  'toth-shot': review([toth, abraxas], [yaz], ['MasterOfTheTutelaries','InfernalPacts','SorcerousFacade'], 'A normal ranged shot beside Abraxas gets the Psychic hit you need.', 'Advanced', { [toth]: 2, [abraxas]: 3 }),
};
