import portraits from './hero-art.json';

type Illustration = {
  scene: string;
  figure?: string;
  x?: number;
  y?: number;
  scale?: number;
  phone?: number;
  limit?: number;
};

const byUnit: Record<string, Illustration> = portraits;

// The stored focal point is a percentage of the actual cutout, independent of
// aspect ratio. Missing subjects keep their own portrait and a neutral setting.
export function heroArt(unitId: string) {
  const { scene, figure, x, y, scale, phone, limit } = byUnit[unitId] ?? { scene: 'stars' };
  const framing =
    x == null || y == null
      ? undefined
      : [
          `--art-x:${x}%`,
          `--art-y:${y}%`,
          `--art-h:${scale}%`,
          `--art-phone:${phone}%`,
          limit ? `--art-limit:${limit}px` : '',
        ].join(';');
  return { scene, figure, framing };
}
