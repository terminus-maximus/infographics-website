import { readFile, writeFile, readdir, mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { sha256, publicPath, imageRecord, checkArtwork } from './image-freshness.mjs';

export const socialManifestPath='src/data/socialImageVersions.json';
export const buildManifestName='social-images-manifest.json';
export const recipe='png-v1';
const site='https://terminusmaximus.com';
const decode=value=>value.replace(/&(?:amp|quot|apos|lt|gt|#39|#x27);/g,m=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'",'&lt;':'<','&gt;':'>'})[m]);
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3])]));
}
function metaTags(html,key) {
  return [...html.matchAll(/<meta\b[^>]*>/gi)].filter(m=>{const a=attributes(m[0]);return (a.property||a.name)===key;});
}
function setMeta(html,key,value,{property=true,source}={}) {
  const found=metaTags(html,key);
  if(found.length>1) throw new Error(`Duplicate ${key} metadata`);
  const replacement=`<meta ${property?'property':'name'}="${key}" content="${escape(value)}"${source?` data-social-source="${escape(source)}"`:''}>`;
  return found.length ? html.replace(found[0][0],replacement) : html.replace(/<\/head>/i,`${replacement}</head>`);
}
async function htmlFiles(dir) {
  const entries=await readdir(dir,{withFileTypes:true}), result=[];
  for(const item of entries.sort((a,b)=>a.name.localeCompare(b.name,'en'))) {
    const file=path.join(dir,item.name);
    if(item.isDirectory()) result.push(...await htmlFiles(file));
    else if(item.name.endsWith('.html')) result.push(file);
  }
  return result;
}
async function readRetained(root,allowMissing=false) {
  try {
    const manifest=JSON.parse(await readFile(path.join(root,socialManifestPath),'utf8'));
    if(manifest.version!==1 || manifest.recipe!==recipe || !manifest.sources || !manifest.assets) throw new Error('Unsupported retained social-image manifest');
    return manifest;
  } catch(error) {if(allowMissing && error.code==='ENOENT') return {version:1,recipe,sources:{},assets:{}};throw error;}
}
function socialAssetPath(root,src) {
  if(!/^\/images\/social\/[\w-]+\.[a-f0-9]{24}\.png$/.test(src)) throw new Error(`Invalid versioned social image: ${src}`);
  return publicPath(root,src);
}
function equalImage(a,b) {
  return ['sha256','width','height','format','bytes'].every(key=>a[key]===b[key]);
}
function checkImageRecord(src,record) {
  if(!record || record.format!=='png' || record.mime!=='image/png' || !/^[a-f0-9]{64}$/.test(record.sha256) || !src.includes(`.${record.sha256.slice(0,24)}.png`) || ![record.width,record.height,record.bytes].every(n=>Number.isSafeInteger(n)&&n>0)) throw new Error(`Invalid social image record: ${src}`);
}
function checkBuildInventory(report) {
  if(!report.sources || !report.assets || !Array.isArray(report.pages)) throw new Error('Missing social-image build inventory');
  const outputs=new Set();
  for(const [src,record] of Object.entries(report.sources)) {
    if(record.source!==src || !/^[a-f0-9]{64}$/.test(record.sourceSha256)) throw new Error(`Invalid social source record: ${src}`);
    checkImageRecord(record.output,record);
    if(!equalImage(record,report.assets[record.output]||{})) throw new Error(`Missing or inconsistent social asset record: ${record.output}`);
    outputs.add(record.output);
  }
  if(JSON.stringify([...outputs].sort())!==JSON.stringify(Object.keys(report.assets).sort())) throw new Error('Social asset inventory contains unreferenced or missing outputs');
  for(const [src,record] of Object.entries(report.assets)) checkImageRecord(src,record);
  for(const page of report.pages) {
    const source=report.sources[page.source];
    if(!source || source.output!==page.output || source.width!==page.width || source.height!==page.height || source.mime!==page.mime) throw new Error(`Built page source disagrees: ${page.file}`);
  }
}
export async function checkRetainedSocial(root,{allowPreparation=false}={}) {
  const retained=await readRetained(root,allowPreparation);
  for(const [src,expected] of Object.entries(retained.assets)) {
    socialAssetPath(root,src);
    checkImageRecord(src,expected);
    const actual=await imageRecord(root,src);
    if(!equalImage(actual,expected) || !src.includes(`.${actual.sha256.slice(0,24)}.png`)) throw new Error(`Retained social image missing or corrupt: ${src}`);
  }
  if(!allowPreparation) {
    for(const [src,record] of Object.entries(retained.sources)) {
      const current=await imageRecord(root,src);
      if(current.sha256!==record.sourceSha256) throw new Error(`Social source changed: ${src}. Prepare and capture its new version before a production build.`);
      if(!retained.assets[record.output]) throw new Error(`Social output is not retained: ${record.output}`);
    }
  }
  return {sources:Object.keys(retained.sources).length,retainedAssets:Object.keys(retained.assets).length};
}
export async function renderSocialImage(root,src) {
  const bytes=await readFile(publicPath(root,src));
  // PNG keeps the selected crop, dimensions, alpha and decoded artwork; no resize or new framing.
  const result=await sharp(bytes).rotate().png({compressionLevel:9,adaptiveFiltering:true}).toBuffer({resolveWithObject:true});
  const hash=sha256(result.data), stem=path.basename(src,path.extname(src)).replace(/[^\w-]/g,'-');
  const output=`/images/social/${stem}.${hash.slice(0,24)}.png`;
  return {source:src,sourceSha256:sha256(bytes),output,sha256:hash,width:result.info.width,height:result.info.height,format:'png',mime:'image/png',bytes:result.data.length,data:result.data};
}
export async function processSocialBuild({root,build,prepare=false}) {
  await checkArtwork(root);
  await checkRetainedSocial(root,{allowPreparation:prepare});
  const retained=await readRetained(root,prepare), sources={}, assets={}, pages=[];
  const planned=[];
  for(const file of await htmlFiles(build)) {
    let html=await readFile(file,'utf8');
    const og=metaTags(html,'og:image'), twitter=metaTags(html,'twitter:image');
    if(!og.length && !twitter.length) continue; // Redirect documents without social metadata.
    if(og.length!==1 || twitter.length!==1) throw new Error(`Expected one OG and Twitter image: ${file}`);
    const ogAttrs=attributes(og[0][0]), twAttrs=attributes(twitter[0][0]);
    if(ogAttrs.content!==twAttrs.content) throw new Error(`OG/Twitter image disagreement: ${file}`);
    const original=new URL(ogAttrs['data-social-source']||ogAttrs.content,site);
    if(original.origin!==site || original.search || original.hash) throw new Error(`Unregistered external or decorated social source: ${original.href}`);
    const src=decodeURIComponent(original.pathname);
    if(!sources[src]) {
      const current=await imageRecord(root,src), accepted=retained.sources[src];
      let image;
      if(accepted && accepted.sourceSha256===current.sha256) {
        const asset=retained.assets[accepted.output];
        if(!asset || accepted.source!==src || !equalImage(accepted,asset)) throw new Error(`Invalid retained social mapping: ${src}`);
        // Reuse approved bytes across platforms/encoder versions, including no-change preparation.
        image={...accepted,data:await readFile(socialAssetPath(root,accepted.output))};
      } else {
        if(!prepare) throw new Error(`Unprepared social image: ${src}. Run the explicit prepare/capture workflow.`);
        image=await renderSocialImage(root,src);
      }
      if(assets[image.output] && !equalImage(image,assets[image.output])) throw new Error(`Generated social filename collision: ${image.output}`);
      const {data,...record}=image;sources[src]=record;assets[image.output]={sha256:image.sha256,width:image.width,height:image.height,format:image.format,mime:image.mime,bytes:image.bytes};
      planned.push({target:path.join(build,image.output),data});
    }
    const image=sources[src], absolute=new URL(image.output,site).href;
    html=setMeta(html,'og:image',absolute,{source:src});
    html=setMeta(html,'twitter:image',absolute,{property:false});
    html=setMeta(html,'og:image:type',image.mime);
    html=setMeta(html,'og:image:width',image.width);
    html=setMeta(html,'og:image:height',image.height);
    planned.push({target:file,data:html});
    pages.push({file:path.relative(build,file).split(path.sep).join('/'),source:src,output:image.output,width:image.width,height:image.height,mime:image.mime});
  }
  if(!pages.length) throw new Error('No rendered sharing-image metadata found');
  for(const item of planned) {await mkdir(path.dirname(item.target),{recursive:true});await writeFile(item.target,item.data);}
  const report={version:1,recipe,preparation:prepare,sources:Object.fromEntries(Object.entries(sources).sort()),assets:Object.fromEntries(Object.entries(assets).sort()),pages};
  await writeFile(path.join(build,buildManifestName),JSON.stringify(report,null,2)+'\n');
  return {pages:pages.length,sources:Object.keys(sources).length,retainedAssets:Object.keys(retained.assets).length,preparation:prepare};
}
export async function captureSocialBuild(root,build) {
  const report=JSON.parse(await readFile(path.join(build,buildManifestName),'utf8'));
  if(report.version!==1 || report.recipe!==recipe || !report.pages?.length) throw new Error('Unsupported or empty prepared social-image report');
  checkBuildInventory(report);
  await checkArtwork(root);
  await checkRetainedSocial(root,{allowPreparation:true});
  const retained=await readRetained(root,true), copies=[];
  for(const [src,record] of Object.entries(report.sources)) {
    const current=await imageRecord(root,src);
    if(current.sha256!==record.sourceSha256) throw new Error(`Source changed after preparation: ${src}`);
    const output=record.output;socialAssetPath(root,output);
    const bytes=await readFile(path.join(build,output)), metadata=await sharp(bytes).metadata();
    const actual={sha256:sha256(bytes),bytes:bytes.length,width:metadata.width,height:metadata.height,format:metadata.format,mime:'image/png'};
    if(!equalImage(actual,record) || !equalImage(actual,report.assets[output]||{}) || !output.includes(`.${actual.sha256.slice(0,24)}.png`)) throw new Error(`Prepared social image is corrupt: ${output}`);
    const existing=retained.assets[output];
    if(existing && !equalImage(actual,existing)) throw new Error(`Refusing to overwrite immutable social image: ${output}`);
    if(!existing) {
      let onDisk;try {onDisk=await readFile(socialAssetPath(root,output));}catch(error){if(error.code!=='ENOENT')throw error;}
      if(onDisk && sha256(onDisk)!==actual.sha256) throw new Error(`Untracked social filename collision: ${output}`);
      copies.push({output,bytes});
    }
  }
  for(const item of copies) {const target=socialAssetPath(root,item.output);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,item.bytes);}
  const manifest={version:1,recipe,sources:report.sources,assets:Object.fromEntries(Object.entries({...retained.assets,...report.assets}).sort())};
  const target=path.join(root,socialManifestPath), serialized=JSON.stringify(manifest,null,2)+'\n';
  let prior;try{prior=await readFile(target,'utf8');}catch(error){if(error.code!=='ENOENT')throw error;}
  if(prior!==serialized) {await writeFile(target+'.tmp',serialized);await rename(target+'.tmp',target);}
  return {sources:Object.keys(manifest.sources).length,addedAssets:copies.length,retainedAssets:Object.keys(manifest.assets).length};
}
export async function checkBuiltSocial(root,build) {
  await checkArtwork(root);
  await checkRetainedSocial(root);
  const retained=await readRetained(root), report=JSON.parse(await readFile(path.join(build,buildManifestName),'utf8'));
  if(report.version!==1 || report.recipe!==recipe || report.preparation!==false || !report.pages?.length) throw new Error('Expected a verified production social-image build report');
  checkBuildInventory(report);
  const files=await htmlFiles(build), observed=[];
  for(const file of files) {
    const html=await readFile(file,'utf8');
    if(metaTags(html,'og:image').length || metaTags(html,'twitter:image').length) observed.push(path.relative(build,file).split(path.sep).join('/'));
  }
  if(JSON.stringify(observed.sort())!==JSON.stringify(report.pages.map(p=>p.file).sort())) throw new Error('Rendered social page inventory differs from the build report');
  for(const [src,record] of Object.entries(report.sources)) {
    const accepted=retained.sources[src];
    if(!accepted || record.sourceSha256!==accepted.sourceSha256 || record.output!==accepted.output || !equalImage(record,retained.assets[record.output]||{})) throw new Error(`Unapproved built social source: ${src}`);
  }
  // Historical URLs must survive unrelated releases as well as current page references.
  for(const [src,record] of Object.entries(retained.assets)) {
    socialAssetPath(root,src);
    const bytes=await readFile(path.join(build,src)), meta=await sharp(bytes).metadata();
    const actual={sha256:sha256(bytes),width:meta.width,height:meta.height,format:meta.format,bytes:bytes.length};
    if(!equalImage(actual,record) || !equalImage(actual,retained.assets[src]||{})) throw new Error(`Built social image missing or corrupt: ${src}`);
  }
  for(const page of report.pages) {
    if(page.file.includes('..') || path.isAbsolute(page.file)) throw new Error('Invalid report page path');
    const html=await readFile(path.join(build,page.file),'utf8'), source=report.sources[page.source];
    if(!source || source.output!==page.output) throw new Error(`Built page source disagrees: ${page.file}`);
    for(const [key,value] of [['og:image',new URL(page.output,site).href],['twitter:image',new URL(page.output,site).href],['og:image:width',String(source.width)],['og:image:height',String(source.height)],['og:image:type',source.mime]]) {
      const tags=metaTags(html,key);
      if(tags.length!==1 || attributes(tags[0][0]).content!==value) throw new Error(`Built ${key} differs: ${page.file}`);
    }
  }
  return {pages:report.pages.length,sources:Object.keys(report.sources).length,assets:Object.keys(report.assets).length};
}
export function socialImagesIntegration() {
  let root;
  return {name:'content-versioned-social-images',hooks:{
    'astro:config:done':({config})=>{root=config.root;},
    'astro:build:done':async({dir,logger})=>{
      const {fileURLToPath}=await import('node:url');
      const result=await processSocialBuild({root:fileURLToPath(root),build:fileURLToPath(dir),prepare:process.env.TM_SOCIAL_PREPARE==='1'});
      logger.info(`${result.pages} pages use ${result.sources} verified versioned social images${result.preparation?' (preparation only)':''}.`);
    }
  }};
}
