import ranks from '../data/campaigns/ranks.json';
import { eventCharacters } from './campaign-events';
import { heroById } from './heroes.mjs';
import profileIcons from '../data/heroes/profile-icons.json';
import type { CampaignEventGuide } from '../data/campaign-events/types';
import type { ResearchBuild } from '../data/campaign-events/research-types';

export function rankDisplay(value: string | number | null) {
  const raw = String(value ?? '');
  const expanded = raw.replace(/^D(?=\d)/, 'Diamond').replace(/^A(?=\d)/, 'Adamantine').replace(/^G(?=\d)/, 'Gold').replace(/^S(?=\d)/, 'Silver').replace(/^B(?=\d)/, 'Bronze').replace(/\s/g, '');
  const rank = (ranks.ranks as Record<string, { name: string; badge: string }>)[expanded];
  return { label: raw || '—', name: rank?.name || raw || 'Not recorded', src: rank ? `/images/ranks/${rank.badge}` : null };
}
export function abilityIcon(heroId: string, kind: 'Active' | 'Passive') {
  // New roster portraits may be PNGs outside the legacy /heroes/ alias library.
  if (!eventCharacters[heroId].portrait.startsWith('/images/heroes/')) {
    const ability = heroById.get(heroId)?.abilities.find(ability => ability.kind === kind.toLowerCase());
    const icon = ability && (profileIcons.abilities as Record<string, { src: string }>)[ability.id];
    if (icon) return icon.src;
    throw new Error(`Missing ${kind} ability icon for ${heroId}`);
  }
  return eventCharacters[heroId].portrait.replace('/heroes/', '/abilities/').replace('.webp', `-${kind}.webp`);
}
export const buildLabel = (build: ResearchBuild) => build.kind === 'recommendation' ? 'Community recommendation' : build.kind === 'player_report' ? 'Player report' : 'Replay';
export const environmentLabel = (build: ResearchBuild) => build.environmentKind === 'qa' ? 'QA footage' : build.environmentKind === 'test_server' ? 'Test server' : null;
export const buildAction = (build: ResearchBuild) => build.kind === 'clear' ? 'Watch replay' : build.kind === 'recommendation' ? 'View recommendation' : 'Read player report';

// A replay can be the main build or an alternate. Only earlier battles need their own stat block.
export function eventBuilds(guide: CampaignEventGuide) {
  const { builds, lowestSeen, e30Teams, previousLowestSeenRecordIds } = guide.research;
  const benchmark = builds.find(build => lowestSeen.recordIds.includes(build.id));
  const previousIds = new Set(previousLowestSeenRecordIds);
  const teamIds = new Set(e30Teams.flatMap(team => team.recordIds));
  const alternatives = builds.filter(build => teamIds.has(build.id) && !lowestSeen.recordIds.includes(build.id))
    .sort((a, b) => Number(previousIds.has(b.id)) - Number(previousIds.has(a.id)));
  // Keep the incomplete six-hero recommendation separate from eligible five-hero teams.
  alternatives.push(...builds.filter(build => build.recommendation?.supportPool));
  const replays = guide.stageRules.flatMap(rule => builds
    .filter(build => build.kind === 'clear' && build.stageId === rule.stageId)
    .sort((a, b) => Number(b === benchmark) - Number(a === benchmark))
    .map(build => ({ rule, build, teamTarget: build === benchmark ? 'lowest-seen' : teamIds.has(build.id) ? build.id : null })));
  return { benchmark, alternatives, previousIds, replays };
}

// Link the short roster name Nauseous to the name used in the battle tips.
export const eventHeroName = (id: string) =>
  id === 'deathRotbone' ? heroById.get(id)!.full_name : eventCharacters[id].name;

// Keep a shared support in the same row even when its partner changes.
// Substitutes fill empty slots in source order. A larger support pool retains every option.
export function orderedBuildHeroes(build: ResearchBuild, order: string[]) {
  const byId = new Map(build.heroes.map(hero => [hero.heroId, hero]));
  const substitutes = build.heroes.filter(hero => !order.includes(hero.heroId));
  const slots = order.map(id => byId.get(id) ?? substitutes.shift());
  return [...slots.filter(hero => hero !== undefined), ...substitutes];
}
