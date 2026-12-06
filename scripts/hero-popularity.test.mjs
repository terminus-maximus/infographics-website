import test from 'node:test';
import assert from 'node:assert/strict';
import { popularityBenchmark, popularityInsight } from '../src/lib/hero-popularity.mjs';

import { readFileSync } from 'node:fs';
const november = JSON.parse(readFileSync(new URL('../src/data/heroes/releases/2026-11.json', import.meta.url))).heroes;

test('percentage insights use the supplied percentages and identify blanks', () => {
  const insight = popularityInsight({basis_points:{G1:4688,D3:2189,A2:0},blank_milestones:['A2']},null);
  assert.match(insight, /46.88% at Gold I.*21.89% at Diamond III.*unreported/);
});

test('November insights use the largest full-roster milestone', () => {
  for (const roster of [november]) {
    const benchmark = popularityBenchmark(roster);
    assert.deepEqual(benchmark, {count:10456,hero:'Bellator',milestone:'S1',label:'Silver I'});
    const insight = popularityInsight({counts:{G1:8992,D1:7416,D3:4182,A2:2936}},benchmark);
    assert.match(insight,/86\.0% at Gold I/);
    assert.match(insight,/40\.0% at Diamond III or higher/);
    assert.match(insight,/28\.1% at Adamantine II\.$/);
    assert.doesNotMatch(insight,/8,992|Five equally weighted|Compared with|benchmark|Adamantine II or higher/);
  }
});

test('the benchmark follows its supplied edition and can be another hero or milestone', () => {
  const frozen = [{name:'First',assessments:{popularity:{counts:{S1:100,G1:80}}}}];
  const current = [...frozen,{name:'Second',assessments:{popularity:{counts:{G1:200}}}}];
  assert.equal(popularityBenchmark(frozen).count,100);
  assert.deepEqual(popularityBenchmark(current),{count:200,hero:'Second',milestone:'G1',label:'Gold I'});
});

test('missing counts stay pending and small positive counts do not display as zero', () => {
  const benchmark = popularityBenchmark(november);
  assert.match(popularityInsight({counts:{G1:0,D1:1,D3:null,A2:0}},benchmark),/pending/);
  assert.match(popularityInsight({counts:{G1:1,D3:0,A2:0}},benchmark),/<0\.1% at Gold I.*0\.0% at Diamond III or higher/);
  assert.equal(popularityBenchmark([{name:'Missing',assessments:{popularity:{counts:{S1:null}}}}]),null);
});
