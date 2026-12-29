import type { Addition } from './records.ts';
import { funMaps, ghost } from './fun.ts';
import { batchMaps } from './batches.ts';

export const additions: Addition[] = [...batchMaps, ...funMaps, ghost];
