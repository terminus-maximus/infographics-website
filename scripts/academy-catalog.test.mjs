import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { validateCatalog,validateMap,changes,coverage,snapshot } from './academy-review.mjs';
import { exercises, byKey, forGuide, aboutHero, featuringHero, eligible, skills, boardData } from '../src/components/skill-academy/catalog.ts';
import { paths } from '../src/components/skill-academy/paths.ts';
import { scenario } from '../src/components/skill-academy/scenario.ts';
import { heroes, reference } from '../src/lib/heroes.mjs';
import pending from '../src/data/academy-pending.json' with {type:'json'};
import first from '../src/components/skill-academy/lessons/group-01.json' with {type:'json'};

const keys=items=>items.map(m=>m.lesson.key);
const map=key=>structuredClone(byKey.get(key));
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');

test('all Academy and Hero Guide placements resolve to one canonical reviewed exercise',()=>{
  assert.equal(validateCatalog().size,exercises.length);
  assert.deepEqual(new Set(skills.flatMap(s=>keys(s.maps))),new Set(keys(exercises.filter(m=>eligible(m,'academy')))));
  assert.deepEqual(keys(forGuide('thousTerminator')),['missiles','toth-shot','hold-the-ghost']);
  assert.deepEqual(keys(forGuide('thousInfernalMaster')),['first-screamer','swap','toth-shot']);
  assert.deepEqual(keys(forGuide('ultraInceptorSgt')),['bellator-1','bellator-3','shock']);
  assert.ok(aboutHero('ultraInceptorSgt').some(m=>m.lesson.key==='bellator-2'));
  assert.ok(featuringHero('ultraEliminatorSgt').some(m=>m.lesson.key==='bellator-2'));
  assert.ok(!aboutHero('ultraEliminatorSgt').some(m=>m.lesson.key==='bellator-2'));
  assert.ok(aboutHero('thousTerminator').some(m=>m.lesson.key==='deny-time-flux'&&m.skill==='counterplay'));
  for (const h of heroes) {
    const featured=forGuide(h.unit_id);
    assert.ok(featured.length<=3);
    for(const m of featured)assert.equal(byKey.get(m.lesson.key),m);
  }
});
test('retiring the special challenge leaves both tactical paths and their regular games playable',()=>{
  assert.ok(!byKey.has('toth-finale'));
  assert.doesNotMatch(read('src/pages/beginner-guide/skill-academy.astro'), /fresh-game|toth-finale/i);
  for (const [slug,length,last] of [['thousand-sons',5,'cannon-after-cast'],['saim-hann-mirror',8,'two-guns-and-a-line']]) {
    const path=paths.find(p=>p.slug===slug);
    assert.equal(path.keys.length,length);
    assert.equal(path.keys.at(-1),last);
    assert.ok(path.keys.every(key=>byKey.has(key)));
  }
});

test('a hero-only lesson validates without leaking into the Academy or daily pool',()=>{
  const one=map('certus-hold-the-shot');
  one.places=['hero'];
  validateMap(one);
  assert.ok(!eligible(one,'academy') && eligible(one,'hero') && !eligible(one,'daily'));
  assert.equal(coverage(heroes,[one]).filter(h=>h.status==='covered').length,1);
  assert.equal(boardData(one).lesson,one.lesson);
});
test('duplicate IDs, bad subjects, missing abilities, fake replay stages, bad asset paths and path holes fail visibly',()=>{
  assert.throws(()=>validateCatalog([...exercises,exercises[0]]),/Duplicate lesson/);
  for(const [change,pattern] of [
    [m=>m.supporting.push('missing-unit'),/unit/],
    [m=>m.rules.push('not-a-rule'),/rule/],
    [m=>m.origin.path='/heroes/absent/',/origin guide/],
    [m=>m.feature.thousTerminator=4,/rank/],
    [m=>m.lesson.iconSrc='/missing.webp',/asset/],
    [m=>m.places.push('unknown'),/placement/],
    [m=>m.lesson.key='hero-reszan',/reserved/],
    [m=>m.lesson.choices[1].correct=false,/winning answer/],
    [m=>m.lesson.choices[0].correct=true,/winning answer/],
    [m=>m.lesson.choices[0].reason='',/feedback/],
    [m=>m.lesson.choices[1].at=m.lesson.choices[0].at,/overlapping answers/],
    [m=>m.lesson.crop=[[0,0]],/outside board/],
    [m=>m.lesson.start.pieces.push([m.lesson.choices[0].at,'rock']),/blocked terrain/],
  ]){
    const sample=map('certus-hold-the-shot');change(sample);
    assert.throws(()=>validateMap(sample),pattern);
  }
  const replay=map('wrath');replay.replayKey='normal:199';
  assert.throws(()=>validateMap(replay),/reviewed replay/);
  assert.throws(()=>validateCatalog(exercises,[{...paths[0],keys:['missiles','not-on-file']}]),/Broken Academy path/);
  assert.throws(()=>scenario({...first[0],ability:'Fake'}),/metadata/);
  assert.throws(()=>scenario({...first[0],outcomes:[]}),/outcome/);
});
test('all authored lessons carry source identities, usable answer explanations, and a single legal pick',()=>{
  for(const m of exercises){
    const payload=boardData(m);
    const bytes=JSON.stringify(payload);
    assert.ok(!bytes.includes('levels_by_rarity')&&!bytes.includes('assessments'),m.lesson.key);
    assert.ok(Buffer.byteLength(bytes)<30000,m.lesson.key);
    assert.equal(m.lesson.choices.filter(c=>c.correct).length,1);
    assert.ok(m.lesson.choices.every(c=>c.reason.trim().length>10));
    if(m.lesson.portraits)for(const h of Object.keys(m.lesson.portraits))
      assert.ok([...m.primary,...m.supporting].includes(h));
  }
  assert.deepEqual(keys(exercises.filter(m=>eligible(m,'fun'))),
    ['single-file','flight-cancelled','some-of-you','second-summoning']);
  assert.deepEqual(paths.slice(0,3).map(p=>p.slug),['first-10','summons','thousand-sons']);
  assert.equal(paths[0].keys.length,10);
  assert.ok(['overwatch','guild-raid','guild-war'].every(slug=>paths.some(p=>p.slug===slug)));
});
test('release checks keep configured dates distinct from verified release and flag unknown additions',()=>{
  const fixed=coverage(heroes,exercises,pending,'2026-12-20');
  assert.deepEqual(fixed.filter(h=>h.status==='upcoming').map(h=>h.slug).sort(),['grimaldus','reszan']);
  assert.ok(fixed.filter(h=>h.pending).every(h=>!h.featured.length));
  const future=coverage([...heroes,{slug:'new-hero',unit_id:'futureHero'}],exercises,pending,'2026-12-27');
  assert.deepEqual(future.filter(h=>h.status==='confirm-release').map(h=>h.slug).sort(),['grimaldus','reszan']);
  assert.equal(future.at(-1).status,'needs-lesson');
  assert.equal(coverage(heroes,exercises,pending,'2026-12-24').find(h=>h.slug==='reszan').status,'confirm-release');
});
test('a changed supporting hero, a granted trait and a raw summon patch reach every dependent lesson',()=>{
  const before=snapshot();
  const roster=structuredClone(reference.heroes);
  const certus=roster.find(h=>h.unit_id==='ultraEliminatorSgt');
  certus.abilities[0].template+=' altered';
  const after=snapshot(roster);
  const changed=changes(before,after);
  const flagged=new Set(changed.affected.map(m=>m.key));
  const expected=exercises.filter(m=>[...m.primary,...m.supporting].includes(certus.unit_id));
  assert.ok(expected.length>=2 && expected.every(m=>flagged.has(m.lesson.key)));
  assert.ok(flagged.has('bellator-2') && flagged.has('certus-hold-the-shot'));
  assert.ok(!flagged.has('missiles'));
  const next=structuredClone(before);next.rules.Overwatch='changed';
  assert.ok(changes(before,next).affected.some(m=>m.key==='revas-break-overwatch'));
  const raw=structuredClone(before);raw.balance='NPC-only change';
  assert.equal(changes(before,raw).affected.length,exercises.length);
  const retired=structuredClone(before);delete retired.lessons.missiles;
  assert.deepEqual(changes(before,retired).retired,['missiles']);
  const nextVersion=structuredClone(before);nextVersion.version='1.46';
  assert.equal(changes(before,nextVersion).affected.length,exercises.length);
});
test('guide placement, deferred rendering, origins and route entry points remain wired',()=>{
  const html=read('src/pages/heroes/[slug].astro');
  assert.ok(html.indexOf('<ScorePanel') < html.indexOf('<HeroPractice') && html.indexOf('<HeroPractice') < html.indexOf('<ReferenceStats'));
  assert.match(read('src/components/skill-academy/practiceView.ts'),/await import\('\.\/player'\)/);
  assert.match(read('src/components/skill-academy/player.ts'),/battle-tips\.css\?inline/);
  assert.ok(existsSync('src/pages/practice/[key].json.ts'));
  assert.ok(existsSync('src/pages/beginner-guide/skill-academy.astro'));
  const header=read('src/components/Header.astro');
  assert.ok((header.match(/skillAcademy\.href/g)||[]).length>=2);
});
