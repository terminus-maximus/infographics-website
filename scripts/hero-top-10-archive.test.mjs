import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const bytes = readFileSync(new URL('src/data/heroes/archives/nov2026.json', root));
const archive = JSON.parse(bytes);
const sha256 = value => createHash('sha256').update(value).digest('hex');

test('November archive retains the exact captured ratings, ordering and explanations', () => {
  // A historical record, not a baseline to refresh alongside the current edition.
  assert.equal(sha256(bytes), 'a72682cd5145fd1d45489a1340844e2f67d0b7b07447a2e48e85825e21426238');
  assert.equal(archive.month, '2026-11');
  assert.equal(archive.heroes.length, 10);
});

test('November artwork and portraits retain their captured bytes at independent paths', () => {
  for (const asset of archive.assets) {
    assert.ok(asset.src.startsWith('/images/archives/heroes/top-10/nov2026/'));
    assert.notEqual(asset.src, asset.original);
    assert.equal(sha256(readFileSync(new URL(`public${asset.src}`, root))), asset.sha256, asset.src);
  }
  const captured = new Set(archive.assets.map(asset => asset.src));
  for (const src of [archive.graphic.src, archive.graphic.fullSizeSrc, archive.graphic.thumbnailSrc,
    ...archive.heroes.flatMap(hero => [hero.portrait.src, hero.roundPortrait.src])]) {
    assert.ok(captured.has(src), `Missing frozen asset: ${src}`);
  }
});
