/** Build a portable local comparison report from the frozen monthly review. */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { heroResolver } from './hero-team-links.mjs';
import { createReplayHeroOrder } from '../src/lib/replayHeroOrder.ts';

const root = resolve(import.meta.dirname, '..');
const folder = resolve(root, process.argv[2] || 'docs/research/boss-meta-2026-11-30');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const audit = read(join(folder, 'analysis.json'));
const previous = read(join(folder, 'october-team-summary.json'));
const reference = read(join(root, 'src/data/heroes/reference.json')).heroes;
const resolveHero = heroResolver(reference);
const heroById = new Map(reference.map(h => [h.unit_id, h]));
const order = createReplayHeroOrder(read(join(root, 'src/data/replay-library/PgC5E7jYNBPh8SoE9CGtXMH.json')));
const sha = data => createHash('sha256').update(data).digest('hex');
const editorial = read(join(folder, 'editorial-review.json'));
if (editorial.analysis_sha256 !== sha(readFileSync(join(folder, 'analysis.json')))) {
  throw new Error('The editorial review belongs to a different analysis.');
}
const retentions = new Map(editorial.retentions.map(r => [`${r.boss}|${r.slot}`, r]));
const graphicPath = join(root, 'public/images/boss-meta.png');
if (sha(readFileSync(graphicPath)) !== audit.provenance.input_sha256[graphicPath]) {
  throw new Error('The graphic has changed since the review; bind a new review before rebuilding.');
}
const originalPolicy = audit.provenance.input_sha256[join(root, 'src/data/boss-meta-policy.json')];
const frozen = read(join(folder, 'rules-study/frozen-inputs.json')).inputs;
const policySnapshot = frozen[join(root, 'src/data/boss-meta-policy.json')]?.path || join(root, 'src/data/boss-meta-policy.json');
if (sha(readFileSync(policySnapshot)) !== originalPolicy) {
  throw new Error('The scoring policy has changed since the review.');
}

const note = (badge, summary, detail) => ({ badge, summary, detail });
const notes = {
  'Avatar|META': note('5% selection rule', 'Aesoth stays in the graphic. The newer evidence wins the close-score preference.', 'The Vitruvius variant scores 116.43, ahead of Aesoth at 112.67. Aesoth is within 5% and has the newer replay. Two single-replay removals select Vitruvius instead; the approved rule still selects Aesoth.'),
  'Dorn|ALTERNATE': note('Proposed retention', 'Keep Anuphet + Trajann with Reanimator provisionally; withdraw the Actus + Sho’syl substitution.', 'The formula rewards the older team’s 28 runs across four tiers. Only one is within 90 days. The October team has three qualifying runs, all at L4, so its 45.51 score is heavily limited by support and coverage. Keeping it is a proposed editorial retention, not proof that it outdamages the older team. Priority: recent Mythic evidence for this exact lineup and other current AdMech contenders.'),
  'Hive Tyrant|META': note('L5 evidence only', 'The Laviscus lineup stays. Its evidence is limited to Legendary 5.', 'Seven qualifying recordings support this exact team. It stays selected in every single-replay removal trial. All qualifying evidence for this boss is L5; this does not establish the same result at Mythic tiers.'),
  'Hive Tyrant|ALTERNATE': note('Only 2 replays', 'AdMech replaces Battlesuits, with Reanimator replacing PBC.', 'One YouTube and one Raidman recording support this exact AdMech team. Removing either makes it ineligible and restores the October Battlesuits alternate. That alternative also has only two qualifying recordings. Retain the current selection with a limited-evidence note.'),
  'Lion|META': note('Requested by Dan', 'Retain Aesoth + Dante, as requested. Withdraw the Vitruvius substitution.', 'Dante has 80 qualifying runs within 90 days, versus three for Vitruvius, and 26 total M3 runs versus one. Removing that sole Vitruvius M3 recording selects Dante; both source-only diagnostics also select Dante. This supports retaining the established team for the guide, while leaving the formula scores visible and unchanged.'),
  'Magnus|META': note('Proposed retention', 'Keep Dante + Helbrecht provisionally; withdraw the return to Ragnar.', 'Ragnar’s numerical lead draws on a much older evidence mix: three of 43 runs are within 90 days. Dante has seven recent runs out of 46 and 25 total M2/M3 runs versus seven for Ragnar. Retaining Dante is a proposed editorial decision pending a current-team review, including Atlacoya variants; it does not establish Dante as the strongest possible November lineup.'),
  'Magnus|ALTERNATE': note('Editorial choice', 'Atlacoya stays as the explicitly approved alternate.', 'This team scores 94.18 from 13 replays. Without the editorial override, the same-archetype rule selects Dante/Helbrecht at 116.97. Retain Atlacoya as the approved editorial choice; it is not the formula’s runner-up.'),
  'Mortarion|ALTERNATE': note('MoW choice sensitive', 'The Neuro lineup stays, but Z’Kar versus Exorcist is not settled.', 'The ten Z’Kar recordings are all from YouTube, latest July 26. Removing any one of those ten selects the same five heroes with Exorcist. A recent-180-day-only pool selects AdMech instead. Keep the approved selection and prioritize newer Neuro evidence.'),
  'Riptide|META': note('Near tie', 'The October ALTERNATE becomes META. The lineup itself is unchanged.', 'AdMech scores 111.0695 from 8 replays; Neuro scores 111.0157 from 44. Removing one Riptide replay swaps their order in 53 of 174 trials. Keep the formula order and describe these as closely matched options, not a decisive AdMech damage advantage.'),
  'Riptide|ALTERNATE': note('Near tie', 'The October META becomes ALTERNATE. The lineup itself is unchanged.', 'Neuro has the larger evidence sample: 44 qualifying replays versus 8 for AdMech. A 60-day recency half-life and 90-day or 180-day evidence windows put Neuro first. Both exact teams remain the selected pair in those checks.'),
  'Szarekh|ALTERNATE': note('Proposed retention', 'Keep Âmmuk provisionally; withdraw the Gulgortz substitution.', 'Gulgortz has no qualifying runs within 90 days; its latest is August 5. Âmmuk has two recent runs and is selected by the 180-day-only diagnostic. Its full sample is still only five runs. The 90-day diagnostic selects Battlesuits, so retain Âmmuk as a provisional editorial choice while comparing current AdMech and Battlesuits evidence.'),
  'Tervigon|META': note('Only 2 replays', 'The AdMech lineup stays, with limited L4 evidence.', 'Both qualifying recordings are YouTube videos. Removing either promotes Laviscus and leaves no eligible different-archetype alternate. Neither selected Tervigon team has Raidman support. Keep this provisional selection and prioritize more exact-lineup recordings.'),
  'Tervigon|ALTERNATE': note('Limited L4 evidence', 'The Laviscus lineup stays. It is the fallback when AdMech loses eligibility.', 'Four qualifying YouTube recordings support the team, all at L4. The current AdMech META has two. All qualifying Tervigon evidence is L4; avoid presenting this ordering as demonstrated across Mythic tiers.'),
};

const bossOrder = ['Avatar', 'Cawl', 'Dorn', 'Ghaz', 'Hive Tyrant', 'Lion', 'Magnus', 'Mortarion', 'Riptide', 'Screamer', 'Szarekh', 'Tervigon'];
const assets = {};
const encodeAsset = (key, path) => {
  if (!assets[key]) assets[key] = `data:image/webp;base64,${readFileSync(path).toString('base64')}`;
  return key;
};
const hero = token => {
  const h = heroById.get(resolveHero(token));
  if (!h) throw new Error(`Missing hero ${token}`);
  return { token, name: h.name, image: encodeAsset(`hero:${token}`, join(root, `public/images/replay-library/heroes/${token}.webp`)) };
};
const machineNames = { Biovore: 'Biovore', PBC: 'Plagueburst Crawler', Reanimator: 'Reanimator', Zkar: 'Z’Kar' };
const machine = token => ({ token, name: machineNames[token] || token,
  image: encodeAsset(`mow:${token}`, join(root, `public/images/replay-library/mow/${token}.webp`)) });
const rows = audit.teams.map(formula => {
  const retention = retentions.get(`${formula.boss}|${formula.slot}`);
  const team = retention ? { ...formula, ...retention.draft } : formula;
  const old = previous.find(r => r.boss_clean === team.boss && r.meta_choice === team.slot);
  if (!old) throw new Error('Missing October slot');
  const oldHeroes = Array.from({ length: 5 }, (_, i) => old[`hero_${i + 1}`]);
  const moved = audit.teams.find(r => r.boss === team.boss && r.slot !== team.slot && r.previous.identity === team.identity);
  const extra = notes[`${team.boss}|${team.slot}`] || note('', 'The October lineup is retained.', 'The current combined analysis retains this exact team. See the evidence counts and stage coverage below.');
  const loo = audit.leave_one_replay_out[team.boss];
  return {
    boss: team.boss, slot: team.slot, changed: team.previous.identity !== team.identity,
    revised: !!retention, decisionStatus: retention?.status || null,
    formula: retention ? {
      ...retention.formula,
      heroes: order(formula.heroes, formula.archetype).heroes.map(hero), mow: machine(formula.mow),
    } : null,
    old: { heroes: oldHeroes.map(hero), mow: machine(old.mow) },
    current: { heroes: order(team.heroes, team.archetype).heroes.map(hero), mow: machine(team.mow) },
    removed: oldHeroes.filter(h => !team.heroes.includes(h)).map(h => hero(h).name),
    added: team.heroes.filter(h => !oldHeroes.includes(h)).map(h => hero(h).name),
    machineChanged: old.mow !== team.mow, movedFrom: moved?.slot || null,
    score: team.score, count: team.n, youtube: team.youtube_n, raidman: team.raidman_n,
    latest: team.latest, recent: team.replays_last_90_days,
    stages: team.stages.map(s => ({ tier: s.tier, count: s.n })),
    unchangedTrials: loo.unchanged_counts[team.slot], trials: loo.trials,
    archetype: team.archetype, ...extra,
  };
});
const bosses = bossOrder.map((boss, i) => ({
  name: boss, slug: boss.toLowerCase().replaceAll(' ', '-'),
  image: encodeAsset(`boss:${boss}`, join(root, `public/images/replay-library/bosses/${boss.replaceAll(' ', '_')}.webp`)),
  changed: rows.filter(r => r.boss === boss && r.changed).length,
  crop: [820 + (i % 3) * 685, [45, 431, 817, 1203][Math.floor(i / 3)], 680, 380],
}));
let graphic;
const temp = mkdtempSync(join(tmpdir(), 'boss-meta-report-'));
try {
  const preview = join(temp, 'october.jpg');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '85', graphicPath, '--out', preview], { stdio: 'ignore' });
  graphic = `data:image/jpeg;base64,${readFileSync(preview).toString('base64')}`;
} finally { rmSync(temp, { recursive: true, force: true }); }
const data = { date: audit.review_date, counts: audit.counts, rows, bosses, assets, graphic,
  editorialHash: sha(readFileSync(join(folder, 'editorial-review.json'))),
  auditHash: sha(readFileSync(join(folder, 'analysis.json'))), baselineCommit: audit.provenance.baseline_commit,
  sourceCommit: audit.provenance.site_commit };
if (rows.length !== 24 || rows.filter(r => r.changed).length !== 3 || bosses.filter(b => b.changed).length !== 2 || rows.filter(r => r.revised).length !== 4) {
  throw new Error('Unexpected revised November comparison totals');
}
const template = readFileSync(join(root, 'scripts/templates/boss-meta-report.html'), 'utf8');
if (template.split('/*REPORT_DATA*/').length !== 2) throw new Error('Missing data insertion point');
const html = template.replace('/*REPORT_DATA*/', JSON.stringify(data).replaceAll('<', '\\u003c')).replace('<header>', '<header><p class="context"><strong>Archived editorial draft.</strong> <a href="boss-meta-comparison.html">Open the current rules study</a></p>');
const destination = join(folder, 'editorial-retention-comparison.html');
writeFileSync(destination, html);
console.log(JSON.stringify({ destination, bytes: Buffer.byteLength(html), teams: rows.length,
  changed: 3, revised: 4, bosses: 12, assets: Object.keys(assets).length, portable: true }, null, 2));
