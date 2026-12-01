"""Build local Raidman and Boss Meta website data. Never commits or publishes.

Refresh source metadata separately with ReplayLibrary's src.raidman_ingest.
Run here: python3 scripts/import-raidman.py [--check]
"""
import argparse,hashlib,json,shutil,subprocess,sys
from datetime import date
from pathlib import Path

SITE=Path(__file__).resolve().parents[1]
LIBRARY=SITE.parent/'ReplayLibrary'
sys.path.insert(0,str(LIBRARY))
from src.boss_meta import master_records,raidman_records,calculate
from src.raidman_pilot import BOSSES

def encoded(value):return (json.dumps(value,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode()
def sha(data):return hashlib.sha256(data).hexdigest()

def build():
    catalog_path=LIBRARY/'data/raidman/replays.json';catalog=json.loads(catalog_path.read_text())
    manifest=json.loads((LIBRARY/'data/raidman/manifest.json').read_text())
    policy_path=SITE/'src/data/boss-meta-policy.json';policy=json.loads(policy_path.read_text())
    master_path=LIBRARY/'data/replays_master.csv';master_before=master_path.read_bytes()
    assert len({r['replay_id'] for r in catalog})==len(catalog)
    assert all(r['boss'] in set(BOSSES.values()) and r['encounter_kind']=='main_boss' for r in catalog),'Side bosses must not enter this integration'
    assert manifest['catalogue_sha256']==sha(json.dumps(catalog,sort_keys=True).encode())
    web=[]
    for r in catalog:
        web.append(dict(source='raidman',replay_id=r['replay_id'],source_id=r['source_id'],replay_url=r['replay_url'],
          source_libraries=r['source_libraries'],source_verification=r['verification'],review_status='SOURCE_REPLAY',
          creator=r['player_name'],recorded_at=r['recorded_at'],source_modified_at=r['source_modified_at'],game_version=r['game_version'],
          boss_final=r['boss'],tier_final=r['tier'],damage_final=r['damage'],map=r['map'] or 'Unmapped',team_archetype=r['archetype'],
          **{f'hero_{i+1}':h for i,h in enumerate(r['heroes'])},MoW=r['mow']))
    yt=master_records(master_path);rm=raidman_records(catalog);rows=yt+rm
    scores=calculate(rows,policy)
    if scores['uncertainty']:raise ValueError('Unclassified teams could alter selection; inspect score audit before export')
    summary=[];refs=[];excluded={r['video_id'] for r in policy['excluded_replays']}
    for boss,slots in scores['picks'].items():
        for choice,t in slots.items():
            if not t:continue  # The rule leaves unsupported slots empty; never invent a team.
            summary.append(dict(boss_clean=boss,meta_choice=choice,**{f'hero_{i+1}':h for i,h in enumerate(t['heroes'])},
              mow=t['mow'],team_archetype=t['archetype'],replay_count=t['n'],average_damage=round(t['average_damage'],2),max_damage=t['maximum_damage'],
              score=t['score'],latest_replay=t['latest'],youtube_count=t['youtube_n'],raidman_count=t['raidman_n'],selection_reason=t.get('selection_reason','highest_score'),
              evidence_window_days=t['window_days'],historical_fallback=t['historical_fallback'],recent_replay_count=t['recent_n']))
            ids=set(t['replay_ids']);ranking=sorted([r for r in rows if r['id'] in ids],key=lambda r:(-r['damage'],r['id']))[:10]
            supplemental=sorted([r for r in rows if r['boss']==boss and r['tier'] in ['L1','L2','L3'] and r['identity']==t['identity'] and r['video_id'] not in excluded and r['damage'] and r['date']
              and 0 <= (date.fromisoformat(scores['anchor'])-date.fromisoformat(r['date'])).days <= t['window_days']],key=lambda r:(-r['damage'],r['id']))[:10-len(ranking)]
            for r in ranking+supplemental:
                refs.append(dict(boss_clean=boss,meta_choice=choice,replay_id=r['id'],video_id=r['video_id'],source=r['source'],evidence_role='ranking' if r in ranking else 'supplemental'))
    assert len(summary)==sum(t is not None for slots in scores['picks'].values() for t in slots.values())
    public_ids={r['replay_id'] for r in web}|{r['id'] for r in yt}
    assert all(r['replay_id'] in public_ids for r in refs)
    # Rebuild from current canonical evidence; retain a separately reviewable
    # scoring audit, never read the dated research comparison as production data.
    outputs={
      'src/data/replay-library/raidman-replays.json':web,
      'src/data/BossMeta_TeamSummary.json':summary,
      'src/data/BossMeta_WebsiteReplayMap.json':refs,
      'src/data/BossMeta_Scoring.json':dict(policy=policy,**scores),
    }
    output_bytes={path:encoded(data) for path,data in outputs.items()}
    output_bytes['src/data/replay-library/raidman-export-manifest.json']=encoded(dict(schema_version=1,scope='Main bosses only',
      replay_count=len(web),library_memberships=manifest['library_memberships'],captured_at=manifest['captured_at'],
      raw_identity_pilot_count=30,verification=manifest['verification'],deduplication=manifest['deduplication'],
      master_sha256=sha(master_before),catalogue_sha256=sha(catalog_path.read_bytes()),policy_sha256=sha(policy_path.read_bytes()),
      scoring_anchor=scores['anchor'],ranking_replays=scores['scored_replays'],outputs={path:sha(data) for path,data in output_bytes.items()}))
    assert master_path.read_bytes()==master_before,'Master changed during local export'
    return output_bytes,scores

def refresh_hero_raid_links(check):
    """Refresh only Boss Meta appearances; preserve scores and other guide links."""
    path=SITE/'src/data/heroes/research.json'
    research=json.loads(path.read_text())
    links=json.loads(subprocess.check_output(['node',str(SITE/'scripts/hero-team-links.mjs')],text=True))
    changed=False
    for uid,existing in research['relationships'].items():
        raid=[dict(**g,status='current') for g in links.get(uid,[]) if g['category']=='raid']
        old=[g for g in existing if g['category']=='raid']
        if old!=raid:
            research['relationships'][uid]=sorted([g for g in existing if g['category']!='raid']+raid,
                key=lambda g:(g['category'],g['slug'],g['role'],str(g['evidence'])))
            changed=True
    if check and changed:raise SystemExit('Stale Boss Meta hero appearances: run npm run import:raidman')
    if changed:
        backup=LIBRARY/'backups/raidman-integration-2026-11-30/src/data/heroes/research.json'
        if not backup.exists():backup.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(path,backup)
        path.write_bytes(encoded(research))

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');args=parser.parse_args()
    outputs,scores=build();mismatches=[]
    backup=LIBRARY/'backups/raidman-integration-2026-11-30'
    for name,data in outputs.items():
        path=SITE/name
        if args.check:
            if not path.exists() or path.read_bytes()!=data:mismatches.append(name)
        else:
            if path.exists() and not (backup/name).exists():
                (backup/name).parent.mkdir(parents=True,exist_ok=True);shutil.copy2(path,backup/name)
            path.parent.mkdir(parents=True,exist_ok=True)
            if not path.exists() or path.read_bytes()!=data:
                tmp=path.with_suffix(path.suffix+'.tmp');tmp.write_bytes(data);tmp.replace(path)
    if mismatches:raise SystemExit('Stale Raidman/Boss Meta exports: '+', '.join(mismatches))
    refresh_hero_raid_links(args.check)
    count=sum(t is not None for slots in scores['picks'].values() for t in slots.values())
    print(f'{"Verified" if args.check else "Exported"} main-boss Raidman catalog and {count} Boss Meta choices; {scores["scored_replays"]} distinct ranking-window replays. No publication.')

if __name__=='__main__':main()
