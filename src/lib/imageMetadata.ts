import sharp from 'sharp';
import path from 'node:path';
import variants from '../data/thumbnailVariants.json';
const dimensions = new Map<string, Promise<{width:number; height:number}>>();
export function thumbnailUrl(src: string) {
  return (variants as Record<string,{src:string}>)[src]?.src || src;
}
export function imageDimensions(src: string) {
  if (!src.startsWith('/images/') || src.includes('..')) throw new Error(`Expected a local image: ${src}`);
  if (!dimensions.has(src)) dimensions.set(src, sharp(path.join(process.cwd(),'public',src)).metadata().then(meta => {
    if (!meta.width || !meta.height) throw new Error(`Image dimensions missing: ${src}`);
    return {width:meta.width,height:meta.height};
  }));
  return dimensions.get(src)!;
}
