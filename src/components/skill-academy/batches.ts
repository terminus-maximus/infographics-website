import { scenario, type Scenario } from './scenario.ts';
import group1 from './lessons/group-01.json' with { type: 'json' };
import group2 from './lessons/group-02.json' with { type: 'json' };
import group3 from './lessons/group-03.json' with { type: 'json' };
import group4 from './lessons/group-04.json' with { type: 'json' };
import group5 from './lessons/group-05.json' with { type: 'json' };
import group6 from './lessons/group-06.json' with { type: 'json' };
import group7 from './lessons/group-07.json' with { type: 'json' };
import group8 from './lessons/group-08.json' with { type: 'json' };
import group9 from './lessons/group-09.json' with { type: 'json' };
import group10 from './lessons/group-10.json' with { type: 'json' };
import group11 from './lessons/group-11.json' with { type: 'json' };
import group12 from './lessons/group-12.json' with { type: 'json' };
import group13 from './lessons/group-13.json' with { type: 'json' };
import group14 from './lessons/group-14.json' with { type: 'json' };
import group15 from './lessons/group-15.json' with { type: 'json' };
import group16 from './lessons/group-16.json' with { type: 'json' };
import group17 from './lessons/group-17.json' with { type: 'json' };
import group18 from './lessons/group-18.json' with { type: 'json' };
import group19 from './lessons/group-19.json' with { type: 'json' };
import group20 from './lessons/group-20.json' with { type: 'json' };
import group21 from './lessons/group-21.json' with { type: 'json' };

const groups: unknown[] = [
  group1,
  group2,
  group3,
  group4,
  group5,
  group6,
  group7,
  group8,
  group9,
  group10,
  group11,
  group12,
  group13,
  group14,
  group15,
  group16,
  group17,
  group18,
  group19,
  group20,
  group21,
];
export const batchMaps = (groups.flat() as Scenario[]).map(scenario);
