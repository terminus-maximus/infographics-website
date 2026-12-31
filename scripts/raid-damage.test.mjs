import test from 'node:test';
import assert from 'node:assert/strict';
import { tierLabel, damageByFight, damageLineups, teamMatchups } from '../src/lib/raidDamage.ts';
import { bossStats, swapStats } from '../src/components/raid-teams/lineupStats.ts';

test('team sheets and Raid Meta separate boss scores from one map’s damage median', () => {
  const pick = { n:4, score:98.8155, average_damage:1285000, maximum_damage:1700000 };
  const swap = {
    anchor:'dorn-l4', comparison:{ candidate:{ median:1600000 } },
    runs:[{damage:1400000},{damage:1600000},{damage:1750000}],
  };
  assert.deepEqual(bossStats(pick),[4,'98.82','1.29M','1.70M']);
  assert.deepEqual(swapStats(swap),[3,'1.60M','1.58M','1.75M']);
  assert.throws(()=>swapStats({...swap,runs:[]}),/Missing fight/);
  assert.throws(()=>swapStats({...swap,comparison:undefined}),/Missing fight/);
});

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
      {...mech,identity:'old',score:80,window_days:365},team('Neuro',['Neuro','Abrax','Ahri','Archi','Abaddon'],45,['h'])]};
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

test('team sheets keep every current boss, the selected five, and gaps with or without runs', () => {
  const pick = (boss, archetype, heroes, extra = {}) => ({
    boss, archetype, heroes, mow:'Biovore', n:2, score:80, eligible:true, window_days:90,
    identity:[boss,archetype,...heroes].join('|'), stages:[{tier:'M1'}], ...extra
  });
  const lav = ['Lav','Kari','Traj','Boss','Vit'];
  const mech = ['Rho','Tan','Anu','Vit','Traj'];
  const first = pick('Dorn','Laviscus',lav);
  const alt = pick('Dorn','AdMech',mech);
  const champion = pick('Ghaz','AdMech',mech);
  const single = pick('Ghaz','Laviscus',['Kharn','Aesoth','Traj','Kari','Lav'],{n:1,eligible:false});
  const missing = pick('Lion','AdMech',mech);
  const old = pick('Tervigon','Laviscus',lav,{window_days:365});
  const audit = {
    policy:{evidence_window_days:90},
    picks:{ Dorn:{META:first,ALTERNATE:alt}, Ghaz:{META:champion}, Lion:{META:missing}, Tervigon:{META:old} },
    teams:[first,alt,champion,single,missing,old,
      pick('Dorn','Laviscus',['Traj','Lav','Kari','Boss','Aesoth'],{score:90}),
      pick('Lion','Laviscus',['Lav','Kari','Atla','Boss','Aesoth'])]
  };
  const rows=teamMatchups(audit,'Laviscus',[]);
  assert.deepEqual(rows.map(r=>[r.boss,r.status]),[['Dorn','META'],['Ghaz','GAP'],['Lion','GAP']]);
  assert.equal(rows[0].lineup,first);
  assert.deepEqual(rows[1].core,['Lav','Kari','Traj']);
  assert.deepEqual(rows[1].flex,['Kharn','Aesoth']);
  assert.equal(rows[1].label,'1 run');
  assert.equal(rows[1].meta,champion);
  assert.equal(rows[2].lineup,undefined);
  assert.deepEqual(rows[2].flex,[]);
  const [second]=teamMatchups(audit,'AdMech',[]);
  assert.equal(second.status,'ALTERNATE');
  assert.deepEqual([...second.core,...second.flex],mech);
  audit.teams = audit.teams.filter(t => t !== first);
  assert.throws(()=>teamMatchups(audit,'Laviscus',[]),/Missing selected lineup/);
});

test('a qualifying map takes priority over a gap, never over either boss-wide pick', () => {
  const heroes=['Lav','Kari','Traj','Atla','Helb'];
  const candidate = (boss, archetype, mow, score) => ({
    boss, archetype, heroes, mow, n:4, score, eligible:true, window_days:90,
    identity:[boss,archetype,mow].join('|'), stages:[{tier:'M3'}]
  });
  const top=candidate('Magnus','Custodes','Biovore',100);
  const recorded=candidate('Magnus','Laviscus','PBC',90);
  const scoped=candidate('Magnus','Laviscus','Biovore',85);
  const audit={policy:{evidence_window_days:90}, picks:{Magnus:{META:top}}, teams:[top,recorded,scoped]};
  const map={team:'Laviscus',boss:'Magnus',heroes:[...heroes].reverse(),machine:'Biovore',
    comparison:{tier:'M3',map:'Magnus_01'}};
  const rows=[map,{...map,historical:true},{...map,team:'Neuro'},{...map,boss:'Avatar'}];
  const [result]=teamMatchups(audit,'Laviscus',rows);
  assert.equal(result.status,'VIABLE');
  assert.equal(result.lineup,scoped);
  assert.deepEqual(result.limits,[map.comparison]);
  assert.equal(result.maps.length,1);
  assert.equal(damageLineups(audit,'Magnus',rows).find(r=>r.team==='Laviscus').lineup,scoped);
  for (const role of ['META','ALTERNATE']) {
    audit.picks.Magnus={META:top,[role]:recorded};
    const [pick]=teamMatchups(audit,'Laviscus',rows);
    assert.equal(pick.lineup,recorded);
    assert.equal(pick.status,role);
    assert.equal(pick.maps.length,1);
    assert.deepEqual(pick.limits,[]);
  }
  audit.picks.Magnus={META:top};
  audit.teams.pop();
  assert.throws(()=>teamMatchups(audit,'Laviscus',rows),/Missing map lineup/);
});

test('Situational tags follow the selected five and machine on one exact tier and map', () => {
  const heroes=['Rho','Tan','Anu','Vit','Traj'];
  const line={boss:'Dorn', archetype:'AdMech', heroes, mow:'Reanimator', score:55, n:5,
    eligible:true, identity:'five', window_days:90, stages:[{tier:'L4'},{tier:'M1'}], replay_ids:['a','b','c','d','e']};
  const audit={policy:{evidence_window_days:90,eligible_stages:['L4','M1']},picks:{Dorn:{}}, teams:[line]};
  const map={team:'AdMech',boss:'Dorn',heroes,machine:'Reanimator',comparison:{tier:'L4',map:'Dorn_06'}};
  const runs=new Map(line.replay_ids.map((id,i)=>[id,{boss:'Dorn',tier:i===4?'M1':'L4',
    map:i===3?'Dorn_07':'Dorn 06',damage:100+i}]));
  const rows=[map,{...map,machine:'Biovore',comparison:{tier:'L4',map:'Dorn_07'}}];
  const result=()=>damageByFight(audit,'Dorn',runs,rows).rows[0].cells;
  assert.deepEqual(result(),[{average:101,n:3,situational:true},{average:103,n:1},{average:104,n:1}]);
  audit.picks.Dorn.ALTERNATE=line;
  assert.ok(result().every(c=>!c.situational));
});
