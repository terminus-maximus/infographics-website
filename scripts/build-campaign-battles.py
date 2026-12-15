"""Build the eight original campaigns from the local, approved game manifest.
Usage: python3 scripts/build-campaign-battles.py /path/to/manifest.json [--check]
Only the compact battle reference is distributed. No account data.
"""
import json, hashlib, sys, collections, re
from pathlib import Path

folder = Path(__file__).resolve().parents[1] / 'src/data/campaigns'
manifest = json.loads(Path(sys.argv[1]).read_text())
source = next(row for row in manifest['sources'] if row['role']=='balance')
raw = Path(source['path']).read_bytes()
assert hashlib.sha256(raw).hexdigest() == source['sha256'], "Game configuration changed"
game = json.loads(raw)['clientGameConfig']
heroes, npc = game['units']['lineup'], game['units']['npc']
chars = json.loads((folder/'characters.json').read_text())['characters']
recs = json.loads((folder/'required-recs.json').read_text())
ids = {c['shortName']:k for k,c in chars.items()}
# Rank-energy estimates are pinned to a separate Planner snapshot. They do
# not determine who's playable. The newer profile supplies an additional
# faction member only, never a replacement for the validated stage tables.
eligible = {key:h['FactionId'] for key,h in heroes.items() if 'Hero' in h.get('traits',[])}
supplement = json.loads((folder.parent/'updates/obael-reference.json').read_text())
assert supplement['unit_id']=='astarTerminator' and supplement['game_version']=='1.44.648'
assert supplement['config_full_hash']=='6c8376503a800b1ad0ffe4f0c9a76f24'
assert supplement['unit_id'] not in eligible and 'Hero' in [t['name'] for t in supplement['traits']]
assert supplement['faction_id']=='AdeptusAstartes'
eligible[supplement['unit_id']] = supplement['faction_id']
result = {'build':manifest['app_version'],'sourceHash':source['sha256'],
          'supplement':{k:supplement[k] for k in ['unit_id','faction_id','game_version','config_full_hash']},'campaigns':{}}
for mirror in [False, True]:
    for i,base in enumerate(['indomitus','fall-of-cadia','octarius','saim-hann']):
        slug=base+('-mirror' if mirror else '')
        rows = [r for r in recs if r['URL']=='/campaigns/'+slug]
        trio = [ids[r['terminus_name']] for r in rows]
        assert len(set(trio))==3
        item = result['campaigns'][slug] = {'name':rows[0]['Campaign'],'trio':trio}
        for elite in [False,True]:
            typ = ('EliteMirror' if mirror else 'Elite') if elite else ('Mirror' if mirror else 'Standard')
            c=game['battles']['campaigns'][typ][i]
            req=c['unlockConditions']['requiredUnits']
            if elite:
                assert c['unlockConditions']['completedCampaigns']==[{'campaignType':'Mirror' if mirror else 'Standard','campaignId':normal_id}]
                assert req['allowedFactions']==item['factions']
            else:
                normal_id=c['id']
                if slug!='indomitus': assert set(req['unlockedUnitIds'])==set(trio)
                item['factions']=req['allowedFactions']
                item['alliance']={'Ultramarines':'Imperial','BlackLegion':'Chaos'}.get(item['factions'][0],item['factions'][0])
                item['optional']=[key for key,faction in eligible.items() if faction in item['factions'] and key not in trio]
            mode='elite' if elite else 'normal'
            battles=item[mode]=[]
            assert len(c['battles'])==(40 if elite else 75)
            for n,b in enumerate(c['battles'],1):
                assert int(b['battleId'])==n
                needed=b.get('requiredUnits',[])
                assert set(needed)==set(trio) or (slug,mode)==('indomitus','normal') and (n<=4 or n==9)
                assert len(needed)<=b['spawnpoints']<=5
                units=collections.Counter(npc[x.split(':')[0]]['name'] for team in b['units'] for x in team if x)
                data={'slots': b['spawnpoints'], 'enemies':dict(units)}
                if set(needed)!=set(trio):data['required']=needed
                if b.get('boss'):
                    data['boss']=b['boss']
                    assert n%(8 if elite else 15)==0
                drop=b['loot'].get('chanceOf','')
                if drop.startswith('shards_'):
                    data['shards']=drop.split('%')[0][7:]
                    assert data['shards'] in heroes
                if b.get('boss'):assert data['shards']==data['boss']
                if b.get('staminaCost'): data['cost']=b['staminaCost']
                battles.append(data)
        assert [b['boss'] for b in item['normal'] if 'boss' in b]==[b['boss'] for b in item['elite'] if 'boss' in b]
        print(slug,item['alliance'],len(item['optional']),[heroes[key]['name'] for key in trio])
output=folder/'battles.json'
encoded=json.dumps(result,separators=(',',':'),ensure_ascii=False)+'\n'
if '--check' in sys.argv: assert output.read_text()==encoded, 'Run the generator and inspect differences'
else: output.write_text(encoded)
