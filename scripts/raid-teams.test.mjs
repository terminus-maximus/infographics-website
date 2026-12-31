import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { raidMetaGraphic, raidMetaHref } from '../src/data/raidMetaGraphics.ts';
import { buildGuides, compareFight, describeFlexLead, rankFlex, teamCores, teamNames, teamHref, viableRule, raidRoleNames } from '../src/lib/raidTeams.ts';
import { coverage, initialPair, rankPairs } from '../src/components/raid-teams/coverage.ts';
import { matchRoster } from '../src/lib/raidRoster.ts';
import { createReplayLibraryData } from '../src/lib/replayLibrary.ts';
import { createRaidReplayExamples, raidExampleTimestamp } from '../src/lib/raidReplayExamples.ts';
import { createReplayHeroOrder } from '../src/lib/replayHeroOrder.ts';

function fixture() {
  const replays = [];
  const audit = { policy: { evidence_window_days: 90, eligible_stages: ['L4','L5','M1','M2','M3'] }, primary_replays: 0, teams: [], picks: { Avatar: {} } };
  function lineup(archetype, flex, damages, mow = 'Biovore', map = 'Avatar_05', days = 90, tier = 'L5') {
    const heroes = [...teamCores[archetype].slice(0,5-flex.length), ...flex];
    const identity = [...heroes].sort().join('|') + '||MOW:' + mow.toLowerCase();
    const replay_ids = damages.map((damage,i) => {
      const id = 'youtube:' + replays.length;
      replays.push({ id, tier, map, team:archetype, heroes:[...heroes].reverse(), boss:'Avatar', damage, creator:'Credit ' + (i%2), source:'youtube', mow, videoUrl:id });
      return id;
    });
    if (days === 90) audit.primary_replays += damages.length;
    const t = { archetype, identity, heroes, mow, boss:'Avatar', window_days:days, replay_ids, n:damages.length };
    audit.teams.push(t);
    return t;
  }
  audit.picks.Avatar.META = lineup('Laviscus', ['Boss','Aesoth'], [100,100,100]);
  const swap = (values = [80,80,80], ...extra) => lineup('Laviscus', ['Boss','Vit'], values, ...extra);
  const view = () => buildGuides(audit, replays);
  const viable = () => view().filter(r=>r.comparison);
  return { audit, replays, lineup, swap, view, viable };
}
test('the four confirmed cores include a two-member AdMech core',()=>{
  assert.deepEqual(teamCores, { Laviscus:['Lav','Kari','Traj'], Battlesuits:['Revas','Farsight','Lhykis'], Neuro:['Neuro','Abrax','Ahri','Archi','Abaddon'], AdMech:['Rho','Tan'] });
  assert.deepEqual(viableRule, { percent:80, runs:3, credits:2 });
});
test('public raid labels preserve stored role keys and Neuro has no flex ranking',()=>{
  assert.deepEqual(raidRoleNames,{META:'Meta',ALTERNATE:'Secondary',VIABLE:'Situational'});
  const variants=[{team:'Neuro',role:'ALTERNATE',boss:'Cawl',flex:['other'],historical:false}];
  assert.deepEqual(rankFlex('Neuro',variants,[]),[]);
});
test('an exact 80 percent qualifies and subthreshold damage never rounds up',()=>{
  const f=fixture(); f.swap([1,80,2500]); assert.equal(f.viable()[0].comparison.percent,80);
  f.replays[4].damage=79.9999; assert.equal(f.viable().length,0);
});
test('field median protects against a weak META and includes singletons',()=>{
  const f=fixture(); f.swap([100,100,100]);
  for(let i=0;i<7;i++)f.lineup('Neuro',['Archi', 'H'+i],[140]);
  assert.equal(f.viable().length,0);
});
test('field and reference use a raw even median on the same map',()=>{
  const f=fixture(); f.swap([120,150,160]);
  const c=f.viable()[0].comparison;
  assert.equal(c.field.median,110);
  assert.equal(c.reference,110);
  assert.equal(c.candidate.median,150);
});
test('both sides need two actual credits after case and whitespace normalization',()=>{
  for (const side of [0,3]) {
    const f=fixture(); f.swap();
    [' RePeAt ','repeat','Unknown player'].forEach((name,i)=>f.replays[side+i].creator=name);
    assert.equal(f.viable().length,0);
  }
});
test('one source can qualify and a weak source remains visible',()=>{
  const f=fixture(); f.swap([25,100,100,100,100]);
  f.replays[3].source='raidman';
  const c=f.viable()[0].comparison;
  assert.deepEqual(c.candidate.sources.map(s=>[s.label,s.n,s.median]),[['YouTube',4,100],['Raidman',1,25]]);
  assert.equal(c.meta.sources.length,1);
});
test('two recordings on either side are insufficient',()=>{
  const f=fixture(); f.swap([90,90]);
  assert.equal(f.viable().length,0);
  assert.equal(compareFight(f.replays.slice(0,3),f.replays.slice(3),f.replays),undefined);
});
test('different tiers, machines, maps and unknown maps cannot be pooled',()=>{
  const f=fixture(); f.swap([120,120]);f.swap([120],'PBC');f.swap([120], 'Biovore','Avatar_04');
  f.swap([120],'Biovore','Avatar_05',90,'M2');
  assert.equal(f.viable().length,0);
  const noMap=fixture();noMap.swap([120,120,120]);noMap.replays.forEach(r=>r.map='Unmapped');
  assert.equal(noMap.viable().length,0);
});
test('alternate stays unique and a machine change may qualify separately',()=>{
  const f=fixture();
  f.audit.picks.Avatar.ALTERNATE=f.lineup('Battlesuits',['Actus','Darkstrider'],[110,110,110],'Reanimator');
  f.lineup('Battlesuits',['Actus','Darkstrider'],[120,120,120],'PBC');
  assert.deepEqual(f.viable().map(r=>r.machine),['PBC']);
});
test('historical teams appear separately and cannot seed new recommendations',()=>{
  const f=fixture(); f.swap([120,120,120],'Biovore','Avatar_05',365);
  assert.equal(f.viable().length,0);
  const g=fixture(); g.swap([120,120,120]);
  g.audit.picks.Avatar.META={...g.audit.picks.Avatar.META, window_days:365};
  assert.ok(g.view()[0].historical);
  assert.equal(g.viable().length,0);
});
test('a duplicate ID, a different machine or a lost recording stops build',()=>{
  const f=fixture(); f.swap(); f.replays.push({...f.replays[0]});assert.throws(f.view,/Duplicate public/);
  f.replays.pop();f.replays[0].mow='PBC'; assert.throws(f.view,/does not match/);
  f.replays[0].mow='Biovore';f.replays.pop();assert.throws(f.view,/does not match/);
});
test('replay lists preserve guide order and cap each exact fight independently of the scored runs',()=>{
  const runs = Array.from({length: 13}, (_,i) => ({
    id: 'youtube:' + i, boss: 'Avatar', damage: i * 100, map: i === 12 ? 'Avatar_02' : 'Avatar_01',
  }));
  const examples = createRaidReplayExamples(runs, [
    {boss_clean:'Avatar', meta_choice:'META', replay_id:runs[4].id, evidence_role:'ranking'},
    {boss_clean:'Avatar', meta_choice:'META', video_id:'12', evidence_role:'supplemental'},
  ]);
  assert.deepEqual(examples.forBoss('Avatar','META').map(r=>[r.id,r.supplemental]), [['youtube:4',false],['youtube:12',true]]);
  assert.deepEqual(examples.forBoss('Avatar','ALTERNATE'), []);
  const exact = runs.filter(r=>r.map==='Avatar_01');
  const snapshot = structuredClone(exact);
  assert.deepEqual(examples.forLineup(exact).map(r=>r.id),exact.slice(-10).reverse().map(r=>r.id));
  assert.deepEqual(exact,snapshot);
  assert.throws(()=>examples.forLineup([{id:'missing'}]),/Missing lineup replay/);
});
test('example dates preserve unzoned upload days and respect Raidman timestamps',()=>{
  const late = '12/27/2026 11:45 PM';
  const upload = {source:'youtube',publishedAt:late,publishedAtTimestamp:Date.parse(late)};
  assert.equal(raidExampleTimestamp(upload), Date.UTC(2026,11,27,23,45));
  const battle = '2026-12-27T23:45:00-08:00';
  assert.equal(raidExampleTimestamp({source:'raidman',publishedAt:battle,publishedAtTimestamp:Date.parse(battle)}),
    Date.UTC(2026,11,28,7,45));
});
test('all published picks map to exact five-hero combinations and preserve the source',()=>{
  const read=path=>JSON.parse(readFileSync('src/data/'+path+'.json','utf8'));
  const scores=read('BossMeta_Scoring'), original=JSON.stringify(scores);
  const lib=path=>read('replay-library/'+path);
  const yt=lib('replay-library-export-manifest').replays_filename;
  const ytRows=lib(yt.replace(/\.json$/,''));
  const full=createReplayLibraryData([...ytRows,...lib('raidman-replays')],lib('bosses'),lib('characters'),lib('maps_directory'),lib('team_templates'),createReplayHeroOrder(ytRows));
  const rows=buildGuides(scores,full.replays);
  const refs=read('BossMeta_WebsiteReplayMap');
  const panels=createRaidReplayExamples(full.replays,refs);
  assert.equal(JSON.stringify(scores),original);
  for(const [boss,pairs] of Object.entries(scores.picks))for(const [role,t] of Object.entries(pairs)){
    if(!t)continue;
    const examples=panels.forBoss(boss,role);
    const ordered=refs.filter(r=>r.boss_clean===boss && r.meta_choice===role).slice(0,10);
    assert.deepEqual(examples.map(r=>r.id), ordered.map(r=>r.replay_id || 'youtube:'+r.video_id));
    for(const replay of examples) {
      assert.equal(replay.boss,boss);
      assert.equal(replay.team,t.archetype);
      assert.equal(replay.mow,t.mow);
      assert.deepEqual([...replay.heroes].sort(),[...t.heroes].sort());
      assert.equal(t.replay_ids.includes(replay.id),!replay.supplemental);
    }
    if(!teamNames.includes(t.archetype))continue;
    const row=rows.find(r=>r.boss===boss&&r.role===role);
    assert.equal(row.team,t.archetype);
    assert.deepEqual([...row.runs.map(r=>r.id)].sort(),[...t.replay_ids].sort());
  }
  for(const row of rows){
    assert.deepEqual([...teamCores[row.team].filter(h=>!row.absent.includes(h)),...row.flex].sort(),[...row.heroes].sort());
    if(row.comparison){
      assert.ok(row.comparison.percent>=80);
      for(const r of [...row.runs,...row.comparison.metaRuns]){
        assert.equal(r.boss,row.boss);assert.equal(r.tier,row.comparison.tier);assert.equal(r.map.replaceAll(' ','_'), row.comparison.map);
      }
    }
  }
});
function requirements() {
  const items = [];
  const add = (boss, needs, limited=false, inSeason=false)=>items.push({ id:'row'+items.length, boss, needs, limited, seasons:inSeason?{'117':{}}:{} });
  add('Avatar',['Boss','Aesoth','m:Bio']);add('Szarekh',['Boss','Aesoth','m:Bio'],false,true);
  add('Screamer',['Boss','Aesoth','m:PBC']);add('Ghaz',['Aesoth','Vit','m:Bio'],false,true);
  add('Dorn',['Boss','Vit','m:Bio']);add('Avatar',['Boss','Vit','m:Bio'],true);
  add('Cawl',['Dante','Kharn','m:Bio']);add('Magnus',['Atla','Helb','m:Bio'],true);
  return items;
}
test('Vitruvius takes a three-boss roster to five with one extra Avatar option',()=>{
  const r=requirements(), roster=new Set(['Aesoth','Boss','m:PBC','m:Bio']);
  let view=matchRoster(r,roster);
  assert.equal(view.general.length,3);
  assert.deepEqual(view.plans[0].add,['Vit']);assert.deepEqual(view.plans[0].added,['Ghaz','Dorn']);
  roster.add('Vit'); view=matchRoster(r,roster);
  assert.equal(view.general.length,5);assert.equal(view.limited.length,0);
  roster.delete('Aesoth');view=matchRoster(r,roster);
  assert.deepEqual(view.general,['Dorn']);assert.deepEqual(view.limited,['Avatar']);
});
test('require the machine and use only the matching season loop',()=>{
  const r=requirements(), roster=new Set(['Aesoth','Boss','m:Bio','Vit','Helb','Atla']);
  const view=matchRoster(r,roster);
  assert.ok(!view.general.includes('Screamer'));
  assert.deepEqual(view.limited,['Magnus']);
  const s=matchRoster(r,roster,'117');
  assert.deepEqual(s.general,['Szarekh','Ghaz']);assert.equal(s.limited.length,0);
  assert.equal(matchRoster(r,roster,'118').requirements.length,0);
});
test('when no one hero is enough show the shortest full set, with no duplicate bosses',()=>{
  const r=requirements(), starter=matchRoster(r,new Set());
  assert.ok(starter.plans.every(p=>p.add.length===3));
  assert.deepEqual(starter.plans[0].added,['Avatar','Szarekh']);
  const all=matchRoster(r,new Set(r.flatMap(row=>row.needs)));
  assert.equal(all.plans.length,0);
});

test('Raid Meta and the four team pages have distinct artwork, previews and destinations', () => {
  assert.equal(raidMetaHref, '/guild-raid/raid-meta/');
  const overview = readFileSync('src/pages' + raidMetaHref + 'index.astro', 'utf8');
  assert.match(overview, /raidMetaGraphic\('Overall'\)/);
  const revisions = JSON.parse(readFileSync('src/data/infographicRevisions.json', 'utf8'));
  const { families } = JSON.parse(readFileSync('src/data/artworkDerivatives.json', 'utf8'));
  const { sources } = JSON.parse(readFileSync('src/data/socialImageVersions.json', 'utf8'));
  const urls = new Set();
  for (const subject of ['Overall', ...teamNames]) {
    const g = raidMetaGraphic(subject);
    assert.equal(g.href, subject === 'Overall' ? raidMetaHref : teamHref(subject));
    const id = 'raid-meta-' + subject.toLowerCase();
    const family = families[id];
    assert.equal(g.image, family.source.src);
    assert.ok(Object.hasOwn(revisions, g.image));
    const roles = Object.fromEntries(family.derivatives.map(d => [d.role, d]));
    assert.equal(g.preview, roles.display.src);
    assert.equal(g.large, roles['large-display'].src);
    assert.equal(g.thumbnail, roles.thumbnail.src);
    assert.equal(sources[g.preview].sourceSha256, roles.display.sha256);
    urls.add(sources[g.preview].output);
  }
  assert.equal(urls.size, teamNames.length + 1);
});
test('each guide has a stable Guild Raid page and its own anchors', () => {
  assert.deepEqual(teamNames.map(teamHref), ['/guild-raid/laviscus/', '/guild-raid/battlesuits/', '/guild-raid/neuro/', '/guild-raid/admech/']);
  for (const team of teamNames) {
    const page = readFileSync('src/pages' + teamHref(team).slice(0,-1) + '.astro', 'utf8');
    assert.ok(page.includes('<TeamGuide team="' + team + '"'));
  }
  const f=fixture(); f.swap();
  for (const row of f.view()) assert.equal(row.href, '/guild-raid/laviscus/#' + row.anchor);
});
test('flex counts deduplicate the same boss across maps and roles and skip core heroes, history and unrelated teams', () => {
  const f=fixture();
  f.swap();
  f.lineup('Laviscus',['Boss','Kharn'],[98,99,100]);
  const rows=f.view();
  rows.push({...rows[0],team:'Neuro',boss:'Lion',flex:['Boss','Other']},
    {...rows[0],historical:true,boss:'Hive Tyrant',flex:['Boss','Atla']},
    {...rows[0],boss:'Dorn',flex:['Boss','Vit','Lav','Traj','Kari']});
  const old=structuredClone(rows);
  const ranked=rankFlex('Laviscus',rows,['Aesoth','Boss']);
  assert.deepEqual(ranked.map(r=>r.token),['Boss','Vit','Aesoth','Kharn']);
  assert.deepEqual(ranked[0],{token:'Boss',total:2,byRole:{META:['Avatar','Dorn'],VIABLE:['Avatar'],ALTERNATE:[]}});
  assert.deepEqual(rows,old);
});
test('distinct bosses, then META, then Secondary, then editorial tie order', () => {
  const row=(boss,role,...flex)=>({team:'Laviscus',boss,role,flex,historical:false});
  const rows=[row('Avatar','META','Boss','Aesoth'),row('Dorn','META','Boss','Vit'),
    row('Ghaz','ALTERNATE','Aesoth','Vit'),row('Avatar','VIABLE','Boss','Kharn'),
    row('Cawl','META','Kharn','Dante'),row('Magnus','VIABLE','Atla','Helb')];
  const priority=['Aesoth','Kharn','Vit','Boss','Helb','Atla'];
  const ranked=rankFlex('Laviscus',rows,priority);
  assert.deepEqual(ranked.map(r=>r.token),['Boss','Aesoth','Vit','Kharn','Dante','Helb','Atla']);
  assert.deepEqual(rankFlex('Laviscus',[...rows].reverse(),priority),ranked);
  assert.deepEqual(rankFlex('Neuro',rows,priority),[]);
});
test('a hero whose only lineup is Situational gets the exact boss once', () => {
  const f=fixture();
  f.swap();
  const rank=rankFlex('Laviscus',f.view(),[]);
  assert.deepEqual(rank.find(r=>r.token==='Vit'),{token:'Vit',total:1,byRole:{META:[],VIABLE:['Avatar'],ALTERNATE:[]}});
});

test('when two upgrades add equal coverage the roster follows the published build order', () => {
  const r = ['Atla', 'Dante'].map((key,i) => ({ id:key,boss:['Mortarion','Lion'][i],limited:false,needs:[key],seasons:{} }));
  assert.deepEqual(matchRoster(r,new Set(),'', ['Dante','Atla']).plans.map(p=>p.add), [['Dante'],['Atla']]);
  r.push({id:'second',boss:'Magnus',limited:false,needs:['Atla'],seasons:{}});
  assert.deepEqual(matchRoster(r,new Set(),'', ['Dante','Atla']).plans[0].add, ['Atla']);
});

test('the explanation updates when a new Secondary breaks an AdMech tie', () => {
  const row=(boss,flex)=>({team:'AdMech',role:'ALTERNATE',historical:false,boss,flex});
  const rows=[row('Dorn',['Anu','Traj','Vit']),row('Riptide',['Anu','Traj','Ammuk'])];
  const label=k=>({Anu:'Anuphet',Traj:'Trajann',Vit:'Vitruvius',Ammuk:'Âmmuk'})[k];
  const lead=()=>describeFlexLead(rankFlex('AdMech',rows,['Anu','Traj','Vit','Ammuk']),label,'Build Anuphet first.');
  assert.equal(lead(),'Both cover the same 2 bosses. Build Anuphet first.');
  rows.push(row('Screamer',['Anu','Vit','Ammuk']));
  assert.match(lead(),/Anuphet covers 3 bosses and Trajann covers 2\b/);
  assert.match(lead(),/Screamer-Killer gives Anuphet the edge/);
  assert.doesNotMatch(lead(),/same 2 bosses/);
});
test('equal boss totals with different roles name the actual reason for the first pick', () => {
  const rows=[
    {team:'Laviscus',boss:'Avatar',role:'META',flex:['Boss','Aesoth']},
    {team:'Laviscus',boss:'Dorn',role:'META',flex:['Boss','Vit']},
    {team:'Laviscus',boss:'Ghaz',role:'ALTERNATE',flex:['Aesoth','Vit']},
  ];
  assert.equal(describeFlexLead(rankFlex('Laviscus',rows,['Boss','Aesoth','Vit']),k=>k),
    'Boss and Aesoth both cover 2 bosses. Boss leads 2 to 1 on META picks.');
});

test('one boss earns one color, with META ahead of Secondary and map-only swaps excluded', () => {
  const rows = [
    {boss:'A',meta:'One',alternate:'Two'},
    {boss:'B',meta:'Two',alternate:'One'},
    {boss:'C',meta:'Three',alternate:'Two'},
    {boss:'D',meta:'Three',viable:'Two'},
    {boss:'E'}
  ];
  const pair = coverage(rows,'One','Two');
  assert.deepEqual(pair.gold,['A','B']);
  assert.deepEqual(pair.secondary,['C']);
  assert.deepEqual(pair.gaps,['D','E']);
  assert.deepEqual(pair.upgrades,['B']);
  assert.deepEqual(pair.newGold,['B']);
  assert.deepEqual(pair.added,['C']);
  const reverse = coverage(rows,'Two','One');
  for (const key of ['gold','secondary','gaps']) assert.deepEqual(pair[key],reverse[key]);
  assert.deepEqual(reverse.newGold,['A']);
  assert.deepEqual(reverse.added,[]);
  assert.deepEqual(coverage(rows,'Two','Two').newGold,[]);
  assert.deepEqual(coverage(rows,'Two').gold,['B']);
});

test('pair ranking sorts on gold, then Secondary coverage, then guide order', () => {
  const fights = [{boss:'A',meta:'A',alternate:'C'},{boss:'B',meta:'B',alternate:'D'},{boss:'C',meta:'B',alternate:'A'}];
  const pairs = rankPairs(fights,['D','A','B','C']);
  assert.deepEqual(pairs.map(p=>p.first+p.second),['AB','BC','DB','DA','AC','DC']);
  assert.equal(pairs[0].gold.length,3);
  assert.equal(pairs[1].secondary.length,1);
  assert.equal(pairs[2].secondary.length,0);
  assert.deepEqual(rankPairs(fights,['A']),[]);
  assert.equal(coverage([],'A').total,0);
});

test('the latest comparison covers the distinct recent boss picks for every pair', () => {
  const { policy, picks } = JSON.parse(readFileSync(new URL('../src/data/BossMeta_Scoring.json',import.meta.url)));
  const recent = p => p?.window_days === policy.evidence_window_days ? p.archetype : undefined;
  const rows = Object.entries(picks).map(([boss,pair]) => ({
    boss,meta:recent(pair.META),alternate:recent(pair.ALTERNATE)
  })).filter(r=>r.meta || r.alternate);
  const teams = Array.from(new Set([...teamNames, ...rows.flatMap(r=>[r.meta,r.alternate]).filter(Boolean)]));
  const pairs = rankPairs(rows,teams);
  assert.equal(pairs.length,teams.length*(teams.length-1)/2);
  const { first, second } = initialPair(pairs,teams);
  const lead = coverage(rows,first,second);
  assert(pairs.every(p => p.gold.length < lead.gold.length ||
    (p.gold.length === lead.gold.length && p.secondary.length <= lead.secondary.length)));
  for (const pair of pairs) {
    const selected = [pair.first,pair.second];
    const match = p => selected.includes(recent(p));
    const gold = rows.filter(r=>match(picks[r.boss].META)).map(r=>r.boss);
    const alternate = rows.filter(r=>!gold.includes(r.boss) && match(picks[r.boss].ALTERNATE)).map(r=>r.boss);
    assert.deepEqual(pair.gold,gold);
    assert.deepEqual(pair.secondary,alternate);
    assert.equal(new Set([...gold,...alternate,...pair.gaps]).size, rows.length);
    assert.equal(pair.total,rows.length);
  }
});

test('the default follows the most META wins even when a different team has the widest coverage', () => {
  const teams = ['Blue','West','East','Extra'];
  const original = [
    {boss:'A',meta:'Blue',alternate:'East'},
    {boss:'B',meta:'Blue',alternate:'East'},
    {boss:'C',meta:'West',alternate:'Blue'},
    {boss:'D',meta:'West',alternate:'Blue'},
    {boss:'E',meta:'Extra',alternate:'Blue'}
  ];
  const open = rows => initialPair(rankPairs(rows,teams),teams);
  assert.deepEqual(open(original),{first:'Blue',second:'West'});
  const changed = original.map(row => row.meta === 'Blue'
    ? {...row,meta:'East',alternate:'Blue'} : row);
  // Blue now has a Secondary for all five bosses but no META picks.
  assert.equal(coverage(changed,'Blue').secondary.length,5);
  assert.deepEqual(open(changed),{first:'West',second:'East'});
  assert.deepEqual(open(changed.slice(2)),{first:'West',second:'Extra'});
  assert.deepEqual(open(original),{first:'Blue',second:'West'});
});

test('shared teams, solo, stale parameters, and gold ties resolve consistently', () => {
  const teams = ['A','B','C','D'];
  const fights = [
    {boss:'1',meta:'B',alternate:'D'},
    {boss:'2',meta:'B',alternate:'A'},
    {boss:'3',meta:'C',alternate:'A'},
    {boss:'4',meta:'D',alternate:'C'}
  ];
  const pairs = rankPairs(fights,teams);
  const resolve = (team,partner) => initialPair(pairs,teams,team,partner);
  // B and C have more Secondary coverage than B and D at the same gold count.
  assert.deepEqual(resolve(),{first:'B',second:'C'});
  assert.deepEqual(resolve('retired','unknown'),resolve());
  assert.deepEqual(resolve('D'),{first:'D',second:'B'});
  assert.deepEqual(resolve('C','C'),{first:'C',second:'B'});
  assert.deepEqual(resolve(null,'B'),{first:'C',second:'B'});
  assert.deepEqual(resolve('A','D'),{first:'A',second:'D'});
  assert.deepEqual(resolve('A','none'),{first:'A',second:''});
  assert.deepEqual(initialPair([],['A']),{first:'A',second:''});
  assert.deepEqual(initialPair([],[]),{first:'',second:''});
});

test('a map swap can explain a gap but cannot raise a pair’s ranking', () => {
  const fights = [
    {boss:'Magnus',meta:'A',alternate:'B',situational:['B','C','C']},
    {boss:'Dorn',meta:'A',alternate:'D',situational:['C']},
    {boss:'Riptide',meta:'C',alternate:'B',situational:['C']},
    {boss:'Lion',meta:'B',alternate:'D'}
  ];
  const solo = coverage(fights,'C');
  assert.deepEqual(solo.gold,['Riptide']);
  assert.deepEqual(solo.situational,['Magnus','Dorn']);
  assert.deepEqual(solo.gaps,['Lion']);
  const pair = coverage(fights,'B','C');
  assert.deepEqual(pair.secondary,['Magnus']);
  assert.deepEqual(pair.situational,['Dorn']);
  const order = rows => rankPairs(rows,['A','B','C','D']).map(p=>[p.first,p.second]);
  assert.deepEqual(order(fights),order(fights.map(({situational,...fight})=>fight)));
});
