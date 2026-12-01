"""Offline monthly Boss Meta diagnostics; never edits production or source data.

python3 scripts/review-boss-meta.py --output docs/research/boss-meta-2026-11-30
Diagnostic scenarios do not propose or apply a new scoring policy.
"""
import argparse
import copy
import hashlib
import json
import subprocess
import sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
LIBRARY = SITE.parent / "ReplayLibrary"
sys.path.insert(0, str(LIBRARY))
from src.boss_meta import calculate, master_records, qualifying, raidman_records, team_identity


def read_json(path):
    return json.loads(path.read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def compact(team):
    if team is None:
        return None
    return {key: team[key] for key in (
        "identity", "heroes", "mow", "archetype", "score", "n", "latest",
        "youtube_n", "raidman_n", "eligible", "stages", "selection_reason",
        "rank", "staleness_factor",
    ) if key in team}


def differences(before, after):
    out = []
    for boss, slots in before.items():
        for slot, old in slots.items():
            new = after.get(boss, {}).get(slot)
            if (old or {}).get("identity") != (new or {}).get("identity"):
                out.append(dict(boss=boss, slot=slot, before=compact(old), after=compact(new)))
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--baseline-commit", default="a56bbe2")
    parser.add_argument("--overwrite", action="store_true", help="Explicitly replace this review's outputs")
    args = parser.parse_args()
    output = args.output.resolve()
    if (output / "analysis.json").exists() and not args.overwrite:
        parser.error("Review already exists; choose a new dated directory or explicitly pass --overwrite")
    policy_path = SITE / "src/data/boss-meta-policy.json"
    master_path = LIBRARY / "data/replays_master.csv"
    catalog_path = LIBRARY / "data/raidman/replays.json"
    scoring_path = SITE / "src/data/BossMeta_Scoring.json"
    protected = [policy_path, master_path, catalog_path, scoring_path,
                 LIBRARY / "src/boss_meta.py", Path(__file__).resolve(),
                 SITE / "src/data/BossMeta_TeamSummary.json",
                 SITE / "src/data/BossMeta_WebsiteReplayMap.json",
                 SITE / "src/data/replay-library/raidman-export-manifest.json",
                 SITE / "src/data/heroes/research.json", SITE / "public/images/boss-meta.png"]
    before_hashes = {str(path): digest(path) for path in protected}
    policy = read_json(policy_path)
    catalog = read_json(catalog_path)
    yt = master_records(master_path)
    rm = raidman_records(catalog)
    records = yt + rm
    base = calculate(records, policy)
    saved = read_json(scoring_path)
    assert base == {key: saved[key] for key in base}, "Saved scoring is stale"
    assert len(base["picks"]) == 12 and not base["uncertainty"]
    anchor = date.fromisoformat(base["anchor"])
    ids = {rid for team in base["teams"] for rid in team["replay_ids"]}
    ranked_records = [row for row in records if row["id"] in ids]
    assert len(ranked_records) == base["scored_replays"] == len(ids)
    by_id = {row["id"]: row for row in records}
    baseline_bytes = subprocess.check_output(
        ["git", "show", f"{args.baseline_commit}:src/data/BossMeta_TeamSummary.json"], cwd=SITE)
    previous_rows = json.loads(baseline_bytes)
    previous = {}
    for row in previous_rows:
        heroes = [row[f"hero_{i}"] for i in range(1, 6)]
        previous.setdefault(row["boss_clean"], {})[row["meta_choice"]] = dict(
            heroes=heroes, mow=row["mow"], identity=team_identity(heroes, row["mow"]))

    teams = []
    for boss, slots in base["picks"].items():
        for slot, team in slots.items():
            rs = [by_id[rid] for rid in team["replay_ids"]]
            uploaders = Counter((r["source"], r["creator"]) for r in rs)
            stages = [s["tier"] for s in team["stages"]]
            teams.append(dict(boss=boss, slot=slot, **compact(team),
                age_days=(anchor - date.fromisoformat(team["latest"])).days,
                replays_last_90_days=sum((anchor-date.fromisoformat(r["date"])).days <= 90 for r in rs),
                replays_last_180_days=sum((anchor-date.fromisoformat(r["date"])).days <= 180 for r in rs),
                stages_observed=stages,
                source_uploader_labels=len(uploaders),
                largest_source_uploader=dict(source=uploaders.most_common(1)[0][0][0],
                    label=uploaders.most_common(1)[0][0][1], count=uploaders.most_common(1)[0][1]),
                previous=previous[boss][slot],
                changed_from_october=previous[boss][slot]["identity"] != team["identity"]))

    scenarios = {}

    def scenario(name, rows=None, changes=None):
        cfg = copy.deepcopy(policy)
        cfg.update(changes or {})
        result = calculate(records if rows is None else rows, cfg)
        scenarios[name] = dict(anchor=result["anchor"], ranking_replays=result["scored_replays"],
            policy_changes=changes or {}, changes=differences(base["picks"], result["picks"]),
            uncertainty=result["uncertainty"],
            picks={b: {s: compact(t) for s, t in slots.items()} for b, slots in result["picks"].items()})

    scenario("youtube_only", yt)
    scenario("raidman_only", rm)
    for days in [90, 180]:
        scenario(f"only_last_{days}_days", [r for r in records if r["date"] and
                 (anchor-date.fromisoformat(r["date"])).days <= days])
    for half in [60, 120]:
        scenario(f"recency_half_life_{half}", changes={"recency_half_life_days": half})
    for band in [0, 0.035, 0.075]:
        scenario(f"close_score_band_{band}", changes={"close_score_band": band})
    for minimum in [3, 5]:
        scenario(f"minimum_replays_{minimum}", changes={"minimum_exact_team_replays": minimum})
    for grace in [90, 150]:
        scenario(f"staleness_grace_{grace}", changes={"staleness_grace_days": grace})
    scenario("without_magnus_editorial_override", changes={"manual_overrides": []})
    scenario("without_magnus_exceptions", changes={"manual_overrides": [],
             "same_archetype_alternate_exceptions": []})

    yt_by_team = defaultdict(list)
    for row in ranked_records:
        if row["source"] == "youtube":
            yt_by_team[row["boss"], row["tier"], row["identity"]].append(row)
    possible_overlap = []
    for row in ranked_records:
        if row["source"] != "raidman":
            continue
        for other in yt_by_team[row["boss"], row["tier"], row["identity"]]:
            lag = (date.fromisoformat(other["date"])-date.fromisoformat(row["date"])).days
            delta = abs(other["damage"]-row["damage"])
            if 0 <= lag <= 14 and delta <= max(500, other["damage"] * .001):
                possible_overlap.append(dict(raidman=row["id"], youtube=other["id"],
                                             upload_lag_days=lag, damage_difference=delta))
    overlap_ids = {row["raidman"] for row in possible_overlap}
    scenario("omit_possible_cross_platform_overlap", [r for r in records if r["id"] not in overlap_ids])

    # Each boss is independent except for the common latest-date anchor.
    # Keep actual qualifying records from other bosses to preserve that anchor.
    # Assert this smaller input reproduces the full calculation before every run.
    loo = {}
    uploader_removal = {}
    all_complete = [r for r in records if qualifying(r, policy)]
    for boss, slots in base["picks"].items():
        boss_rows = [r for r in records if r["boss"] == boss]
        anchors = [r for r in all_complete if r["boss"] != boss and r["date"] == base["anchor"]]
        inputs = boss_rows + anchors[:1]
        full = calculate(inputs, policy)
        assert full["anchor"] == base["anchor"] and full["picks"][boss] == slots
        trials = [r for r in boss_rows if r["id"] in ids]
        outcomes = {slot: Counter() for slot in slots}
        changed = []
        for row in trials:
            result = calculate([r for r in inputs if r["id"] != row["id"]], policy)
            for slot in slots:
                new = result["picks"].get(boss, {}).get(slot)
                outcomes[slot][new["identity"] if new else "NO_ELIGIBLE_TEAM"] += 1
            delta = differences({boss: slots}, result["picks"])
            if delta:
                changed.append(dict(removed=row["id"], source=row["source"],
                    tier=row["tier"], date=row["date"], damage=row["damage"], changes=delta))
        loo[boss] = dict(trials=len(trials),
            unchanged_counts={s: outcomes[s][t["identity"]] for s, t in slots.items()},
            outcomes={s: dict(v) for s, v in outcomes.items()}, changed_trials=changed)
        uploaders = Counter((r["source"], r["creator"]) for r in trials)
        largest, count = sorted(uploaders.items(), key=lambda kv: (-kv[1], kv[0]))[0]
        result = calculate([r for r in inputs if (r["source"], r["creator"]) != largest], policy)
        uploader_removal[boss] = dict(source=largest[0], label=largest[1], removed_count=count,
                                     changes=differences({boss: slots}, result["picks"]))
        print(f"{boss}: {len(trials)} single-replay removal trials complete", flush=True)

    hashes_after = {str(path): digest(path) for path in protected}
    assert before_hashes == hashes_after, "Source files changed during review; rerun"
    payload = dict(review_date=base["anchor"],
        provenance=dict(site_commit=subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=SITE, text=True).strip(),
            baseline_commit=subprocess.check_output(["git", "rev-parse", args.baseline_commit], cwd=SITE, text=True).strip(),
            baseline_sha256=hashlib.sha256(baseline_bytes).hexdigest(), input_sha256=before_hashes,
            production_unchanged=True),
        counts=dict(youtube=len(yt), raidman=len(rm), library=len(records),
                    ranking=base["scored_replays"],
                    qualifying_youtube=sum(r["source"] == "youtube" for r in ranked_records),
                    qualifying_raidman=sum(r["source"] == "raidman" for r in ranked_records)),
        teams=teams, changes_from_october=differences(previous, base["picks"]),
        ranked_contenders={b: [compact(t) for t in base["teams"] if t["boss"] == b and t["eligible"]][:10]
                           for b in base["picks"]},
        scenarios=scenarios, leave_one_replay_out=loo, remove_largest_source_uploader=uploader_removal,
        possible_cross_platform_overlap=possible_overlap,
        baseline_uncertainty=base["uncertainty"],
        interpretation=[
            "Sensitivity scenarios are diagnostics, not adopted policy or confidence intervals.",
            "Single-replay removal counts cover every qualifying replay for that boss, including competitors; counts are not probabilities.",
            "Source/uploader labels do not establish unique players or independent battles.",
            "Possible overlap uses same team/boss/tier, upload 0-14 days after battle, and damage within max(500, 0.1%); matches do not establish duplicate footage.",
            "Scenario date anchors are reported; recency-window/source restrictions can remove evidence needed for eligibility.",
            "The October companion data is from a56bbe2, after the e0184bf artwork commit; the earlier data at e0184bf is not the matching baseline.",
        ])
    output.mkdir(parents=True, exist_ok=True)
    (output / "analysis.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False)+"\n")
    (output / "october-team-summary.json").write_bytes(baseline_bytes)
    print(json.dumps(dict(output=str(output), changed_slots=len(payload["changes_from_october"]),
        changed_bosses=len({r["boss"] for r in payload["changes_from_october"]}),
        single_replay_trials=sum(r["trials"] for r in loo.values()), production_unchanged=True)))


if __name__ == "__main__":
    main()
