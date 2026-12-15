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

// Real battles with the required heroes and a relevant enemy or decision.
// These are practice destinations, not promises about any one creator’s strategy.
export const replayTargets = {
  'indomitus': 'normal:60',          // Warriors and space for Bellator’s summons.
  'indomitus-mirror': 'normal:30',   // Swarms and a Guardsman formation.
  'fall-of-cadia': 'elite:26',       // The trio against Guardsmen and Vox-casters.
  'fall-of-cadia-mirror': 'elite:27', // A Havoc’s Overwatch lane.
  'octarius': 'elite:24',            // Repair and target choice against Thoread.
  'octarius-mirror': 'elite:25',     // Five Boyz, Grots and a tank.
  'saim-hann': 'normal:60',          // Rubric Marines and a boss to focus on.
  'saim-hann-mirror': 'elite:39',    // Caoryn’s swap and follow-up shot at 13:02–13:11.
} as const satisfies Record<Guide, string>;
