import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
const root = new URL('../public/images/thumbnails/', import.meta.url);
const manifestUrl = new URL('../src/data/thumbnailVariants.json', import.meta.url);
const check = process.argv.includes('--check');
const old = await readFile(manifestUrl, 'utf8').then(JSON.parse).catch(() => ({}));
const entries = {};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
let changed = 0;
for (const name of (await readdir(root)).filter(n => n.endsWith('.png') && !/\s\d+\.png$/.test(n)).sort()) {
  const source = `/images/thumbnails/${name}`;
  const output = source.replace(/\.png$/, '.preview.webp');
  const bytes = await readFile(new URL(name, root));
  const sourceSha256 = hash(bytes);
  const existing = await readFile(new URL(name.replace(/\.png$/, '.preview.webp'), root)).catch(() => null);
  if (old[source]?.sourceSha256 === sourceSha256 && existing && hash(existing) === old[source].outputSha256) { entries[source] = old[source]; continue; }
  if (check) throw new Error(`Thumbnail variant needs refresh: ${source}. Run npm run prepare:thumbnails.`);
  const preview = await sharp(bytes).rotate().resize({width:600,height:600,fit:'inside',withoutEnlargement:true}).webp({quality:86,effort:6}).toBuffer({resolveWithObject:true});
  await writeFile(new URL(name.replace(/\.png$/, '.preview.webp'), root), preview.data);
  entries[source] = { src:output, width:preview.info.width, height:preview.info.height, sourceSha256, outputSha256:hash(preview.data), bytes:preview.data.length };
  changed++;
}
if (check && JSON.stringify(entries) !== JSON.stringify(old)) throw new Error('Thumbnail manifest inventory differs; run npm run prepare:thumbnails.');
if (!check) await writeFile(manifestUrl, JSON.stringify(entries,null,2)+'\n');
console.log(`${Object.keys(entries).length} PNG thumbnail sources checked; ${changed} optimized variants written. Existing selected WebPs are preserved.`);
