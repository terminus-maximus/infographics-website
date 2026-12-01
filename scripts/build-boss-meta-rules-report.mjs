/** Portable report for the exception-free model study. No production writes. */
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { heroResolver } from './hero-team-links.mjs';
import { createReplayHeroOrder } from '../src/lib/replayHeroOrder.ts';

const root = resolve(import.meta.dirname, '..');
const folder = join(root, 'docs/research/boss-meta-2026-11-30');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const study = read(join(folder, 'rules-study/results.json'));
const frozen = read(join(folder, 'rules-study/frozen-inputs.json')).inputs;
const frozenPath = path => frozen[path]?.path || path;
const approval = read(join(folder, 'approved-rule.json'));
for (const [path, hash] of Object.entries(study.provenance.protected_inputs)) {
  if (sha(frozenPath(path)) !== hash) throw new Error(`Frozen input has changed: ${path}`);
}
if (sha(join(folder, 'rules-study/design.json')) !== study.provenance.design_sha256 ||
    ![join(root, 'scripts/study-boss-meta-rules.py'),frozenPath(join(root,'scripts/study-boss-meta-rules.py'))].some(path=>sha(path)===study.provenance.script_sha256)) {
  throw new Error('The study design or calculator has changed; rerun the study.');
}
if (sha(join(root,'src/data/boss-meta-policy.json')) !== approval.policy_sha256 || sha(join(root,'src/data/BossMeta_Scoring.json')) !== approval.scoring_sha256) throw new Error('Rebind the approved report after recalculation.');
const previous = read(join(folder, 'october-team-summary.json'));
const reference = read(join(root, 'src/data/heroes/reference.json')).heroes;
const resolveHero = heroResolver(reference);
const heroById = new Map(reference.map(h => [h.unit_id, h]));
const order = createReplayHeroOrder(read(join(root, 'src/data/replay-library/PgC5E7jYNBPh8SoE9CGtXMH.json')));
const assets = {};
const embed = (key, path) => {
  if (!assets[key]) assets[key] = `data:image/webp;base64,${readFileSync(path).toString('base64')}`;
  return key;
};
const hero = token => {
  const h = heroById.get(resolveHero(token));
  if (!h) throw new Error(`Missing hero: ${token}`);
  return { token, name:h.name, image:embed(`hero:${token}`,join(root,`public/images/replay-library/heroes/${token}.webp`)) };
};
const names = { PBC:'Plagueburst Crawler', Zkar:'Z’Kar', Exo:'Exorcist', FF:'Forgefiend' };
const mow = token => ({token, name:names[token]||token,
  image:embed(`mow:${token}`,join(root,`public/images/replay-library/mow/${token}.webp`))});
function team(t) {
  if (!t) return null;
  return {...t, heroes:order(t.heroes,t.archetype||'').heroes.map(hero), mow:mow(t.mow)};
}
function picks(input) {
  return Object.fromEntries(Object.entries(input).map(([b,slots])=>[b,Object.fromEntries(Object.entries(slots).map(([s,t])=>[s,team(t)]))]));
}
function result(v) {
  return {...v,picks:picks(v.picks),ranked_contenders:Object.fromEntries(Object.entries(v.ranked_contenders).map(([b,ts])=>[b,ts.map(team)]))};
}
const bosses = ['Avatar','Cawl','Dorn','Ghaz','Hive Tyrant','Lion','Magnus','Mortarion','Riptide','Screamer','Szarekh','Tervigon'];
const current = join(folder,'boss-meta-comparison.html');
const archive = join(folder,'editorial-retention-comparison.html');
const oldHtml = readFileSync(existsSync(archive)?archive:current,'utf8');
const embedded = oldHtml.match(/const REPORT = (.*);\nconst state/);
if (!embedded) throw new Error('Missing archived graphic payload');
const graphic = JSON.parse(embedded[1]).graphic;
const october = Object.fromEntries(bosses.map(b=>[b,{}]));
for (const r of previous) {
  const heroes = Array.from({length:5},(_,i)=>r[`hero_${i+1}`]);
  const identity = `${[...heroes].sort().join('|')}||MOW:${r.mow.toLowerCase()}`;
  october[r.boss_clean][r.meta_choice]=team({identity,heroes,mow:r.mow});
}
const data = {
  date:study.date, counts:study.counts, design:study.design, temporal:study.temporal, approval,
  live:picks(study.live_picks), october,
  models:Object.fromEntries(Object.entries(study.models).map(([k,v])=>[k,result(v)])),
  alternate:Object.fromEntries(Object.entries(study.alternate_comparison).map(([k,v])=>[k,result(v)])),
  sensitivity:Object.fromEntries(Object.entries(study.sensitivity).map(([k,v])=>[k,result(v)])),
  loo:study.single_replay_removal,
  bosses:bosses.map(b=>({name:b,image:embed(`boss:${b}`,join(root,`public/images/replay-library/bosses/${b.replaceAll(' ','_')}.webp`))})),
  studyHash:sha(join(folder,'rules-study/results.json')), assets, graphic,
};
const template = readFileSync(join(root,'scripts/templates/boss-meta-rules-report.html'),'utf8');
if (template.split('/*STUDY_DATA*/').length!==2) throw new Error('Missing data slot');
const html = template.replace('/*STUDY_DATA*/',JSON.stringify(data).replaceAll('<','\\u003c'));
if (!existsSync(archive)) {
  copyFileSync(current,archive);
  const text=readFileSync(archive,'utf8').replace('<header>','<header><p class="context"><strong>Archived editorial draft.</strong> <a href="boss-meta-comparison.html">Open the current rules study</a></p>');
  writeFileSync(archive,text);
}
writeFileSync(current,html);
console.log(JSON.stringify({destination:current,bytes:Buffer.byteLength(html),models:Object.keys(data.models).length,bosses:bosses.length,assets:Object.keys(assets).length,productionUnchanged:true},null,2));
