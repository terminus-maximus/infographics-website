import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalPath, canonicalUrl, structuredPage } from '../src/lib/siteMetadata.mjs';
import { eventState, currentSeason } from '../src/lib/eventLifecycle.mjs';
test('canonical identity strips filters, fragments and duplicate slashes without changing assets',()=>{
  assert.equal(canonicalUrl('https://www.terminusmaximus.com/replay-library?boss=Cawl#result'),'https://terminusmaximus.com/replay-library/');
  assert.equal(canonicalPath('/heroes//eldryon//'),'/heroes/eldryon/');
  assert.equal(canonicalPath('/images/foo.webp'),'/images/foo.webp');
});
test('event boundaries retain historical dates and never infer an unknown window',()=>{
  const e={startsOn:'2026-11-23',endsOn:'2026-11-29'};
  assert.equal(eventState(e,'2026-11-22'),'upcoming');assert.equal(eventState(e,'2026-11-23'),'active');
  assert.equal(eventState(e,'2026-11-29'),'active');assert.equal(eventState(e,'2026-11-30'),'ended');
  assert.equal(eventState({},'2026-11-30'),'undated');
});
test('current season advances only to a dated Ready guide',()=>{
  const seasons=[{season:114,startDate:'2026-11-18',status:'Ready'},{season:115,startDate:'2026-12-02',status:'Ready'},{season:116,startDate:'2026-12-01',status:'Draft'}];
  assert.equal(currentSeason(seasons,'2026-12-01').season,114);assert.equal(currentSeason(seasons,'2026-12-02').season,115);
});
test('article markup uses publication evidence and never invents a review date',()=>{
  const graph=structuredPage({path:'/news/example/',title:'Example',description:'Description',image:'/image.webp',article:{published:'2026-11-20'}})['@graph'];
  assert.equal(graph[0].datePublished,'2026-11-20');assert.equal(graph[0].dateModified,undefined);
});

import { websiteSeasonNumber, websiteSeason } from '../src/lib/guildRaidPublication.mjs';
test('website promotion stays separate from game dates, with only the existing bootstrap', () => {
  const initial = {schemaVersion:1,currentSeason:115,bootstrap:{previousSeason:114,effectiveOn:'2026-12-02'}};
  assert.equal(websiteSeasonNumber(initial,'2026-12-01'),114);
  assert.equal(websiteSeasonNumber(initial,'2026-12-02'),115);
  assert.equal(websiteSeasonNumber(initial,'2026-12-16'),115);
  const promoted = {schemaVersion:1,currentSeason:116,bootstrap:null};
  assert.equal(websiteSeasonNumber(promoted,'2026-12-15'),116);
  assert.equal(websiteSeasonNumber(promoted,'2027-01-01'),116);
  assert.throws(() => websiteSeason([], promoted, '2026-12-15'));
  assert.throws(() => websiteSeason([{season:116,status:'Draft',startDate:'2026-12-16'}], promoted, '2026-12-15'));
  assert.equal(websiteSeason([{season:116,status:'Ready',startDate:'2026-12-16'}], promoted, '2026-12-15').season,116);
  assert.throws(() => websiteSeasonNumber({...initial,currentSeason:117}));
});
