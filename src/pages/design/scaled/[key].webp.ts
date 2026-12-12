import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { displaySizes, sourceFile, type DisplaySize } from '../../../lib/displayPreviews';

// Resolve the local catalog at build time. URLs never choose files or resize parameters.
export async function getStaticPaths() {
  return (await displaySizes()).map((size) => ({ params: { key: size.key }, props: { size } }));
}
export const GET: APIRoute = async ({ props }) => {
  const { source, width, quality } = props.size as DisplaySize;
  const data = await sharp(sourceFile(source))
    .resize({ width, withoutEnlargement: true })
    .webp({ quality, alphaQuality: 95, effort: 4 })
    .toBuffer();
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'image/webp' } });
};
