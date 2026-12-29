import type { BattleOrder, CampaignMode } from './battleFinder.ts';
import { beyondCampaign } from './courses.ts';
import { starter, type Group, type Game } from './directory.ts';
import type { Step } from '../../scripts/academyJourney.ts';

export type Selection = { keys: string[]; label: string; route: (key: string) => string; filtered?: boolean };
export type Target = { key: string; hash: string; label: string; earlier?: boolean };
export type Plan = {
  position: string;
  step: Step;
  next: Target;
  end?: { title: string; other: Target };
};

const related: Record<string, string[]> = {
  'path-first-10': ['path-summons', 'path-indomitus'],
  'path-summons': ['path-thousand-sons', 'skill-summons'],
  'path-thousand-sons': ['path-saim-hann-mirror', 'path-neuro'],
  'path-overwatch': ['skill-overwatch', 'path-indomitus-mirror'],
  'path-guild-raid': ['path-admech', 'path-laviscus'],
  'path-guild-war': ['path-war-attack', 'path-war-defend'],
  'path-war-attack': ['path-war-defend', 'path-guild-war'],
  'path-war-defend': ['path-war-attack', 'path-guild-war'],
  'path-last-stand': ['path-survival', 'skill-survival'],
  'path-survival': ['path-last-stand', 'skill-survival'],
  'skill-overwatch': ['path-overwatch', 'skill-positioning'],
  'skill-positioning': ['path-galatian', 'path-guild-raid'],
  'skill-summons': ['path-thousand-sons', 'path-saim-hann-mirror'],
  'skill-targeting': ['path-plagueburst-crawler', 'path-indomitus'],
  'skill-turn-order': ['path-thousand-sons', 'path-guild-raid'],
  'skill-survival': ['path-last-stand', 'path-survival'],
  'skill-counterplay': ['path-war-attack', 'path-war-defend'],
  'skill-synergy': ['path-guild-raid', 'path-war-defend'],
  fun: [starter, 'path-summons'],
};

function name(group: Group) {
  if (group.id === 'path-last-stand') return 'Last Stand';
  if (group.id === 'path-survival') return 'Survival tactics';
  if (group.id === 'skill-survival') return 'Survival skills';
  return group.parent === 'raids' ? 'Guild Raid · ' + group.label : group.label;
}

function groupMode(g: Group, guest: boolean, selection?: Selection): Step['step_mode'] {
  if (selection) return selection.filtered ? 'filtered' : 'search';
  if (guest) return 'guest';
  if (g.guide) return 'hero';
  if (g.id.startsWith('skill-')) return 'skill';
  return g.id.startsWith('set-') ? 'set' : 'course';
}

export function playLoop(
  rows: Map<string, Game>,
  groups: Map<string, Group>,
  order: BattleOrder,
  solved: (key: string) => boolean,
) {
  const paths = [...groups.values()].filter((g) => g.id.startsWith('path-'));

  function plan(g: Group, key: string, stage?: string, selection?: Selection): Plan {
    const row = rows.get(key)!;
    const path = g.id.startsWith('set-') ? groups.get(g.parent)! : g;
    const slug = path.id.slice(5);
    const campaign = path.parent === 'campaigns';
    const mode = stage?.split('-')[0] as CampaignMode;
    const battles = campaign && ['normal', 'elite', 'boss'].includes(mode) ? order(slug, mode) : [];
    const at = battles.findIndex((b) => b.stage === stage && b.key === key);
    const guest = !g.keys.includes(key);
    const keys = selection?.keys ?? (guest ? g.guest! : g.keys);
    const index = keys.indexOf(key);
    // Use exactly the sequence shown by the player. A campaign may switch
    // between path and set, and neighbouring numbers can share a lesson ID.
    const step: Step =
      at >= 0
        ? { topic_id: 'campaign-' + slug, step_mode: mode, step_number: battles[at].number }
        : {
            topic_id: selection && !selection.filtered ? 'search' : g.id,
            step_mode: groupMode(g, guest, selection),
            step_number: index + 1,
          };
    const title = selection?.label ?? (guest ? 'Featuring ' + g.label : name(path));
    let position = title + ' · ' + (index + 1) + ' of ' + keys.length;
    let endTitle = 'Keep playing';
    if (at >= 0) {
      const label = mode === 'boss' ? 'Boss' : mode === 'normal' ? 'Normal' : 'Elite';
      const battle = battles[at];
      position = g.label + ' · ' + label + ' ' + battle.number + ' of ' + battles.at(-1)!.number;
      endTitle = g.label + (mode === 'boss' ? ' · Final boss' : ' · Last ' + label + ' battle');
      const next = battles[at + 1];
      if (next) {
        const caption = mode === 'normal' ? g.label : mode === 'boss' ? 'Boss' : g.label + ' Elite';
        return {
          position,
          step,
          next: { key: next.key, hash: next.hash, label: caption + ' ' + next.number },
        };
      }
    } else {
      // Only the selected sequence determines the next game. Going back to a
      // search, guide or list is an independent navigation operation.
      const i = keys.findIndex((id, i) => i > index && !solved(id));
      if (i !== -1) {
        const next = keys[i];
        const subject = !selection && (g.guide || path.parent === 'machines') ? title : 'Game';
        const label =
          path.id === 'path-last-stand' && !selection
            ? 'Wave ' + (i + 1)
            : subject + ' ' + (i + 1) + ' of ' + keys.length;
        return {
          position,
          step,
          next: { key: next, hash: selection?.route(next) ?? g.id + '/' + next, label },
        };
      }
    }

    // Give two playable choices, even for a saved last game or a player who
    // entered halfway through a set. Never describe unseen games as solved.
    const choices: Target[] = [];
    const available = (id: string) => id !== key && !solved(id) && !choices.some((t) => t.key === id);
    function offer(id?: string, label?: string, candidates?: string[]) {
      const group = id && groups.get(id);
      if (!group || choices.length >= 2) return;
      const caption = label ?? name(group);
      if (choices.some((other) => other.label === caption || other.hash.startsWith(group.id + '/'))) return;
      const next = (candidates ?? group.keys).find(available);
      if (next) choices.push({ key: next, hash: group.id + '/' + next, label: caption });
    }
    function startCampaign(guide: string, difficulty: CampaignMode) {
      if (choices.length >= 2) return;
      // An Elite battle can reuse a Normal puzzle. Always start a new
      // difficulty or boss series at its first playable number.
      const next = order(guide, difficulty)[0];
      if (!next || next.key === key || choices.some((t) => t.key === next.key)) return;
      const label = groups.get('path-' + guide)!.label;
      const suffix =
        difficulty === 'boss' ? ' bosses' : (difficulty === 'elite' ? ' Elite ' : ' ') + next.number;
      choices.push({ key: next.key, hash: next.hash, label: label + suffix });
    }
    if (at >= 0) {
      if (mode !== 'elite') startCampaign(slug, 'elite');
      if (mode !== 'boss') startCampaign(slug, 'boss');
      const mirror = slug.endsWith('-mirror') ? slug.slice(0, -7) : slug + '-mirror';
      startCampaign(mirror, 'normal');
    } else {
      const earlier = keys.slice(0, index).find(available);
      if (earlier) {
        choices.push({
          key: earlier,
          earlier: true,
          hash: selection?.route(earlier) ?? g.id + '/' + earlier,
          label: selection ? 'Earlier matches' : title + ' · Game ' + (keys.indexOf(earlier) + 1),
        });
      } else {
        const count = keys.length + (keys.length === 1 ? ' game solved' : ' games solved');
        endTitle = selection ? 'All matches solved' : title + ' · ' + count;
      }
      if (selection) {
        if (!g.guide && !row.machine) offer('hero-' + row.primary[0]);
        offer(g.id, 'More ' + name(path));
      }
      if (g.guide) {
        if (guest) offer(g.id);
        else if (g.guest?.length) offer(g.id, 'Featuring ' + g.label, g.guest);
        // Prefer a short course this hero actually appears in. For example
        // Kariyan leads a game in the Laviscus team and one in Survival.
        for (const course of paths) {
          if (course.keys.some((k) => g.keys.includes(k))) offer(course.id);
        }
        if (g.keys.length) offer('skill-' + rows.get(g.keys[0])!.skill);
      }
      if (g.more) offer(g.more, 'More ' + g.label);
      if (campaign && g.more) startCampaign(slug, 'normal');
    }
    for (const id of related[path.id] ?? []) offer(id);
    if (path.parent === 'machines' || path.parent === 'raids') {
      const peers = paths.filter((p) => p.parent === path.parent);
      const n = peers.indexOf(path);
      for (let i = 1; i < peers.length; i++) offer(peers[(n + i) % peers.length].id);
    }
    if (campaign) {
      const hero = row.primary.find((id) => Object.hasOwn(beyondCampaign, id));
      if (hero) {
        const [course, target] = beyondCampaign[hero];
        const short = groups.get('path-' + course)!;
        offer(short.keys.includes(target) ? short.id : short.more, name(short), [target]);
      }
    }
    if (at >= 0) offer(path.more, 'More ' + g.label);
    for (const hero of [...row.primary, ...(row.support ?? [])]) {
      if (hero !== g.guide) offer('hero-' + hero);
    }
    offer('skill-' + row.skill);
    offer(starter);
    // Exhausted topics should still have a useful exit. Replaying is always
    // explicit, and the offered replay is never the board on screen.
    for (const other of [path, ...paths]) {
      if (choices.length >= 2) break;
      if (choices.some((c) => c.hash.startsWith(other.id + '/'))) continue;
      const replay = other.keys.find((id) => id !== key && !choices.some((t) => t.key === id));
      if (replay)
        choices.push({ key: replay, hash: other.id + '/' + replay, label: 'Replay ' + name(other) });
    }
    return { position, step, next: choices[0], end: { title: endTitle, other: choices[1] } };
  }
  return plan;
}
