// A guide and its Academy destination share only a small, public placement label.
// The originating guide is always taken from the same-site referrer.
export const siteOrigin = 'https://terminusmaximus.com';
const guides = /^\/campaigns\/((?:indomitus|fall-of-cadia|octarius|saim-hann)(?:-mirror)?)\/?$/;
export function campaignSource(path: string) {
  return guides.exec(path)?.[1] ?? (/^\/campaigns\/?$/.test(path) ? 'hub' : undefined);
}

export type Entry = {
  entry_campaign?: string;
  entry_placement: string;
  entry_target?: string;
};
const sources = ['entry', 'next', 'related', 'manual', 'quick', 'history', 'replay'] as const;
const modes = [
  'normal',
  'elite',
  'boss',
  'hero',
  'guest',
  'course',
  'set',
  'skill',
  'search',
  'filtered',
] as const;
export type StepSource = (typeof sources)[number];
export type Step = {
  topic_id: string;
  step_mode: (typeof modes)[number];
  step_number: number;
};
export function validStep(step: Step & { step_source: StepSource }) {
  const { topic_id: topic, step_mode: mode, step_source: source, step_number: n } = step;
  if (!sources.includes(source) || !modes.includes(mode) || !Number.isSafeInteger(n) || n < 1) return false;
  if (mode === 'normal' || mode === 'elite' || mode === 'boss') {
    return (
      topic.startsWith('campaign-') &&
      guides.test('/campaigns/' + topic.slice(9)) &&
      n <= (mode === 'normal' ? 75 : mode === 'elite' ? 40 : 5)
    );
  }
  return mode === 'search' ? topic === 'search' : /^(hero|path|set|skill)-[a-z0-9-]{1,74}$/.test(topic);
}

export function linkPlacement(link: HTMLAnchorElement, campaign: string) {
  if (link.dataset.ga4NavSection === 'search') return 'search';
  if (link.closest('[data-ga4-nav-location]')) {
    const section = link.dataset.ga4NavSection;
    if (section === 'heroes' || section === 'graphics')
      return (link.closest('.tm-drawer') ? 'drawer.' : 'header.') + section;
  }
  if (link.matches('.more-to-explore-card')) return 'more';
  if (campaign === 'hub') return 'directory';
  if (link.matches('.stage-practice')) {
    if (link.closest('[data-help-stage]')) return 'stage_help';
    if (link.closest('#investment-plan')) return 'investment';
    if (link.closest('.boss-card')) return 'boss';
    if (link.closest('.stage-card')) return 'difficult_stage';
  }
  if (link.matches('.tip-practice')) return 'strategy';
  if (link.matches('[data-continue-guide]')) return 'tip_next';
  if (link.matches('[data-academy-link]')) return 'battle_tip';
  if (link.matches('.academy-course')) return 'course';
  if (link.hash.startsWith('#hero-')) return 'hero';
  return 'unknown';
}

// Only the anchor's placement travels in the fragment. Use the existing
// destination to identify the battle, hero or lesson. Never log a URL.
export function describeEntry(campaign: string, marker: string, route: string): Entry {
  const [placement, section] = marker.split('.');
  const [group, key, stage] = route.split('/');
  const unknown = { entry_campaign: campaign, entry_placement: 'unknown' };
  const result = (target: string): Entry => ({
    entry_campaign: campaign,
    entry_placement: placement,
    entry_target: target,
  });
  if (!route) {
    if (/^(drawer|header)\.(heroes|graphics)$/.test(marker)) return result('menu-' + section);
    if (marker === 'more' || marker === 'search' || (campaign === 'hub' && marker === 'directory'))
      return result('home');
    return unknown;
  }
  if (campaign === 'hub' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(group)) return unknown;
  if (marker === 'hero' && group === route && group.startsWith('hero-')) return result(group);
  if (marker === 'battle_tip' && group === route) return result(group);
  if (marker === 'course' && route === 'path-' + campaign) return result(group);
  if (!key || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(key)) return unknown;
  if ((marker === 'strategy' || marker === 'tip_next') && route === 'path-' + campaign + '/' + key)
    return result(key);
  if (!['path-' + campaign, 'set-' + campaign].includes(group) || route !== group + '/' + key + '/' + stage)
    return unknown;
  if (marker === 'boss' && /^boss-[a-zA-Z0-9]{1,70}$/.test(stage)) return result(stage);
  if (
    ['stage_help', 'investment', 'difficult_stage'].includes(marker) &&
    /^(normal|elite)-[1-9]\d?$/.test(stage)
  )
    return result(stage);
  return unknown;
}

// Previous players ignore a trailing path segment. Preserve their complete
// group, key and battle number while two releases can coexist in caches.
export function taggedRoute(route: string, marker: string) {
  return (route ? route + '/' : '') + '~via=' + marker;
}
export function splitArrival(hash: string) {
  if (hash.startsWith('~via=')) return { route: '', marker: hash.slice(5) };
  const at = hash.indexOf('/~via=');
  return at < 0 ? { route: hash, marker: '' } : { route: hash.slice(0, at), marker: hash.slice(at + 6) };
}

export function arrival(
  referrer: string,
  hash: string,
  fresh: boolean,
  known: (route: string) => boolean,
): Entry {
  const other = { entry_placement: 'other' };
  if (!fresh || !referrer) return other;
  try {
    const url = new URL(referrer);
    const campaign = url.origin === siteOrigin && campaignSource(url.pathname);
    if (!campaign) return other;
    const { route, marker } = splitArrival(hash);
    // The catalogue is the authority, even if a hand-edited fragment looks like a valid slug.
    if (marker && (!route || known(route))) return describeEntry(campaign, marker, route);
    return { entry_campaign: campaign, entry_placement: 'unknown' };
  } catch {
    return other;
  }
}
