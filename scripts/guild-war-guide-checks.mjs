import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { number, percent, ratio } from '../src/lib/guildWarsFormat.mjs';

export function guideBuild(root) {
  const { values, positionals } = parseArgs({
    options: { outDir: { type: 'string', default: 'dist' } }, allowPositionals: true,
  });
  assert(positionals.length <= 1, 'Expected at most one accepted report');
  const built = path => readFileSync(resolve(root, values.outDir, path), 'utf8');
  return { built, reportPath: positionals[0] };
}

// These repeat the column headers on small screens without changing a cell's value.
export const withoutMobileLabels = html =>
  html.replace(/<span class="field-name" aria-hidden="true"[^>]*>[^<]*<\/span>/g, '');

export function checkGuide(page, editorial, data, defense = false) {
  const links = page.match(/<a\b[^>]*\bdata-ga4-infographic-open\b[^>]*>/g) ?? [];
  assert.equal(links.length, 4);
  for (const source of ['cover', 'image', 'caption', 'download']) {
    const link = links.find(tag => tag.includes(`data-ga4-link-source="${source}"`));
    assert(link?.includes(`href="${editorial.infographic.png}"`), `Missing original PNG on ${source}`);
    assert(link.includes(`data-ga4-infographic-title="${editorial.title}"`));
    assert.equal(link.includes('data-tm-view'), source === 'cover' || source === 'image');
    assert.equal(link.includes(' download '), source === 'download');
  }
  assert(page.includes('Infographic updated on'));
  if (editorial.edition === 'November 2026') assert(page.includes('datetime="2026-11-22"'));

  const list = page.match(/<ol id="ranked-teams"[^>]*>([\s\S]*?)<\/ol>/)?.[1];
  assert(list, 'Expected a static ranking and jump list');
  const rows = [...list.matchAll(/<li data-summary-team="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g)];
  assert.deepEqual(rows.map(([,id]) => id), data.teams.map(t => t.id), 'Published order');
  const heads = [...page.matchAll(/<div class="headline-result" data-sample="(all|meds)">\s*<strong>([^<]+)<\/strong>\s*<div>\s*<b>([^<]+)<\/b>\s*<span>([^<]+)<\/span>/g)];
  assert.equal(heads.length, 2 * rows.length);
  for (const [i, team] of data.teams.entries()) {
    const meta = editorial.teams.find(m => m.id === team.id);
    const row = rows[i][2];
    assert(row.includes(`href="#${meta.anchor}"`) && row.includes(meta.title));
    assert(page.includes(`id="${meta.anchor}-tips"`), 'Legacy tips target');
    const units = defense ? [...meta.heroes, team.mow] : meta.core;
    assert.deepEqual([...row.matchAll(/<img [^>]*src="([^"]+)"/g)].map(([,src]) => src), units.map(id => data.units[id].image));
    const metrics = defense
      ? [[team.failures, team.attempts], [team.medsUp.failures, team.medsUp.attempts]]
      : [[team.clears, team.attempts], [team.metrics.meds_up.numerator, team.metrics.meds_up.denominator]];
    for (const [j, [n, d]] of metrics.entries()) {
      const key = j ? 'meds' : 'all';
      const verb = defense ? 'hold' : 'clear';
      const part = row.split(`class="rank-rate" data-sample="${key}"`)[1]?.split('class="rank-rate"')[0];
      const rate = percent(d ? n / d : null);
      assert(part?.includes(`<strong>${rate}</strong>`) && part.includes(`<span>${ratio(n,d)}</span>`), meta.title);
      assert.deepEqual(heads[2*i+j].slice(1), [key, rate, `${j ? 'Meds Up ' : ''}${verb} rate`,
        `${number(n)} ${verb}s in ${number(d)} attempts`], meta.title);
    }
  }
  return list;
}

export function checkMatchups(attackPage, defensePage, attackers, defenders, data) {
  const matrix = page => JSON.parse(page.match(/data-matchups="([^"]+)"/)[1].replaceAll('&quot;', '"'));
  const pairs = matrix(attackPage);
  assert.deepEqual(pairs, matrix(defensePage), 'Picker data must agree on both pages');
  const reverse = new Map([...attackPage.matchAll(/<li id="([^"]+-vs-[^"]+)">([\s\S]*?)<\/li>/g)]
    .map(([, id, html]) => [id, html]));
  const count = row => row.attempts ? `${number(row.clears)} of ${number(row.attempts)}` : 'No attempts';
  const expected = [];
  for (const team of data.teams) {
    const defend = defenders.teams.find(m => m.id === team.id).anchor;
    for (const counter of team.counters) {
      const attack = attackers.teams.find(m => m.id === counter.id)?.anchor;
      if (!attack) continue; // Historical counter, no current Attack destination.
      const row = reverse.get(`${attack}-vs-${defend}`);
      assert(row?.includes(`href="/guild-wars/defend/#${defend}"`), `Missing return to ${defend} from ${attack}`);
      assert(row.includes(`data-attack="${attack}" data-defend="${defend}"`));
      assert(defensePage.includes(`id="${defend}-vs-${attack}"`));
      assert.deepEqual([...row.matchAll(/<strong>([^<]+)<\/strong><span>([^<]+)<\/span>/g)].map(m => m.slice(1)),
        [counter, counter.medsUp].map(r => [percent(r.clearRate), count(r)]));
      assert(row.includes(`>${counter.evidence}</b>`));
      expected.push({
        attack, defend, attempts: counter.attempts, clears: counter.clears,
        rate: percent(counter.clearRate), record: count(counter),
        medsRate: percent(counter.medsUp.clearRate), medsRecord: count(counter.medsUp),
        wars: `${number(counter.wars)} ${counter.wars === 1 ? 'war' : 'wars'}`,
        evidence: counter.evidence,
        medsEvidence: counter.medsUp.attempts === 0 ? 'No data' : counter.evidence === 'Low support' ? 'Low support overall' : '',
      });
    }
  }
  assert.equal(reverse.size, expected.length);
  assert.deepEqual(pairs, expected, 'All matchup rates, counts and support must come from the defense report');
}
