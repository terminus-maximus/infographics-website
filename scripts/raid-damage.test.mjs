import test from 'node:test';
import assert from 'node:assert/strict';
import { tierLabel, damageByFight, damageLineups } from '../src/lib/raidDamage.ts';

test('single runs take priority and limited evidence is relative to the boss', () => {
  const field = new Set(['L4','L5','M1']);
  assert.equal(tierLabel(1,['L4'],field),'1 run');
  assert.equal(tierLabel(5,['L4'],field),'L4 only');
  assert.equal(tierLabel(2,['M1'],field),'M1 only');
  assert.equal(tierLabel(4,['L4','L5'],field),'Legendary only');
  assert.equal(tierLabel(2,['L4','M1'],field),'');
  assert.equal(tierLabel(5,['L4','L5'],new Set(['L4','L5'])),'');
  assert.equal(tierLabel(2,['M3'],new Set(['M3'])),'');
});

test('compare one exact lineup per team, with separate maps, missing runs and singletons', () => {
  const team = (archetype, heroes, score, ids, tier='L4') => ({
    boss:'Dorn', archetype, heroes, score, identity:ids.join('|'), window_days:90,
    replay_ids:ids, n:ids.length, eligible:ids.length>=2, stages:[{tier}]
  });
  const meta=team('Laviscus',['Lav','Kari','Traj'],100,['a','b','c']);
  const alt=team('Battlesuits',['Farsight','Revas','Lhykis'],75,['d','e'],'M1');
  const mech=team('AdMech',['Rho','Tan'],55,['f','g']);
  const audit={policy:{evidence_window_days:90,eligible_stages:['L4','M1']},
    picks:{Dorn:{META:meta,ALTERNATE:alt}}, teams:[meta,alt,mech,
      team('AdMech',['Rho','Tan'],70,['x']),team('AdMech',['Rho','Tan'],40,['y','z'],'M1'),
      {...mech,identity:'old',score:80,window_days:365},team('Neuro',['Neuro','Abrax','Ahri'],45,['h'])]};
  const library=new Map(Array.from('abcdefgh',(id,i)=>[id,{boss:'Dorn',tier:'de'.includes(id)?'M1':'L4',
    map:i===2?'Dorn_07':'de'.includes(id)?'Dorn_03':i?'Dorn_06':'Dorn 06',damage:100+i*10}]));
  const {columns,rows}=damageByFight(audit,'Dorn',library);
  assert.deepEqual(columns.map(c=>c.key),['Dorn|L4|Dorn_06','Dorn|L4|Dorn_07','Dorn|M1|Dorn_03']);
  assert.deepEqual(rows.map(r=>r.label),['','','1 run','L4 only']);
  assert.deepEqual(rows[0].cells,[{n:2,average:105},{n:1,average:120},null]);
  assert.deepEqual(rows[3].cells,[{n:2,average:155},null,null]);
  assert.equal(damageLineups(audit,'Dorn')[3].lineup,mech);
  library.delete('f');
  assert.throws(()=>damageByFight(audit,'Dorn',library),/Missing/);
});
