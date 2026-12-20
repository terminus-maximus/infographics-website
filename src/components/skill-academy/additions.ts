import { tothFinale } from '../battle-tips/toth-finale.ts';
import { type Addition, verified } from './records.ts';

import { funMaps, ghost } from './fun.ts';
import { batchMaps } from './batches.ts';

export const additions: Addition[] = [{
  lesson: tothFinale, goal: 'Toth Has Had Enough', skill: 'targeting', aliases: 'Time Flux last hit healing',
  primary: ['thousTerminator'], supporting: [], originHero: 'thousTerminator', difficulty: 'Intermediate',
  takeaway: 'One missile is enough here. Save the direct hit for the only unmarked target.',
  rules: ['TimeFlux', 'HellfyreMissileRack', 'TerminatorArmour'], verified, family: 'missile-targets',
  feature: { thousTerminator: 3 }, places: ['academy', 'hero', 'fun'], funTitle: 'Toth Has Had Enough',
}, ...batchMaps, ...funMaps, ghost];
