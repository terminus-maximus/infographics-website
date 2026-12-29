import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export const artworkManifestPath = 'src/data/artworkDerivatives.json';
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export function publicPath(root, src) {
  if (typeof src !== 'string' || !src.startsWith('/images/') || src.includes('\\') || src.includes('?') || src.includes('#') || src.split('/').includes('..')) throw new Error(`Expected a local image path: ${src}`);
  return path.join(root, 'public', src);
}
export async function imageRecord(root, src) {
  const bytes = await readFile(publicPath(root, src));
  const meta = await sharp(bytes).metadata();
  if (!meta.width || !meta.height || !['png', 'jpeg', 'webp', 'gif'].includes(meta.format)) throw new Error(`Unsupported or invalid image: ${src}`);
  return {src, sha256:sha256(bytes), width:meta.width, height:meta.height, format:meta.format, bytes:bytes.length};
}
export async function artworkIds(root) {
  return (await readdir(path.join(root, 'public/images'))).filter(n => n.endsWith('.png') && !/\s\d+\.png$/.test(n)).map(n => n.slice(0,-4)).sort();
}
export async function readArtworkManifest(root) {
  return JSON.parse(await readFile(path.join(root, artworkManifestPath), 'utf8'));
}
export async function snapshotFamily(root, id) {
  if (!/^[\w-]+$/.test(id)) throw new Error(`Invalid artwork family: ${id}`);
  const source = await imageRecord(root, `/images/${id}.png`);
  const derivatives = await Promise.all([
    [`/images/web/${id}.webp`, 'display'],
    [`/images/thumbnails/${id}-thumb.png`, 'thumbnail'],
    [`/images/thumbnails/${id}-thumb.preview.webp`, 'optimized-thumbnail'],
  ].map(async ([src, role]) => ({...await imageRecord(root,src), role, policy:'linked'})));
  if (id.startsWith('raid-meta-')) {
    derivatives.push({ ...await imageRecord(root, `/images/web/${id}-1600.webp`), role: 'large-display', policy: 'linked' });
  }
  if (['guild-raid-s117', 'guild-raid-s118', 'farsight-lre'].includes(id)) {
    derivatives.push(
      { ...await imageRecord(root, `/images/web/${id}-1600.webp`), role: 'large-display', policy: 'linked' },
      { ...await imageRecord(root, `/images/thumbnails/${id}-thumb.webp`), role: 'selected-thumbnail', policy: 'linked' },
    );
  }
  if(id === 'top-10') derivatives.push({...await imageRecord(root,'/images/thumbnails/top-10-thumb.webp'),role:'selected-thumbnail',policy:'linked'});
  if(id === 'skull-harvest-infographic') derivatives.push({...await imageRecord(root,'/images/thumbnails/skull-harvest-infographic-thumb.webp'),role:'selected-thumbnail',policy:'independent-selected-crop',reason:'Dan selected the artwork-only card crop on November 23, 2026. It is not a full-infographic derivative and must be preserved.'});
  if(id === 'spoils-of-grotmas') derivatives.push({...await imageRecord(root,'/images/thumbnails/spoils-of-grotmas-thumb.webp'),role:'selected-thumbnail',policy:'independent-selected-crop',reason:'The News card uses the Holidays 2026 game banner. Keep this separate from the full infographic preview.'});
  return {source, derivatives};
}
function sameRecord(a,b) {
  return ['src','sha256','width','height','format','bytes'].every(key => a[key] === b[key]);
}
export async function checkArtwork(root, manifest = undefined) {
  manifest ||= await readArtworkManifest(root);
  if(manifest.version !== 1 || !manifest.families) throw new Error('Unsupported artwork derivative manifest');
  const ids=await artworkIds(root);
  if(JSON.stringify(ids)!==JSON.stringify(Object.keys(manifest.families).sort())) throw new Error('Artwork inventory changed. Register/remove only the reviewed family; do not silently rebaseline all artwork.');
  let derivatives=0;
  for(const id of ids) {
    const current=await snapshotFamily(root,id), recorded=manifest.families[id];
    if(!sameRecord(current.source,recorded.source)) throw new Error(`Artwork source changed: ${current.source.src}. Refresh its linked derivatives, review them and record that family.`);
    if(current.derivatives.length!==recorded.derivatives.length) throw new Error(`Artwork derivative inventory changed: ${id}`);
    for(const member of current.derivatives) {
      const old=recorded.derivatives.find(x=>x.src===member.src);
      if(!old || old.policy!==member.policy || !sameRecord(member,old)) throw new Error(`Artwork derivative changed or corrupt: ${member.src}. Review the affected family before recording it.`);
      derivatives++;
    }
  }
  return {families:ids.length,derivatives};
}
export async function initializeArtwork(root, evidence) {
  let existing;
  try { existing=await readFile(path.join(root,artworkManifestPath)); } catch(error) {if(error.code!=='ENOENT') throw error;}
  if(existing) throw new Error('Artwork manifest already exists; initial baseline cannot replace it.');
  const families={};
  for(const id of await artworkIds(root)) families[id]=await snapshotFamily(root,id);
  const manifest={version:1,baseline:{kind:'reviewed-existing-release',evidence,note:'This records the approved existing source/derivative set. It does not claim the historical transforms are reproducible or that timestamps prove image content.'},families};
  await writeFile(path.join(root,artworkManifestPath),JSON.stringify(manifest,null,2)+'\n');
  return {families:Object.keys(families).length};
}
export async function recordArtworkFamily(root,id,note) {
  if(!note?.trim()) throw new Error('A review note is required.');
  const manifest=await readArtworkManifest(root), current=await snapshotFamily(root,id), prior=manifest.families[id];
  if(prior && current.source.sha256!==prior.source.sha256) {
    for(const member of current.derivatives.filter(x=>x.policy==='linked')) {
      if(prior.derivatives.find(x=>x.src===member.src)?.sha256===member.sha256) throw new Error(`Refusing source-only refresh: ${member.src} is unchanged after ${current.source.src} changed.`);
    }
  }
  // The explicit reviewed command records an actual reviewed conversion; checks never bless bytes.
  if(prior && JSON.stringify(current.source)===JSON.stringify(prior.source) && JSON.stringify(current.derivatives)===JSON.stringify(prior.derivatives)) return {family:id,changed:false};
  manifest.families[id]={...current,review:note.trim()};
  manifest.families=Object.fromEntries(Object.entries(manifest.families).sort(([a],[b])=>a.localeCompare(b,'en')));
  await writeFile(path.join(root,artworkManifestPath),JSON.stringify(manifest,null,2)+'\n');
  return {family:id,changed:true};
}
