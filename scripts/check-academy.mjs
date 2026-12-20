// Safe for the normal hero check and prebuild. Never edit the reviewed snapshot implicitly.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { built, changes, coverage, snapshot, validateCatalog } from './academy-review.mjs';
import pending from '../src/data/academy-pending.json' with { type:'json' };
import { paths } from '../src/components/skill-academy/paths.ts';
import { skills } from '../src/components/skill-academy/catalog.ts';

const args=process.argv.slice(2);
const index=validateCatalog();
const current=snapshot();
if (args.includes('--candidate')) {
  console.log(JSON.stringify(current,null,2));
} else {
  const reviewed=JSON.parse(readFileSync(new URL('../src/data/academy-reviewed.json',import.meta.url),'utf8'));
  const roster=coverage(undefined,undefined,pending);
  const drift=changes(reviewed,current);
  const action=roster.filter(h=>h.status==='confirm-release'||h.status==='needs-lesson');
  for(const h of roster.filter(h=>h.pending)) {
    if(h.featured.length) throw new Error('Resolve pending release before featuring '+h.slug);
  }
  for(const id of Object.keys(pending))if(!roster.some(h=>h.unit===id))throw new Error('Stale roster entry '+id);
  const report={version:current.version,skills:skills.length,paths:paths.length,exercises:index.size,
    covered:roster.filter(h=>h.status==='covered').length,total:roster.length,action,drift,roster};
  if(args.includes('--built')) {
    const i=args.indexOf('--built');
    const root=args[i+1] && !args[i+1].startsWith('--') ? args[i+1] : process.env.TM_BUILD_DIR;
    if(!root)throw new Error('Pass --built /absolute/path/to/output or set TM_BUILD_DIR.');
    built(resolve(root));
  }
  if(args.includes('--json')) console.log(JSON.stringify(report,null,2));
  else {
    console.log('Academy '+current.version+' · '+index.size+' maps · '+skills.length+' skills · '+paths.length+' paths · '+report.covered+'/'+report.total+' guides featured');
    for(const h of roster.filter(h=>h.status!=='covered'))console.log(h.status+' '+h.guide+(h.pending?' · review '+h.pending.reviewOn+' UTC · '+h.pending.evidence:''));
    for(const m of drift.affected)console.warn('REVIEW '+m.key+' · '+m.reasons.join(', '));
    for(const key of drift.retired)console.warn('REVIEW existing links and any active daily lineup before retiring '+key);
    if(drift.patch)console.warn('REVIEW changed game data. Original review '+reviewed.version+', current '+current.version+'.');
    if(args.includes('--built')) console.log('Verified guide placements, canonical map data, Academy, origins and replay links.');
  }
  // A new roster entry is a worklist item. It cannot hold unrelated routine releases.
  if(args.includes('--strict') && (action.length||drift.patch||drift.affected.length||drift.retired.length))process.exitCode=1;
}
