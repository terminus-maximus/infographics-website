// Run against the same isolated Astro output as the other built checks.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { battles, orders } from '../src/lib/battle-help.ts';
import { characterReferences, rankReferences } from '../src/lib/campaigns.ts';
import targets from '../src/data/campaigns/required-recs.json' with { type: 'json' };
import items from '../src/data/campaigns/equip_recs.json' with { type: 'json' };
import revisions from '../src/data/infographicRevisions.json' with { type: 'json' };

const { values: { outDir } } = parseArgs({ options: { outDir: { type: 'string' } } });
assert(outDir, 'Supply --outDir with the directory from the UTC build.');
const html = readFileSync(join(outDir, 'campaigns/index.html'), 'utf8').replaceAll('&amp;', '&');
const text = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const has = (s, part, owner) => assert(s.includes(part), owner + ' is missing ' + part);
const cards = html.match(/<article class="campaign-choice"[^]*?<\/article>/g) ?? [];
const panels = html.match(/<section class="rank-panel"[^]*?<\/section>/g) ?? [];
const slugs = Object.keys(orders).filter(s => !s.endsWith('-mirror')).flatMap(s => [s, s + '-mirror']);
assert.deepEqual([...slugs].sort(), Object.keys(battles).sort());
assert.equal(cards.length, slugs.length);
assert.equal(panels.length, slugs.length);

for (const id of ['campaign-guides-heading', 'find-battle', 'campaign-basics-heading', 'recommended-investment-heading'])
  has(html, 'id="' + id + '"', 'Directory');
has(html, 'class="academy" href="/beginner-guide/skill-academy/"', 'Practice link');
has(html, 'href="/elite-campaigns/"', 'Support picks');
for (const [slug, mode, n] of [
  ['indomitus', 'elite', 40], ['saim-hann-mirror', 'elite', 38],
  ['octarius', 'normal', 6], ['fall-of-cadia', 'normal', 26],
  ['indomitus', 'normal', 34], ['indomitus', 'normal', 47],
]) has(html, '/campaigns/' + slug + '/?mode=' + mode + '&stage=' + mode + '%3A' + n + '#stage-help', 'Battle links');

let farms = 0;
for (const [index, slug] of slugs.entries()) {
  const url = '/campaigns/' + slug;
  const card = cards[index], panel = panels[index];
  const { trio, name } = battles[slug];
  assert.equal(trio.length, 3, slug);
  has(html, '<option value="' + slug + '"', 'Battle finder');
  const jump = 'href="#investment-' + slug + '"';
  has(card, jump, slug);
  assert.equal(html.split(jump).length - 1, 2, slug + ' card and cover chooser links');
  has(panel, 'id="investment-' + slug + '"', slug);
  for (const section of [card, panel]) {
    has(section, 'href="' + url + '/"', slug);
    has(text(section), name, slug);
    const portraits = [...section.matchAll(/class="directory-hero"[^>]*>\s*<img src="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(portraits, trio.map(id => characterReferences[id].portrait), slug + ' lineup');
  }
  const [, tip, farmTip] = orders[slug];
  has(text(card + panel), tip, name);
  has(text(panel), slug.endsWith('-mirror') ? tip + ' ' + farmTip : farmTip, name);
  if (slug === 'saim-hann') has(text(panel), 'Calandis equips two pistols.', name);

  const rows = [...panel.matchAll(/<th scope="row">([^<]+)<\/th>([^]*?)<\/tr>/g)];
  const cells = Object.fromEntries(rows.map(([, label, row]) => [label, row.match(/<td\b[^]*?<\/td>/g)]));
  const links = [...card.matchAll(/class="farm-stage" href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(links.length, slug.endsWith('-mirror') ? 3 : 0, slug);
  for (const [column, id] of trio.entries()) {
    const match = r => r.URL === url && r.terminus_name === characterReferences[id].shortName;
    const rec = targets.find(match), equipment = items.find(match);
    assert(rec && equipment, 'Missing recommendation for ' + id);
    for (const mode of ['Normal', 'Elite']) {
      const rank = rankReferences[rec['Rank_' + mode].replaceAll(' ', '')];
      const cell = cells[mode][column];
      has(cell, rank.badge, id);
      assert.equal(text(cell), rank.name, id + ' ' + mode);
    }
    for (const ability of ['Active', 'Passive'])
      assert.equal(text(cells[ability][column]), rec[ability + '_Elite'], id + ' ' + ability);
    for (const [slot, row] of [[1, 'Weapon'], [2, slug === 'saim-hann' ? 'Item 2' : 'Defense']]) {
      const cell = cells[row][column];
      const icon = equipment['Elite_' + slot + '_Icon'];
      const rank = String(equipment['Elite_' + slot + '_Rank']);
      const [, , rarity, ...parts] = icon.replace('.webp', '').split('-');
      has(cell, '/images/equipment/' + icon, id);
      has(cell, 'frame-' + rarity.toLowerCase() + '.webp', id);
      has(cell, 'aria-label="' + rarity + ' ' + parts.join(' ') + ', rank ' + rank + '"', id);
      assert.equal(text(cell), rank, id + ' ' + row);
    }
    if (links.length) {
      const stage = new URL(links[column], 'https://terminusmaximus.com');
      const source = slug.slice(0, -7);
      assert.equal(stage.pathname, '/campaigns/' + source + '/');
      assert.equal(stage.hash, '#stage-help');
      assert.equal(stage.searchParams.get('mode'), 'normal');
      const [, number] = /^normal:(\d+)$/.exec(stage.searchParams.get('stage'));
      assert.equal(battles[source].normal[Number(number) - 1].shards, id, name + ' farm');
      farms++;
    }
  }
}

const figures = html.match(/<figure class="campaign-sheet"[^]*?<\/figure>/g) ?? [];
assert.equal(figures.length, slugs.length + 1);
for (const [index, fig] of figures.entries()) {
  const slug = index === 0 ? 'elite-campaigns' : slugs[index - 1];
  const png = '/images/' + slug + '.png';
  assert(existsSync(join(outDir, png)), png);
  assert.equal(fig.split('href="' + png + '"').length - 1, 2, png);
  has(fig, 'datetime="' + revisions[png].updatedOn + '"', png);
  for (const source of ['image', 'caption']) has(fig, 'data-ga4-link-source="' + source + '"', png);
}
console.log(slugs.length + ' guides, ' + slugs.length * 3 + ' complete recommendations, ' + farms + ' shard links and ' + figures.length + ' dated infographics passed.');
