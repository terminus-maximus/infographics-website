import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { exercises, boardData, skills } from '../src/components/skill-academy/catalog.ts';
import { paths } from '../src/components/skill-academy/paths.ts';
import { dailyPoolV1 } from '../src/components/skill-academy/daily.ts';
import { skillNames } from '../src/components/skill-academy/records.ts';
import { guides, replayTargets } from '../src/components/battle-tips/guides.ts';
import { heroes, reference } from '../src/lib/heroes.mjs';
import { boardCells, id } from '../src/components/battle-tips/position.ts';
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
  expect(unique(people) && people.every(h=>knownHeroes.has(h)),'missing or repeated unit');
  expect(m.rules.length && m.rules.every(r=>knownRules.has(r)) && unique(m.rules),'missing or repeated rule');
  expect(m.places.includes('hero')===Boolean(Object.keys(m.feature).length),'hero placement has no rank');
  for(const [unit,n] of Object.entries(m.feature)) expect(m.primary.includes(unit) && [1,2,3].includes(n),'rank or primary mismatch');
  if(m.places.includes('fun')) expect(m.places.includes('academy') && copy(m.funTitle),'missing Arcade title or Academy placement');
  if(m.origin.kind==='hero') expect(m.primary.some(h=>m.origin.path==='/heroes/'+knownHeroes.get(h).slug+'/'),'broken origin guide');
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
  const read=p=>readFileSync(join(root,p,'index.html'),'utf8');
  const academy=read('beginner-guide/skill-academy');
  for(const m of items) {
    const k=m.lesson.key;
    const url='practice/'+k+'.json';
    assert.deepEqual(JSON.parse(readFileSync(join(root,url),'utf8')),JSON.parse(JSON.stringify(boardData(m))),url);
    if(m.places.includes('academy'))assert.ok(academy.includes('data-key="'+k+'"') && academy.includes('href="#'+k+'"'),'no index link '+k);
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
      assert.ok(page.indexOf('id="analysis"')<at&&at<page.indexOf('id="reference"'),'wrong placement '+g.slug);
      assert.ok((page.match(/data-board-shell(?:\s|>)/g)??[]).length===1,'board count '+g.slug);
    } else {
      assert.ok(at===-1&&!page.includes('data-board-shell')&&!page.includes('bt-flux'),'empty component '+g.slug);
    }
  }
}
