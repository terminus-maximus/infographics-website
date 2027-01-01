import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import retainedPreviews from './displayPreviews.retained.json';
import { discoveryGraphics } from '../data/graphics';
import { academyBanner, skillArt } from '../data/skillAcademy';
import { heroes } from './heroes.mjs';

// Additional display sizes only. Keep each selected source and the original guide intact.
const profiles = {
  portrait: { widths: [72, 108], quality: 87, sizes: '(max-width: 760px) 31px, 35px' },
  skill: { widths: [112, 168, 224, 336], quality: 87, sizes: '(max-width: 600px) 108px, 164px' },
  banner: { widths: [240, 352, 480], quality: 87, sizes: '(max-width: 800px) 176px, 240px' },
  event: { widths: [192, 384], quality: 87, sizes: '(max-width: 480px) 144px, 208px' },
  thumbnail: {
    widths: [288],
    quality: 86,
    sizes: '(max-width: 600px) calc(25vw - 5px), (max-width: 850px) 45vw, 360px',
  },
  figure: {
    widths: [448, 704],
    quality: 87,
    sizes: '(max-width: 760px) 60vw, (max-width: 1200px) 30vw, 380px',
  },
  scene: { widths: [720], quality: 76, sizes: '' },
};
type Profile = keyof typeof profiles;
export type DisplaySize = { key: string; source: string; width: number; quality: number };
type Preview = { originalWidth: number; sizes: DisplaySize[] };
const catalog = new Map<Profile, Set<string>>([
  ['portrait', new Set<string>(heroes.flatMap((h) => (h.portrait?.src ? [h.portrait.src] : [])))],
  ['thumbnail', new Set(discoveryGraphics.map((g) => g.thumbnail))],
  ['skill', new Set(Object.values(skillArt))],
  ['banner', new Set(Object.values(academyBanner))],
  ['event', new Set(['heroes/tarvakh', 'heroes/reszan', 'heroes/farsight', 'machines/biovore']
    .map(name => `/design/${name}.webp`))],
  [
    'figure',
    new Set(
      ['bellator', 'snot', 'magnus', 'titus', 'cawl', 'anuphet', 'tank', 'lysander', 'reszan-hre', 'heroes/archimatos', 'heroes/grimaldus', 'heroes/reszan'].map(
        (name) => `/design/${name}.webp`,
      ),
    ),
  ],
  [
    'scene',
    new Set(
      ['hall', 'ork', 'chaos', 'stars', 'meridian', 'green', 'city', 'ruins', 'worlds/perimeter', 'worlds/chapel'].map(
        (name) => `/design/${name}.webp`,
      ),
    ),
  ],
]);
const cache = new Map<string, Promise<Preview>>();
export const sourceFile = (source: string) => {
  if (!/^\/(design|images)\//.test(source) || source.includes('..') || source.includes('\\')) {
    throw new Error(`Expected local artwork, received ${source}`);
  }
  return join(process.cwd(), 'public', source);
};
function preview(profile: Profile, source: string): Promise<Preview> {
  const id = profile + ':' + source;
  if (!cache.has(id)) {
    cache.set(
      id,
      (async () => {
        const bytes = await readFile(sourceFile(source));
        const { width, pages } = await sharp(bytes).metadata();
        if (!width || (pages && pages > 1)) return { originalWidth: 0, sizes: [] };
        const { widths, quality } = profiles[profile];
        const hash = createHash('sha256')
          .update('display-v1:' + quality + ':')
          .update(bytes)
          .digest('hex')
          .slice(0, 20);
        return {
          originalWidth: width,
          sizes: widths
            .filter((size) => size < width)
            .map((size) => ({
              source,
              width: size,
              quality,
              key: `${hash}-${size}`,
            })),
        };
      })(),
    );
  }
  return cache.get(id)!;
}
function url(size: DisplaySize) {
  // Astro dev routes generated previews through [key].webp.ts with trailingSlash: 'always'.
  // Retained public files and the static build serve the .webp file directly.
  const endpoint = import.meta.env?.DEV && !Object.hasOwn(retainedPreviews, size.key);
  return `/design/scaled/${size.key}.webp${endpoint ? '/' : ''}`;
}
export async function displaySources(profile: Exclude<Profile, 'scene'>, source: string) {
  if (!catalog.get(profile)?.has(source) || !/\.webp$/i.test(source)) return {};
  const { originalWidth, sizes } = await preview(profile, source);
  if (!sizes.length) return {};
  const candidates = sizes.map((size) => `${url(size)} ${size.width}w`);
  return {
    srcset: [...candidates, `${source} ${originalWidth}w`].join(', '),
    sizes: profiles[profile].sizes,
  };
}
export async function tileScene(source: string) {
  if (!catalog.get('scene')!.has(source)) return source;
  const [size] = (await preview('scene', source)).sizes;
  return size ? url(size) : source;
}
export async function displaySizes() {
  // Some encoders produce slightly different bytes for the same source and recipe.
  // Reuse the reviewed public file only for that key. Changed sources get new keys.
  const retained = new Map(Object.entries(retainedPreviews));
  const all = new Map<string, DisplaySize>();
  for (const [profile, sources] of catalog) {
    for (const source of sources) {
      if (!/\.webp$/i.test(source)) continue;
      for (const size of (await preview(profile, source)).sizes) {
        const expected = retained.get(size.key);
        if (expected === undefined) {
          all.set(size.key, size);
          continue;
        }
        const bytes = await readFile(sourceFile(url(size)));
        if (createHash('sha256').update(bytes).digest('hex') !== expected) {
          throw new Error(`Retained display preview differs from the approved file: ${url(size)}`);
        }
      }
    }
  }
  return Array.from(all.values());
}
