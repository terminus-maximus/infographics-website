import reference from '../data/heroes/reference.json' with { type: 'json' };
import machineReference from '../data/incursion/machine-reference.json' with { type: 'json' };
import portraits from '../data/heroes/round-portraits.json' with { type: 'json' };
import relics from '../data/heroes/relics.json' with { type: 'json' };
import profiles from '../data/updates/profile-additions.json' with { type: 'json' };
import obael from '../data/updates/obael-reference.json' with { type: 'json' };
import grimaldus from '../data/updates/grimaldus-reference.json' with { type: 'json' };
import reszan from '../data/updates/reszan-reference.json' with { type: 'json' };
import crusade from '../data/news/update145-relics.json' with { type: 'json' };
import { relicDescription } from './hero-reference.mjs';
import research from '../data/heroes/research.json' with { type: 'json' };
import { assert, MODES } from './hero-scoring.mjs';

assert(reference.snapshot.app_version === machineReference.snapshot.app_version, 'Game update profile version mismatch');
export const supplementalHeroReferences = [obael, grimaldus, reszan];

// The three Season 3 items supplement the existing catalog until its next refresh.
const crusadeRelics = crusade.relics.map(item => ({
  ...item, hero_ids: [item.hero_id], description: relicDescription(item, item.rank),
}));
const allRelics = [...relics.relics, ...crusadeRelics];
assert(new Set(allRelics.map(item => item.id)).size === allRelics.length, 'Duplicate Crusade relic');
export const relicsForHero = id => allRelics.filter(item => item.hero_ids.includes(id));
const pending = Object.fromEntries(MODES.map(mode => [mode, null]));
/** Additions are separate from the frozen scoring release until they are assessed. */
export const updateHeroes = profiles.heroes.map(profile => {
  const supplement = supplementalHeroReferences.find(hero => hero.unit_id === profile.unit_id);
  const ref = supplement ?? reference.heroes.find(hero => hero.unit_id === profile.unit_id);
  assert(ref && profile.summary.trim(), `Missing game update hero: ${profile.unit_id}`);
  const reviewedOn = profile.reviewed_on ?? profiles.reviewed_on;
  return {...ref, game_version:supplement?.game_version ?? reference.snapshot.app_version,
    round_portrait:supplement?.round_portrait ?? portraits[ref.unit_id],
    relics:relicsForHero(ref.unit_id), unlock:profile.unlock,
    slug:profile.slug, availability_status:profile.unlock ? 'game_version_1_45' : 'game_version_1_44', updated_on:reviewedOn,
    overall:{unit_id:ref.unit_id,name:ref.name,...pending,equal_weight_average:null,final_score:null,
      guide_bonus:0,rank:null,status:'pending',missing_modes:MODES,guide_categories:[],guides:[]},
    assessments:Object.fromEntries(MODES.map(mode => [mode,{recommended_score:null,display_score:null,
      kit_estimate:profile.kit_estimates?.[mode],
      short_justification:profile.mode_explanations?.[mode] ?? 'Assessment pending.',score_status:'pending',last_updated:reviewedOn}])),
    guides:research.relationships[ref.unit_id] ?? []};
});
export const updateHeroSummaries = Object.fromEntries(profiles.heroes.map(hero => [hero.unit_id,{tone:'pending',text:hero.summary}]));
export const updateMachines = profiles.machines.map(profile => {
  const ref = machineReference.machines.find(machine => machine.unit_id === profile.unit_id);
  assert(ref, `Missing game update machine: ${profile.unit_id}`);
  return {...ref,...profile,game_version:machineReference.snapshot.app_version,rating_updated_on:profiles.reviewed_on};
});
