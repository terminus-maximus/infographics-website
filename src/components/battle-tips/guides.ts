import { saimHannMirror } from './saim-hann-mirror.ts';
import { saimHann } from './saim-hann.ts';
import { cadiaMirror } from './cadia-mirror.ts';
import { indomitus, indomitusMirror } from './indomitus.ts';
import { cadia } from './cadia.ts';
import { octarius, octariusMirror } from './octarius.ts';

// Evaluated on the server. Each guide embeds only its own positions.
export const guides = {
  'saim-hann-mirror': saimHannMirror,
  'saim-hann': saimHann,
  'fall-of-cadia-mirror': cadiaMirror,
  'fall-of-cadia': cadia,
  indomitus: indomitus,
  'indomitus-mirror': indomitusMirror,
  octarius: octarius,
  'octarius-mirror': octariusMirror,
};
export type Guide = keyof typeof guides;
