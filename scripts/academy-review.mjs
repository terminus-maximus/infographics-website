import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { exercises, boardData, skills, identity, availableHeroes, forGuide } from '../src/components/skill-academy/catalog.ts';
import { directory, listId, warTeam } from '../src/components/skill-academy/directory.ts';
import { machineRules, machineSubjects } from '../src/components/skill-academy/training/machines.ts';
import { courses, tips, warLessons } from '../src/components/skill-academy/courses.ts';
import { stagePractice, bossPractice, stages } from '../src/components/skill-academy/stages.ts';
import { battles, rankThreats } from '../src/lib/battle-help.ts';
import { skillAcademy } from '../src/data/skillAcademy.ts';
import worked from '../src/data/campaigns/worked.json' with {type:'json'};
import { paths } from '../src/components/skill-academy/paths.ts';
import { dailyPoolV1 } from '../src/components/skill-academy/daily.ts';
import { skillNames } from '../src/components/skill-academy/records.ts';
import { guides, replayTargets } from '../src/components/battle-tips/guides.ts';
import { heroes, reference } from '../src/lib/heroes.mjs';
import { boardCells, id, replayLesson } from '../src/components/battle-tips/position.ts';
import { token } from '../src/components/battle-tips/pieces.ts';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const unique = a => new Set(a).size === a.length;
const keyPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const copy = s => typeof s === 'string' && !!s.trim();
const hex = p => Array.isArray(p) && p.length===2 && p.every(n=>Number.isSafeInteger(n) && Math.abs(n)<=40);
const place = new Set(['hero','academy','campaign','beginner','daily','fun']);
const sig = r => hash(r);
const campaignPaths = new Map(Object.keys(guides).map(key=>['/campaigns/'+key+'/',key]));
const knownHeroes = new Map(heroes.map(h=>[h.unit_id,h]));
const knownRules = new Set(reference.heroes.flatMap(h=>[...h.traits,...h.abilities].map(t=>t.id)));
function asset(file,key) {
  assert.ok(typeof file==='string' && file.startsWith('/') && !file.includes('..'),key+' asset path '+file);
  assert.ok(existsSync('public'+file) && statSync('public'+file).size>0,key+' missing asset '+file);
}
export function validateMap(m) {
  const l=m.lesson,k=l.key;
  const expect = (result,message)=>assert.ok(result,k+' · '+message);
  expect(keyPattern.test(k) && !/^(?:heroes|skills|paths|daily|arcade|fun|timing|maps|hero|path|skill)(?:-|$)/.test(k),'invalid or reserved map ID');
  expect([m.goal,l.question,l.setup,l.ability,l.reading,m.takeaway,m.verified].every(copy),'empty content');
  expect(['Starter','Intermediate','Advanced'].includes(m.difficulty) && Object.hasOwn(skillNames,m.skill),'skill or difficulty');
  expect(m.places.length && m.places.every(p=>place.has(p)) && unique(m.places),'invalid placement');
  expect(m.primary.length,'no primary');
  const people=[...m.primary,...m.supporting];
  expect(unique(people) && people.every(h=>knownHeroes.has(h)||machineSubjects.has(h)),'missing or repeated unit');
  const machine=machineSubjects.has(m.primary[0]);
  expect(m.supporting.every(id=>knownHeroes.has(id)) && (machine
    ? m.origin.kind==='machine' && m.primary.length===1 && m.rules.some(id=>machineRules.has(id))
    : m.origin.kind!=='machine' && m.primary.every(id=>knownHeroes.has(id))), 'invalid machine placement');
  expect(m.rules.length && m.rules.every(r=>knownRules.has(r)||machineRules.has(r)) && unique(m.rules),'missing or repeated rule');
  expect(m.places.includes('hero')===Boolean(Object.keys(m.feature).length),'hero placement has no rank');
  for(const [unit,n] of Object.entries(m.feature)) expect(m.primary.includes(unit) && [1,2,3].includes(n),'rank or primary mismatch');
  if(m.places.includes('fun')) expect(m.places.includes('academy') && copy(m.funTitle),'missing Arcade title or Academy placement');
  if(m.origin.kind==='hero') expect(m.primary.some(h=>m.origin.path==='/heroes/'+knownHeroes.get(h).slug+'/'),'broken origin guide');
  else if(m.origin.kind==='machine') expect(machineSubjects.get(m.primary[0])?.path===m.origin.path&&!m.places.includes('hero'),'broken machine guide');
  else if(m.origin.kind==='campaign') expect(campaignPaths.has(m.origin.path) && m.places.includes('campaign'),'broken campaign');
  else expect(m.origin.kind==='beginner' && m.origin.path==='/beginner-guide/' && m.places.includes('beginner'),'broken beginner route');
  if(m.replayKey || m.replayPath) {
    const campaign=campaignPaths.get(m.replayPath ?? m.origin.path);
    expect(campaign && m.replayKey===replayTargets[campaign],'invalid reviewed replay');
  }
  asset(m.portrait,k);
  asset(l.iconSrc ?? '/images/abilities/'+l.icon+'.webp',k);
  const checkToken=t=>{
    const part=token(t,l.portraits);
    if(part.src)asset(part.src,k);
    if(knownHeroes.has(t))expect(people.includes(t),'undeclared token '+t);
  };
  for(const hero of Object.keys(l.portraits ?? {}))expect(people.includes(hero),'untracked portrait');
  l.legend.forEach(checkToken);
  expect([2,3].includes(l.choices.length) && l.choices.filter(c=>c.correct===true).length===1,'expected one winning answer and two or three options');
  expect(l.choices.every(c=>hex(c.at) && typeof c.correct==='boolean'),'invalid option coordinates or verdict');
  expect(unique(l.choices.map(c=>id(c.at))),'overlapping answers');
  const scenes=[l.start,...l.choices.flatMap(c=>c.frames)];
  for(const scene of scenes){
    const points=scene.pieces??l.start.pieces;
    expect(points.length && points.every(([p])=>hex(p)) && unique(points.map(([p])=>id(p))),'empty, invalid or overlapping units');
    points.forEach(([,t])=>checkToken(t));
    for(const [p,s] of scene.tags??[]) expect(hex(p)&&copy(s),'bad annotation');
    for(const [kind,cells] of scene.layers??[]) expect(['hit','miss','reach','ring','aura','lane','outline'].includes(kind)&&cells.every(hex),'bad highlight');
    for(const [a,b,kind] of scene.arrows??[]) expect(hex(a)&&hex(b)&&['path','attack','swap','safe','power'].includes(kind),'bad arrow');
  }
  const cells=boardCells(l);
  const visible=new Set(cells.map(id));
  expect(cells.every(hex) && cells.length===visible.size,'invalid board crop');
  for(const c of l.choices){
    expect(visible.has(id(c.at)),'unreachable choice outside board');
    expect(!l.start.pieces.some(([p,t])=>id(c.at)===id(p)&&t==='rock'),'answer in blocked terrain');
    expect([c.label,c.result,c.reason,c.describe].every(copy) && c.frames.length>0 &&
      c.frames.every(f=>copy(f.title)&&(c.frames.length===1||copy(f.text))),'missing feedback or visible consequence');
    if(c.icon)checkToken(c.icon);
  }
  for(const scene of scenes) {
    const points=[...(scene.pieces??[]).map(v=>v[0]),...(scene.tags??[]).map(v=>v[0]),...(scene.layers??[]).flatMap(v=>v[1]),
      ...(scene.arrows??[]).flatMap(([a,b])=>[a,b])];
    expect(points.every(p=>visible.has(id(p))),'outcome outside the visible board');
  }
  if (l.deploymentReplay) {
    expect(machine && l.crop?.length && copy(l.hint) && copy(l.deploymentReplay.hint), 'missing deployment board or instructions');
    const { deploymentReplay, ...replay } = replayLesson(l);
    validateMap({ ...m, lesson: replay });
  }
}

export function validateCatalog(items=exercises,lists=paths) {
  const lookup=new Map(items.map(m=>[m.lesson.key,m]));
  assert.equal(items.length,lookup.size,'Duplicate lesson IDs');
  items.forEach(validateMap);
  for (const s of skills) asset(s.art,s.slug);
  for (const h of heroes) {
    const ranks=items.flatMap(m=>Object.hasOwn(m.feature,h.unit_id)?[m.feature[h.unit_id]]:[]).sort();
    assert.deepEqual(ranks,ranks.map((_,i)=>i+1),'Nonconsecutive or duplicate featured maps on '+h.slug);
  }
  assert.ok(unique(lists.map(p=>p.slug)),'Duplicate path');
  for(const p of lists) {
    assert.ok(keyPattern.test(p.slug)&&copy(p.title)&&copy(p.intro)&&p.keys.length && unique(p.keys),'Invalid path '+p.slug);
    for(const k of p.keys) assert.ok(lookup.get(k)?.places.includes('academy'),'Broken Academy path '+p.slug+'/'+k);
  }
  const pool=Object.entries(dailyPoolV1).flatMap(([skill,entries])=>entries.map(([key,...ids])=>({key,skill,ids})));
  assert.ok(unique(pool.map(p=>p.key)),'Duplicate daily slot');
  for(const {key,skill,ids} of pool) {
    const m=lookup.get(key);
    assert.ok(m?.places.includes('academy')&&m.places.includes('daily')&&m.skill===skill,'Broken frozen daily map '+key);
    assert.deepEqual(m.primary,ids,'Daily lead mismatch '+key);
  }
  return lookup;
}

// Track the supporting cast as well as each lead. Rules used by summons or conferred
// temporarily by an ability are also checked independently of a hero's starting traits.
export function snapshot(roster=reference.heroes,info=reference.snapshot,items=exercises) {
  const units={},rules=new Map();
  for(const [id,ability] of machineRules)rules.set(id,new Set([sig(ability)]));
  for(const h of roster) {
    const active = [...h.abilities,...h.traits];
    units[h.unit_id]=sig([h.name,h.faction_id,h.alliance,h.movement,h.weapons,h.progression,h.default_rank,active]);
    for(const r of active) {
      if(!rules.has(r.id))rules.set(r.id,new Set());
      rules.get(r.id).add(sig(r));
    }
  }
  return {
    version:info.app_version, balance:info.snapshot_files['balance.json'],
    units, rules:Object.fromEntries([...new Set(items.flatMap(m=>m.rules))].sort().map(k=>[k,sig([...(rules.get(k)??[])].sort())])),
    lessons:Object.fromEntries(items.map(m=>[m.lesson.key,sig([m.lesson,m.primary,m.supporting,m.rules,m.verified])])),
  };
}
export function changes(before,after,items=exercises) {
  const changed=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]);
  const units=changed(before.units,after.units),rules=changed(before.rules,after.rules);
  const lessons=changed(before.lessons,after.lessons);
  const patch=before.version!==after.version || before.balance!==after.balance;
  const affected=items.flatMap(m=>{
    const reasons=[...new Set([...m.primary,...m.supporting].filter(id=>units.includes(id)).concat(m.rules.filter(id=>rules.includes(id))))];
    if(lessons.includes(m.lesson.key))reasons.push('lesson');
    if(m.verified!==after.version)reasons.push('last verified '+m.verified);
    // A raw balance change may be confined to NPCs, e.g. a Guard or an Inceptor.
    if(patch && before.balance!==after.balance && !reasons.length)reasons.push('review balance and summoned units');
    return reasons.length?[{key:m.lesson.key,reasons}]:[];
  });
  return {patch,units,rules,lessons,affected,retired:Object.keys(before.lessons).filter(k=>!Object.hasOwn(after.lessons,k))};
}
export function coverage(roster=heroes,items=exercises,pending={},asOf=new Date().toISOString().slice(0,10)) {
  return roster.map(h=>{
    const featured=items.filter(m=>m.places.includes('hero')&&m.feature[h.unit_id])
      .sort((a,b)=>a.feature[h.unit_id]-b.feature[h.unit_id]).map(m=>m.lesson.key);
    const flag=pending[h.unit_id];
    const status=flag ? (asOf>=flag.reviewOn?'confirm-release':'upcoming') : featured.length?'covered':'needs-lesson';
    return {slug:h.slug,unit:h.unit_id,guide:'/heroes/'+h.slug+'/',status,featured,...(flag?{pending:flag}:{})};
  });
}
export function built(root,items=exercises) {
  const pages=new Map();
  const read=p=>{
    if(!pages.has(p))pages.set(p,readFileSync(join(root,p,'index.html'),'utf8'));
    return pages.get(p);
  };
  const academy=read('beginner-guide/skill-academy');
  const payload=academy.match(/<script [^>]*id="academy-games"[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(payload, 'missing Academy game index');
  const games=JSON.parse(payload[1]);
  const indexed=new Map(games.map(game=>[game.key,game]));
  assert.equal(indexed.size,games.length,'duplicate Academy index entry');
  const links=new Set([...academy.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]));
  // A removed game must disappear from both the index and the published board files.
  const catalogKeys = items.filter(m=>m.places.includes('academy')).map(m=>m.lesson.key);
  assert.deepEqual(new Set(indexed.keys()), new Set(catalogKeys), 'Academy index contains missing or stale games');
  const people=availableHeroes.map(h=>({...h,featured:forGuide(h.id).map(m=>m.lesson.key)}));
  const {groups,resolve,groupFor}=directory(games, people, items.filter(m=>m.places.includes('fun')).map(m=>m.lesson.key));
  for(const group of groups.values()){
    if(group.id!=='fun') assert.equal(groupFor(listId(group)),group,'unreachable game list '+group.id);
    for(const key of [...group.keys,...(group.guest??[])]) {
      assert.ok(indexed.has(key),'missing game in '+group.id);
      assert.equal(resolve(group.id+'/'+key)?.key,key,'broken game link in '+group.id);
    }
  }
  for(const target of ['campaigns','heroes','machines','modes','skills','arcade','foundations','daily','path-first-10/bellator-1'])
    assert.ok(links.has(target),'missing Academy destination '+target);
  assert.ok(!/class="academy-jumps"|id="map-dialog"|id="library"/.test(academy),'stale navigation on Academy');
  const boards = readdirSync(join(root,'practice')).filter(name=>name.endsWith('.json')).sort();
  assert.deepEqual(boards, items.map(m=>m.lesson.key+'.json').sort(), 'Missing or stale practice boards');
  // Validate actual destinations in the rendered guides as well as the catalog.
  // A key can occur once in the finder and again in a write-up and worked example.
  const heroRoutes=new Set([...academy.matchAll(/data-hero="([^"]+)"/g)].map(m=>m[1]));
  for(const course of courses){
    const [path,anchor]=course.source.split('#');
    const page=read(path);
    if(anchor)assert.ok(page.includes('id="'+anchor+'"'),course.source+' missing guide section');
    const pathId='path-'+course.slug;
    const entry=skillAcademy.href+'#'+pathId;
    const all = new Set([...course.keys, ...items.filter(m=>course.track&&m.track===course.track).map(m=>m.lesson.key)]);
    assert.equal(links.has('set-'+course.slug),all.size>course.keys.length,'full course link '+course.slug);
    if (all.size>course.keys.length) assert.ok(academy.includes('aria-label="All '+all.size+' games for '+course.title+'"'),'catalog size '+course.slug);
    assert.ok(links.has(pathId)&&page.includes('href="'+entry+'"'),'missing course link '+course.slug);
    if(course.slug==='last-stand')for(const [i,key] of course.keys.entries()){
      assert.ok(page.includes('id="survival-wave-'+(i+1)+'"')&&page.includes('href="'+entry+'/'+key+'"'),'missing wave exercise '+key);
    }
    if(course.slug.startsWith('war-')){
      for(const [anchor,key] of Object.entries(warLessons[course.slug.slice(4)])){
        assert.ok(course.keys.includes(key)&&page.includes('href="'+entry+'/'+key+'"'),'missing team exercise '+key);
        assert.ok(page.includes('id="'+anchor+'"'),'missing return team '+anchor);
        assert.equal(warTeam(groups.get(pathId),key),path+'#'+anchor);
      }
    }
    if(course.section!=='Campaigns')continue;
    const slug=course.slug, campaign=battles[slug];
    const expected=[];
    const selector=[...academy.matchAll(/<option [^>]*value="([^"]+)"[^>]*data-normal="([^"]+)"[^>]*data-elite="([^"]+)"[^>]*data-bosses="([^"]+)"/g)].find(m=>m[1]===slug);
    assert.ok(selector,'missing battle finder '+slug);
    const choices={normal:selector[2].split(','),elite:selector[3].split(',')};
    assert.equal(choices.normal.length,campaign.normal.length);
    assert.equal(choices.elite.length,campaign.elite.length);
    const bosses=campaign.normal.flatMap(({boss})=>boss?[boss+':'+bossPractice(slug,boss).key]:[]);
    assert.deepEqual(selector[4].split(','),bosses,'boss play order '+slug);
    const follow=course.keys.filter(key=>!guides[slug].some(m=>m.key===key));
    const next=page.match(/<a [^>]*data-continue-guide="([^"]+)"[^>]*>/)?.[0];
    assert.ok(follow.length && next?.includes('data-continue-guide="'+follow.join(' ')+'"') &&
      next.includes('href="'+entry+'/'+follow[0]+'"'),'continue from battle tips '+slug);
    for(const key of tips[slug])assert.ok(page.includes('href="'+entry+'/'+key+'"'),'missing strategy tip '+key);
    for(const mode of ['normal','elite'])for(const [i,b] of campaign[mode].entries()){
      const link=stagePractice(slug,mode,i+1,rankThreats(slug,b)[0],b.boss);
      if(b.required?.length===0){
        assert.equal(choices[mode][i],'');
        continue;
      }
      assert.equal(choices[mode][i],(stages[slug][mode][i+1]?'*':'')+link.key,slug+' '+mode+' '+(i+1));
      assert.ok(link,slug+' '+mode+' '+(i+1));
      expected.push(link.href);
      if(stages[slug][mode][i+1])expected.push(link.href);
      if(mode==='normal'&&b.boss){
        assert.ok(page.includes('id="boss-'+b.boss+'"'),'missing boss card '+b.boss);
        expected.push(bossPractice(slug,b.boss).href);
      }
    }
    const example=worked[slug];
    expected.push(stagePractice(slug,example.mode,example.stage).href);
    const actual=[...page.matchAll(/<a [^>]*class="stage-practice"[^>]*href="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(actual.sort(),expected.sort(),'practice destinations on '+slug);
    const named=[...page.matchAll(/href="\/beginner-guide\/skill-academy\/#hero-([^"]+)"/g)].map(m=>m[1]);
    assert.ok(named.length>=3&&named.every(hero=>heroRoutes.has(hero)),'missing hero practice on '+slug);
    for(const hero of named)
      assert.equal(page.split('id="practice-'+hero+'"').length,2,'missing or duplicate hero return '+slug+' '+hero);
  }
  for(const m of items) {
    const k=m.lesson.key;
    const url='practice/'+k+'.json';
    assert.deepEqual(JSON.parse(readFileSync(join(root,url),'utf8')),JSON.parse(JSON.stringify(boardData(m))),url);
    if(m.places.includes('academy')){
      const row=indexed.get(k);
      assert.ok(row && resolve(k)?.key===k && groups.get('skill-'+m.skill)?.keys.includes(k),'no playable index route '+k);
      assert.deepEqual(row.primary,m.primary.map(id=>identity(id).slug),'primary subjects '+k);
      assert.deepEqual(row.support??[],m.supporting.map(id=>identity(id).slug),'supporting subjects '+k);
      assert.equal(row.goal,m.goal,'game title '+k);
      assert.equal(row.terms,m.terms,'game search terms '+k);
      assert.equal(row.why,m.lesson.choices.find(c=>c.correct)?.reason,'fallback answer '+k);
      assert.ok(academy.includes('<details id="'+k+'"'),'no text alternative '+k);
    }
    const source=read(m.origin.path);
    if(m.replayKey){
      const target=m.replayPath?read(m.replayPath):source;
      assert.ok(target.includes(m.replayKey) && target.includes(m.replayKey==='elite:39' && (m.replayPath??m.origin.path).includes('saim-hann-mirror')?'id="stage-help"':'id="campaign-replays"'),'missing stage '+k);
    }
  }
  for(const g of coverage(heroes,items)) {
    const page=read(g.guide);
    const at=page.indexOf('id="battle-tips"');
    assert.ok(page.includes('href="#reference"')&&page.includes('id="reference"'),'stats shortcut '+g.slug);
    const found=[...page.matchAll(/data-pick-map="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(found,g.featured,'featured maps '+g.slug);
    if(found.length) {
      const series=groups.get('hero-'+g.slug).keys;
      assert.ok(page.includes('data-series="'+series.join(' ')+'"'),'continue from hero guide '+g.slug);
      assert.deepEqual(series.slice(0,found.length),found,'play order from hero guide '+g.slug);
      assert.ok(page.indexOf('id="analysis"')<at&&at<page.indexOf('id="reference"'),'wrong placement '+g.slug);
      assert.ok((page.match(/data-board-shell(?:\s|>)/g)??[]).length===1,'board count '+g.slug);
    } else {
      assert.ok(at===-1&&!page.includes('data-board-shell'),'empty component '+g.slug);
    }
  }
}
