import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, unlink } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import { initializeArtwork, checkArtwork, recordArtworkFamily, sha256 } from './lib/image-freshness.mjs';
import { renderSocialImage, processSocialBuild, captureSocialBuild, checkRetainedSocial, checkBuiltSocial, socialManifestPath, buildManifestName } from './lib/social-images.mjs';

async function png(color) {return sharp({create:{width:48,height:27,channels:4,background:color}}).png().toBuffer();}
async function family(root,id,color='#ff0000') {
  const bytes=await png(color);
  await writeFile(path.join(root,`public/images/${id}.png`),bytes);
  await writeFile(path.join(root,`public/images/web/${id}.webp`),await sharp(bytes).webp().toBuffer());
  const thumb=await sharp(bytes).resize(24).png().toBuffer();
  await writeFile(path.join(root,`public/images/thumbnails/${id}-thumb.png`),thumb);
  await writeFile(path.join(root,`public/images/thumbnails/${id}-thumb.preview.webp`),await sharp(thumb).webp().toBuffer());
  if(id==='skull-harvest-infographic') await writeFile(path.join(root,'public/images/thumbnails/skull-harvest-infographic-thumb.webp'),await sharp({create:{width:18,height:9,channels:3,background:'#445566'}}).webp().toBuffer());
}
function html(src='/images/web/test.webp') {
  return `<html><head><meta property="og:image" content="https://terminusmaximus.com${src}"><meta name="twitter:image" content="https://terminusmaximus.com${src}"><meta property="og:image:width" content="1"><meta property="og:image:height" content="1"></head><body><img src="${src}"></body></html>`;
}
async function fixture(t,id='test') {
  const root=await mkdtemp(path.join(process.env.TM_IMAGE_TEST_TMPDIR||os.tmpdir(),'image-freshness-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  for(const dir of ['public/images/web','public/images/thumbnails','src/data','build']) await mkdir(path.join(root,dir),{recursive:true});
  await family(root,id);
  await initializeArtwork(root,'Independent test fixture');
  const build=path.join(root,'build');await writeFile(path.join(build,'index.html'),html(`/images/web/${id}.webp`));
  return {root,build,id};
}
async function prepared(f) {await processSocialBuild({...f,prepare:true});await captureSocialBuild(f.root,f.build);await processSocialBuild(f);}

test('source-only drift fails both strict check and explicit reviewed refresh',async t=>{
  const f=await fixture(t);await writeFile(path.join(f.root,'public/images/test.png'),await png('#00ff00'));
  await assert.rejects(checkArtwork(f.root),/source changed/);
  await assert.rejects(recordArtworkFamily(f.root,'test','reviewed fixture'),/source-only refresh/);
  await assert.rejects(processSocialBuild({...f,prepare:true}),/source changed/);
});
test('output-only drift is not silently accepted by checks or preparation',async t=>{
  const f=await fixture(t);await writeFile(path.join(f.root,'public/images/web/test.webp'),await sharp(await png('#0000ff')).webp().toBuffer());
  await assert.rejects(checkArtwork(f.root),/derivative changed/);
  await assert.rejects(processSocialBuild({...f,prepare:true}),/derivative changed/);
});
test('missing derivative and added unreviewed artwork fail',async t=>{
  const f=await fixture(t);await unlink(path.join(f.root,'public/images/web/test.webp'));
  await assert.rejects(checkArtwork(f.root),/ENOENT/);
  await family(f.root,'test');await family(f.root,'new-unreviewed');
  await assert.rejects(checkArtwork(f.root),/inventory changed/);
});
test('initial baseline cannot overwrite a prior approved set',async t=>{
  const f=await fixture(t);await assert.rejects(initializeArtwork(f.root,'replacement'),/already exists/);
});
test('explicit independent selected crop stays untouched when the full family changes',async t=>{
  const f=await fixture(t,'skull-harvest-infographic');
  const crop=path.join(f.root,'public/images/thumbnails/skull-harvest-infographic-thumb.webp'), before=await readFile(crop);
  await family(f.root,f.id,'#00ff00');
  await recordArtworkFamily(f.root,f.id,'Reviewed full artwork derivatives; selected art-only crop retained.');
  assert.deepEqual(await readFile(crop),before);assert.equal((await checkArtwork(f.root)).families,1);
  const image=await renderSocialImage(f.root,'/images/thumbnails/skull-harvest-infographic-thumb.webp');
  assert.equal(image.width,18);assert.equal(image.height,9);
  const expected=await sharp(before).ensureAlpha().raw().toBuffer();
  assert.deepEqual(await sharp(image.data).ensureAlpha().raw().toBuffer(),expected);
});
test('ordinary build refuses unretained assets; explicit preparation and capture allow it',async t=>{
  const f=await fixture(t);await assert.rejects(processSocialBuild(f),/ENOENT/);
  const before=await readFile(path.join(f.build,'index.html'));
  await processSocialBuild({...f,prepare:true});
  assert.notDeepEqual(await readFile(path.join(f.build,'index.html')),before);
  await assert.rejects(checkBuiltSocial(f.root,f.build),/ENOENT/);
  assert.equal((await captureSocialBuild(f.root,f.build)).addedAssets,1);
  assert.equal((await processSocialBuild(f)).sources,1);
  assert.equal((await checkBuiltSocial(f.root,f.build)).pages,1);
});
test('no-change preparation/capture is deterministic and preserves page body and image pixels',async t=>{
  const f=await fixture(t);await prepared(f);
  const manifest=await readFile(path.join(f.root,socialManifestPath)), document=await readFile(path.join(f.build,'index.html'),'utf8');
  const report=JSON.parse(await readFile(path.join(f.build,buildManifestName),'utf8'));
  const image=report.sources['/images/web/test.webp'];
  assert.match(document,/<body><img src="\/images\/web\/test.webp"><\/body>/);
  assert.equal((document.match(/property="og:image:width"/g)||[]).length,1);
  assert.match(document,/<meta property="og:image:width" content="48">/);
  assert.match(document,/<meta property="og:image:height" content="27">/);
  assert.match(document,/<meta property="og:image:type" content="image\/png">/);
  const source=await sharp(path.join(f.root,'public/images/web/test.webp')).ensureAlpha().raw().toBuffer();
  assert.deepEqual(await sharp(path.join(f.root,'public',image.output)).ensureAlpha().raw().toBuffer(),source);
  await processSocialBuild({...f,prepare:true});assert.equal((await captureSocialBuild(f.root,f.build)).addedAssets,0);
  assert.deepEqual(await readFile(path.join(f.root,socialManifestPath)),manifest);
  await processSocialBuild(f);assert.equal(await readFile(path.join(f.build,'index.html'),'utf8'),document);
});
test('new source content gets a new immutable filename and old published bytes remain retained',async t=>{
  const f=await fixture(t);await prepared(f);
  const old=JSON.parse(await readFile(path.join(f.root,socialManifestPath),'utf8')).sources['/images/web/test.webp'];
  const priorBytes=await readFile(path.join(f.root,'public',old.output));
  await family(f.root,'test','#00ff00');await recordArtworkFamily(f.root,'test','Reviewed updated fixture derivatives');
  await assert.rejects(checkRetainedSocial(f.root),/source changed/);
  await processSocialBuild({...f,prepare:true});await captureSocialBuild(f.root,f.build);await processSocialBuild(f);
  const current=JSON.parse(await readFile(path.join(f.root,socialManifestPath),'utf8'));
  assert.notEqual(current.sources['/images/web/test.webp'].output,old.output);
  assert.equal(Object.keys(current.assets).length,2);
  assert.equal(sha256(await readFile(path.join(f.root,'public',old.output))),sha256(priorBytes));
  await unlink(path.join(f.build,old.output));
  await assert.rejects(checkBuiltSocial(f.root,f.build),/ENOENT/);
});
test('strict build and no-change preparation reuse approved PNG bytes without encoder refresh',async t=>{
  const f=await fixture(t);await prepared(f);
  const manifestPath=path.join(f.root,socialManifestPath), manifest=JSON.parse(await readFile(manifestPath,'utf8'));
  const record=manifest.sources['/images/web/test.webp'], originalOutput=record.output;
  // Simulate an equally valid approved PNG from a different encoder/compression configuration.
  const bytes=await sharp(path.join(f.root,'public',originalOutput)).png({compressionLevel:0}).toBuffer();
  const hash=sha256(bytes), output=`/images/social/test.${hash.slice(0,24)}.png`;
  assert.notEqual(hash,record.sha256);
  Object.assign(record,{output,sha256:hash,bytes:bytes.length});
  manifest.assets[output]={...manifest.assets[originalOutput],sha256:hash,bytes:bytes.length};
  await writeFile(path.join(f.root,'public',output),bytes);await writeFile(manifestPath,JSON.stringify(manifest));
  await processSocialBuild(f);
  assert.equal(JSON.parse(await readFile(path.join(f.build,buildManifestName),'utf8')).sources[record.source].output,output);
  assert.deepEqual(await readFile(path.join(f.build,output)),bytes);
  await processSocialBuild({...f,prepare:true});
  assert.equal((await captureSocialBuild(f.root,f.build)).addedAssets,0);
  assert.equal(JSON.parse(await readFile(manifestPath,'utf8')).sources[record.source].output,output);
});
test('retained corruption fails and is never repaired by preparation',async t=>{
  const f=await fixture(t);await prepared(f);
  const record=JSON.parse(await readFile(path.join(f.root,socialManifestPath),'utf8')).sources['/images/web/test.webp'];
  await writeFile(path.join(f.root,'public',record.output),await png('#0000ff'));
  await assert.rejects(checkRetainedSocial(f.root),/corrupt/);
  await assert.rejects(processSocialBuild({...f,prepare:true}),/corrupt/);
});
test('built asset corruption and metadata disagreement fail read-only verification',async t=>{
  const f=await fixture(t);await prepared(f);
  const record=JSON.parse(await readFile(path.join(f.root,socialManifestPath),'utf8')).sources['/images/web/test.webp'];
  const imagePath=path.join(f.build,record.output);await writeFile(imagePath,await png('#0000ff'));
  await assert.rejects(checkBuiltSocial(f.root,f.build),/corrupt/);
  assert.notEqual(sha256(await readFile(imagePath)),record.sha256);
  await writeFile(imagePath,await readFile(path.join(f.root,'public',record.output)));
  const page=path.join(f.build,'index.html');await writeFile(page,(await readFile(page,'utf8')).replace('content="48"','content="49"'));
  await assert.rejects(checkBuiltSocial(f.root,f.build),/width differs/);
});
test('capture refuses stale preparation and corrupted generated bytes',async t=>{
  const f=await fixture(t);await processSocialBuild({...f,prepare:true});
  const report=JSON.parse(await readFile(path.join(f.build,buildManifestName),'utf8'));
  const output=report.sources['/images/web/test.webp'].output;await writeFile(path.join(f.build,output),await png('#ffffff'));
  await assert.rejects(captureSocialBuild(f.root,f.build),/corrupt/);
  await processSocialBuild({...f,prepare:true});await family(f.root,'test','#00ff00');await recordArtworkFamily(f.root,'test','Updated after prepare');
  await assert.rejects(captureSocialBuild(f.root,f.build),/changed after preparation/);
});
test('a route can switch to an already retained source without generation or a new approval',async t=>{
  const f=await fixture(t);await family(f.root,'next','#00ff00');await recordArtworkFamily(f.root,'next','Reviewed second fixture');
  await writeFile(path.join(f.build,'next.html'),html('/images/web/next.webp'));await prepared(f);
  await writeFile(path.join(f.build,'index.html'),html('/images/web/next.webp'));
  assert.equal((await processSocialBuild(f)).sources,1);
  assert.equal((await checkBuiltSocial(f.root,f.build)).pages,2);
});
test('capture rejects incomplete or unreferenced asset inventory and invalid MIME',async t=>{
  const f=await fixture(t);await processSocialBuild({...f,prepare:true});
  const manifest=path.join(f.build,buildManifestName), original=await readFile(manifest,'utf8');
  const report=JSON.parse(original), output=Object.keys(report.assets)[0];
  report.assets['/images/social/extra.000000000000000000000000.png']=report.assets[output];
  await writeFile(manifest,JSON.stringify(report));
  await assert.rejects(captureSocialBuild(f.root,f.build),/unreferenced/);
  delete report.assets['/images/social/extra.000000000000000000000000.png'];
  report.assets[output].mime='image/webp';await writeFile(manifest,JSON.stringify(report));
  await assert.rejects(captureSocialBuild(f.root,f.build),/Invalid social image record/);
  delete report.assets[output];await writeFile(manifest,JSON.stringify(report));
  await assert.rejects(captureSocialBuild(f.root,f.build),/Missing or inconsistent/);
});
test('external sources, traversal, and OG/Twitter disagreement fail without substitution',async t=>{
  const f=await fixture(t), page=path.join(f.build,'index.html');
  await writeFile(page,html().replaceAll('https://terminusmaximus.com/images/web/test.webp','https://example.com/test.webp'));
  await assert.rejects(processSocialBuild({...f,prepare:true}),/external/);
  await writeFile(page,html().replace('name="twitter:image" content="https://terminusmaximus.com/images/web/test.webp"','name="twitter:image" content="https://terminusmaximus.com/images/web/different.webp"'));
  await assert.rejects(processSocialBuild({...f,prepare:true}),/disagreement/);
  await assert.rejects(renderSocialImage(f.root,'/images/../../secret.png'),/local image path/);
});
