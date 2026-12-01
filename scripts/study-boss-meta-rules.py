"""Offline, exception-free Boss Meta model comparison. Production inputs are read-only."""
import argparse
import calendar
import copy
import hashlib
import itertools
import json
import math
import sys
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path
from statistics import mean, median

SITE = Path(__file__).resolve().parents[1]
LIBRARY = SITE.parent / 'ReplayLibrary'
sys.path.insert(0, str(LIBRARY))
from src.boss_meta import master_records, raidman_records, qualifying, calculate


def read(path):
    return json.loads(Path(path).read_text())


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def weighted_median(values):
    ordered = sorted(values)
    half = sum(w for _, w in ordered) / 2
    total = 0
    for i, (value, weight) in enumerate(ordered):
        total += weight
        if math.isclose(total, half, rel_tol=1e-12) and i + 1 < len(ordered):
            return (value + ordered[i + 1][0]) / 2
        if total > half:
            return value
    return ordered[-1][0]


def rank(rows, policy, model, anchor, window=None):
    """No names or boss-specific branches. An explicit anchor prevents date drift."""
    weights = policy['stage_importance']
    days = model['window_days'] if window is None else window
    excluded = {r['video_id'] for r in policy['excluded_replays']}
    data = [r for r in rows if qualifying(r, policy) and r['video_id'] not in excluded
            and 0 <= (anchor-r['_day']).days and (days is None or (anchor-r['_day']).days <= days)]
    assert len({r['id'] for r in data}) == len(data)
    stages, groups, available = defaultdict(list), defaultdict(list), defaultdict(set)
    fresh = lambda r: 2 ** (-(anchor-r['_day']).days / model['half_life_days'])
    for r in data:
        stages[r['boss'], r['tier']].append(r)
        groups[r['boss'], r['identity']].append(r)
        available[r['boss']].add(r['tier'])
    baseline = {k: weighted_median([(r['damage'], fresh(r)) for r in rs])
                if model['method'] == 'supported' else median(r['damage'] for r in rs)
                for k, rs in stages.items()}
    teams = []
    for (boss, identity), rs in groups.items():
        head = rs[0]
        assert len({r['archetype'] for r in rs}) == 1
        tiers = []
        for tier in weights:
            cohort = [r for r in rs if r['tier'] == tier]
            if not cohort:
                continue
            effective = sum(fresh(r) for r in cohort)
            index = sum(r['damage'] / baseline[boss, tier] * fresh(r) for r in cohort) / effective
            reliability = effective / (effective + model.get('tier_prior', 2))
            tiers.append(dict(tier=tier, n=len(cohort), effective=effective, index=index,
                              reliability=reliability, baseline=baseline[boss, tier]))
        observed = sum(weights[t['tier']] for t in tiers)
        total = sum(weights[t] for t in available[boss])
        latest = max(r['_day'] for r in rs)
        if model['method'] == 'supported':
            score = 100 * sum(weights[t['tier']] * t['reliability'] * t['index'] for t in tiers) / total
        else:
            performance = sum(weights[t['tier']] * t['index'] for t in tiers) / observed
            coverage = (observed / total) ** policy['coverage_exponent']
            support = min(len(rs) / policy['support_cap'], 1) ** policy['support_exponent']
            stale = 2 ** (-max(0, (anchor-latest).days-policy['staleness_grace_days']) / policy['staleness_half_life_days'])
            score = 100 * performance * coverage * support * stale
        teams.append(dict(boss=boss, identity=identity, heroes=head['heroes'], mow=head['mow'],
            archetype=head['archetype'], score=score, n=len(rs), latest=str(latest),
            recent90=sum((anchor-r['_day']).days <= 90 for r in rs), effective=sum(fresh(r) for r in rs),
            youtube_n=sum(r['source'] == 'youtube' for r in rs), raidman_n=sum(r['source'] == 'raidman' for r in rs),
            stages=tiers, eligible=len(rs) >= policy['minimum_exact_team_replays'], window_days=days,
            replay_ids=[r['id'] for r in rs], fallback=False))
    return sorted(teams, key=lambda t: (t['boss'], -t['score'], t['identity']))


def representatives(teams, band):
    out = []
    for archetype in sorted({t['archetype'] for t in teams}):
        pool = sorted((t for t in teams if t['archetype'] == archetype), key=lambda t: (-t['score'], t['identity']))
        leader = pool[0]
        near = [t for t in pool if t['score'] >= leader['score'] * (1-band)]
        # A zero band means numerical ranking, with a deterministic identity tie-break.
        chosen = sorted(near, key=lambda t: (-date.fromisoformat(t['latest']).toordinal(), -t['score'], t['identity']))[0] if band else leader
        out.append(chosen)
    return sorted(out, key=lambda t: (-t['score'], t['identity']))


def select(teams, model, alternate_rule='archetype', fixed_meta=None):
    eligible = [t for t in teams if t['eligible'] and t['archetype'] != 'Unclassified']
    reps = representatives(eligible, model['close_score_band'])
    meta = fixed_meta or (reps[0] if reps else None)
    if meta is None:
        return dict(META=None, ALTERNATE=None)
    if alternate_rule == 'archetype':
        alternate = next((t for t in reps if t['archetype'] != meta['archetype']), None)
    else:
        alternate = next((t for t in sorted(eligible, key=lambda t: (-t['score'], t['identity']))
                          if set(t['heroes']) != set(meta['heroes'])), None)
    return dict(META=meta, ALTERNATE=alternate)


def run(rows, policy, model, anchor, bosses, alternate_rule='archetype'):
    teams = rank(rows, policy, model, anchor)
    picks = {b: select([t for t in teams if t['boss'] == b], model, alternate_rule) for b in bosses}
    fallbacks = []
    if model['window_days'] is not None and model['window_days'] < 365:
        missing = [b for b, slots in picks.items() if any(t is None for t in slots.values())]
        if missing:
            extended = rank([r for r in rows if r['boss'] in missing], policy, model, anchor, window=365)
            for boss in missing:
                current = picks[boss]
                candidates = select([t for t in extended if t['boss'] == boss], model, alternate_rule, current['META'])
                for slot in current:
                    if current[slot] is None and candidates[slot] is not None:
                        current[slot] = dict(candidates[slot], fallback=True)
                        fallbacks.append(dict(boss=boss, slot=slot))
    uncertain = []
    for boss, slots in picks.items():
        threshold = (slots['ALTERNATE'] or slots['META'] or {}).get('score', float('inf'))
        uncertain.extend(compact(t) for t in teams if t['boss'] == boss and t['eligible']
                         and t['archetype'] == 'Unclassified' and t['score'] >= threshold)
    return dict(teams=teams, picks=picks, fallbacks=fallbacks, uncertainty=uncertain)


def identities(picks):
    return {f'{b}|{s}': t['identity'] if t else None for b, slots in picks.items() for s, t in slots.items()}


def compact(team):
    return None if team is None else {k: v for k, v in team.items() if k != 'replay_ids'}


def package(result):
    return dict(picks={b: {s: compact(t) for s, t in slots.items()} for b, slots in result['picks'].items()},
                fallbacks=result['fallbacks'], uncertainty=result['uncertainty'],
                ranked_contenders={b: [compact(t) for t in result['teams'] if t['boss'] == b and t['eligible']][:10]
                                   for b in result['picks']})


def holdout(rows, policy, models, cutoffs, bosses):
    """Descriptive out-of-time pair ordering on the same pairs for all models."""
    cells, availability = [], []
    for cutoff_text in cutoffs:
        cutoff = date.fromisoformat(cutoff_text)
        next_start = cutoff + timedelta(days=1)
        end = next_start.replace(day=calendar.monthrange(next_start.year, next_start.month)[1])
        train = [r for r in rows if r['_day'] <= cutoff]
        future = [r for r in rows if cutoff < r['_day'] <= end]
        fits = {m['id']: run(train, policy, m, cutoff, bosses) for m in models}
        ranked = {k: {(t['boss'], t['identity']): t for t in v['teams'] if t['eligible'] and t['archetype'] != 'Unclassified'}
                  for k, v in fits.items()}
        common = set.intersection(*(set(v) for v in ranked.values()))
        groups, baselines = defaultdict(list), defaultdict(list)
        for r in future:
            groups[r['boss'], r['identity'], r['tier']].append(r['damage'])
            baselines[r['boss'], r['tier']].append(r['damage'])
        baselines = {k: median(v) for k, v in baselines.items()}
        for boss in bosses:
            ids = sorted(identity for b, identity in common if b == boss)
            outcomes = {m['id']: [] for m in models}
            pair_count = 0
            for left, right in itertools.combinations(ids, 2):
                tiers = [tier for tier in policy['stage_importance']
                         if len(groups[boss, left, tier]) >= 2 and len(groups[boss, right, tier]) >= 2]
                if not tiers:
                    continue
                def performance(identity):
                    return sum(policy['stage_importance'][t] * mean(groups[boss, identity, t]) / baselines[boss, t]
                               for t in tiers) / sum(policy['stage_importance'][t] for t in tiers)
                difference = performance(left)-performance(right)
                if math.isclose(difference, 0, abs_tol=1e-9):
                    continue
                pair_count += 1
                for m in models:
                    pred = ranked[m['id']][boss, left]['score']-ranked[m['id']][boss, right]['score']
                    outcomes[m['id']].append(.5 if math.isclose(pred, 0, abs_tol=1e-9) else float(pred*difference > 0))
            if pair_count:
                cells.append(dict(cutoff=cutoff_text, boss=boss, pairs=pair_count,
                                  accuracy={k: mean(v) for k, v in outcomes.items()}))
        for name, fit in fits.items():
            chosen = [t for slots in fit['picks'].values() for t in slots.values() if t]
            observed = [t for t in chosen if sum(len(groups[t['boss'], t['identity'], tier])
                        for tier in policy['stage_importance']) >= 2]
            availability.append(dict(cutoff=cutoff_text, model=name, selected=len(chosen),
                                     observed_next_month=len(observed)))
    return dict(cells=cells, pairs=sum(c['pairs'] for c in cells), boss_months=len(cells),
                bosses=sorted({c['boss'] for c in cells}),
                accuracy={m['id']: mean(c['accuracy'][m['id']] for c in cells) if cells else None for m in models},
                selected_team_followup=availability,
                caveat='Archive-based, descriptive pair ordering; repeated teams/pairs are correlated. Upload dates differ from battle dates. Missing future recordings are not losses. Maps and investment are not adjusted. This does not prove a best current team or justify fitting to named preferences.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=SITE/'docs/research/boss-meta-2026-11-30/rules-study')
    parser.add_argument('--overwrite', action='store_true')
    args = parser.parse_args()
    output = args.output.resolve()
    if (output/'results.json').exists() and not args.overwrite:
        parser.error('Existing results; use a new directory or --overwrite')
    audit = read(output.parent/'analysis.json')
    protected = audit['provenance']['input_sha256']
    frozen_path = output/'frozen-inputs.json'
    frozen = read(frozen_path)['inputs'] if frozen_path.exists() else {}
    saved = lambda p: Path(frozen.get(str(p), {}).get('path', p))
    assert all(sha(saved(p)) == value for p, value in protected.items()), 'Frozen source inputs have changed'
    design = read(output/'design.json')
    policy = read(saved(SITE/'src/data/boss-meta-policy.json'))
    raw = master_records(saved(LIBRARY/'data/replays_master.csv')) + raidman_records(read(saved(LIBRARY/'data/raidman/replays.json')))
    anchor = date.fromisoformat(audit['review_date'])
    excluded = {r['video_id'] for r in policy['excluded_replays']}
    rows = [dict(r, _day=date.fromisoformat(r['date'])) for r in raw if qualifying(r, policy) and r['video_id'] not in excluded]
    assert len(rows) == audit['counts']['ranking']
    bosses = sorted({r['boss'] for r in rows})
    models = design['primary_models']
    results = {m['id']: run(rows, policy, m, anchor, bosses) for m in models}
    # Verify the control against the actual shared production calculator, not a hand-picked result.
    clean = copy.deepcopy(policy)
    clean.update(manual_overrides=[], same_archetype_alternate_exceptions=[])
    control = calculate(raw, clean)
    assert identities(results['general_control']['picks']) == identities(control['picks'])
    actual_scores = {(t['boss'], t['identity']): t['score'] for t in control['teams']}
    assert all(math.isclose(t['score'], actual_scores[t['boss'], t['identity']], rel_tol=1e-12)
               for t in results['general_control']['teams'])
    print('Control reproduces the exception-free production calculator.', flush=True)
    primary = models[-1]
    variants = {}
    for key, values in design['diagnostics']['supported_sensitivity'].items():
        for value in values:
            cfg = dict(primary, **{key: value})
            variants[f'{key}_{value}'] = dict(config=cfg, **package(run(rows, policy, cfg, anchor, bosses)))
    for source in ['youtube', 'raidman']:
        variants[f'{source}_only'] = package(run([r for r in rows if r['source'] == source], policy, primary, anchor, bosses))
    overlap = {r['raidman'] for r in audit['possible_cross_platform_overlap']}
    variants['omit_possible_overlap'] = package(run([r for r in rows if r['id'] not in overlap], policy, primary, anchor, bosses))
    variants['age_30_days'] = package(run(rows, policy, primary, anchor+timedelta(days=30), bosses))
    alternate = {m['id']: package(run(rows, policy, m, anchor, bosses, 'different_heroes')) for m in models}
    temporal = holdout(rows, policy, models, design['diagnostics']['rolling_holdout_cutoffs'], bosses)
    print(f"Temporal check: {temporal['pairs']} pairs over {temporal['boss_months']} boss-month cells.", flush=True)
    loo = {}
    for boss in bosses:
        pool = [r for r in rows if r['boss'] == boss]
        expected = identities(results[primary['id']]['picks'])
        outcomes = {s: Counter() for s in ['META', 'ALTERNATE']}
        # Only records inside the 365-day fallback horizon can influence this model.
        trials = [r for r in pool if (anchor-r['_day']).days <= 365]
        for row in trials:
            fit = run([r for r in pool if r['id'] != row['id']], policy, primary, anchor, [boss])
            for slot, t in fit['picks'][boss].items():
                outcomes[slot][t['identity'] if t else 'NO_ELIGIBLE_TEAM'] += 1
        loo[boss] = dict(trials=len(trials), unchanged={s: outcomes[s][expected[f'{boss}|{s}'] or 'NO_ELIGIBLE_TEAM'] for s in outcomes},
                         outcomes={s: dict(c) for s, c in outcomes.items()})
        print(f'{boss}: {len(trials)} removal checks.', flush=True)
    assert all(sha(saved(p)) == value for p, value in protected.items()), 'Protected inputs changed during study'
    live = read(saved(SITE/'src/data/BossMeta_Scoring.json'))
    payload = dict(date=str(anchor), design=design, provenance=dict(design_sha256=sha(output/'design.json'),
        script_sha256=sha(__file__), analysis_sha256=sha(output.parent/'analysis.json'), protected_inputs=protected,
        production_unchanged=True), counts=audit['counts'],
        live_picks={b: {s: compact(t) for s, t in slots.items()} for b, slots in live['picks'].items()},
        models={k: package(v) for k, v in results.items()}, alternate_comparison=alternate,
        sensitivity=variants, temporal=temporal, single_replay_removal=loo,
        records_by_boss={b: len([r for r in rows if r['boss'] == b]) for b in bosses})
    (output/'results.json').write_text(json.dumps(payload, ensure_ascii=False, indent=2, allow_nan=False)+'\n')
    for name, result in results.items():
        print('\n'+name)
        for boss, slots in result['picks'].items():
            print(boss, ' / '.join(s+': '+(','.join(t['heroes'])+'; '+t['mow']+f" ({t['score']:.2f}, n={t['n']}, recent={t['recent90']})" if t else 'NONE') for s, t in slots.items()))
    print('Saved', output/'results.json')


if __name__ == '__main__':
    main()
