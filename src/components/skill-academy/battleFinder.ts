type GuideOption = Pick<HTMLOptionElement, 'value' | 'text' | 'dataset'>;
type InPath = (guide: string, key: string) => boolean;
export type CampaignMode = 'normal' | 'elite' | 'boss';
export type BattleStep = { key: string; hash: string; stage: string; number: number };
export type BattleOrder = (slug: string, mode: CampaignMode) => BattleStep[];

export const campaignAliases: Record<string, string[]> = {
  indomitus: ['indom'],
  'indomitus-mirror': ['indommirror', 'indomm', 'im'],
  'fall-of-cadia': ['foc'],
  'fall-of-cadia-mirror': ['focm', 'focmirror'],
  octarius: ['oct'],
  'octarius-mirror': ['octm', 'octmirror'],
  'saim-hann': ['sh'],
  'saim-hann-mirror': ['shm', 'shmirror'],
};

// A typed battle name and the three selects use the same source, including
// the stage suffix that lets players get back to the original guide card.
export function battleShortcuts(options: GuideOption[], inPath: InPath) {
  const guides = new Map<string, GuideOption>();
  for (const option of options) {
    guides.set(option.value.replaceAll('-', ''), option);
    for (const name of campaignAliases[option.value] ?? []) guides.set(name, option);
  }
  const href = (slug: string, key: string, difficulty: string, n: number | string) =>
    '#' + (inPath(slug, key) ? 'path-' : 'set-') + slug + '/' + key + '/' + difficulty + '-' + n;
  // A recommendation may occur at several battle numbers. Keep each position
  // and its exact guide URL even when adjacent boards have the same key.
  const order: BattleOrder = (slug, mode) => {
    const guide = guides.get(slug.replaceAll('-', ''));
    if (!guide || guide.value !== slug) return [];
    const entries = mode === 'boss' ? guide.dataset.bosses : guide.dataset[mode];
    return (entries ?? '').split(',').flatMap((item, i) => {
      if (!item) return [];
      const [id, key] = mode === 'boss' ? item.split(':') : [String(i + 1), item.replace(/^\*/, '')];
      return [{ key, stage: mode + '-' + id, number: i + 1, hash: href(slug, key, mode, id).slice(1) }];
    });
  };
  function findBattle(normalized: string) {
    const match = /^([a-z]+?)(normal|elite|e)?(?:stage|battle)?([1-9][0-9]?)$/.exec(normalized);
    if (!match) return;
    const [, name, mode, number] = match;
    const guide = guides.get(name);
    if (!guide) return;
    const difficulty = mode === 'elite' || mode === 'e' ? 'elite' : 'normal';
    const n = Number(number);
    const key = guide.dataset[difficulty]?.split(',')[n - 1]?.replace(/^\*/, '');
    // Explicit campaign and number with no playable stage. Suppress incidental
    // digit matches in other stages and ability names.
    if (!key) return null;
    const label = guide.text + ' · ' + (difficulty === 'elite' ? 'Elite ' : 'Normal ') + n;
    return { key, label, href: href(guide.value, key, difficulty, n) };
  }
  return { href, findBattle, order };
}

// Reuse the search index for the labels. Do not download a practice board
// just to display a recommendation.
export function battleFinder(root: HTMLElement, title: (id: string) => string, inPath: InPath) {
  const finder = root.querySelector<HTMLElement>('[data-battle-finder]')!;
  const campaign = finder.querySelector<HTMLSelectElement>('[data-find-campaign]')!;
  const mode = finder.querySelector<HTMLSelectElement>('[data-find-mode]')!;
  const battle = finder.querySelector<HTMLSelectElement>('[data-find-number]')!;
  const play = finder.querySelector<HTMLAnchorElement>('[data-find-result]')!;
  const { href, findBattle, order } = battleShortcuts(Array.from(campaign.options), inPath);
  let keys: string[] = [];
  function selectBattle() {
    const n = Number(battle.value);
    const key = keys[n - 1].replace(/^\*/, '');
    const guide = campaign.value;
    play.href = href(guide, key, mode.value, n);
    play.textContent = mode.selectedOptions[0].text + ' ' + n + ' · ' + title(key);
  }
  function selectMode() {
    const previous = battle.value;
    keys = campaign.selectedOptions[0].dataset[mode.value]!.split(',');
    const choices = keys.flatMap((key, i) =>
      key ? [new Option(i + 1 + (key.startsWith('*') ? ' ★' : ''), String(i + 1))] : [],
    );
    battle.replaceChildren(...choices);
    // Start with the first difficult battle, then keep a number the player
    // actually picked if it also exists in the new campaign or mode.
    if (previous && keys[Number(previous) - 1]) battle.value = previous;
    else if (keys.some((k) => k.startsWith('*')))
      battle.value = String(keys.findIndex((k) => k.startsWith('*')) + 1);
    selectBattle();
  }
  campaign.onchange = mode.onchange = selectMode;
  battle.onchange = selectBattle;
  selectMode();
  return { findBattle, order };
}
