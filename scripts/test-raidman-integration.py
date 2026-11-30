"""Integration checks for source boundaries, the scoring rule and replay examples."""
import importlib.util,json,sys,unittest,math
from pathlib import Path
SITE=Path(__file__).resolve().parents[1];LIBRARY=SITE.parent/'ReplayLibrary'
sys.path.insert(0,str(LIBRARY))
from src.boss_meta import calculate,team_identity

class IntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.policy=json.loads((SITE/'src/data/boss-meta-policy.json').read_text())
        cls.scores=json.loads((SITE/'src/data/BossMeta_Scoring.json').read_text())
        cls.raidman=json.loads((SITE/'src/data/replay-library/raidman-replays.json').read_text())
        cls.youtube=json.loads((SITE/'src/data/replay-library/PgC5E7jYNBPh8SoE9CGtXMH.json').read_text())

    def test_main_bosses_only_and_namespaced_unique_identity(self):
        bosses={r['Boss'] for r in json.loads((SITE/'src/data/replay-library/bosses.json').read_text())}
        catalog=json.loads((LIBRARY/'data/raidman/replays.json').read_text())
        self.assertEqual(len(catalog),len(self.raidman))
        self.assertTrue(all(r['encounter_kind']=='main_boss' for r in catalog))
        self.assertTrue(all(r['boss_final'] in bosses for r in self.raidman))
        self.assertEqual(len({r['replay_id'] for r in self.raidman}),len(self.raidman))
        for r in self.raidman:
            self.assertEqual(r['replay_id'],'raidman:'+r['source_id'])
            self.assertEqual(r['replay_url'],'https://tacticus-raidman.com/public/replays/'+r['source_id'])
            self.assertEqual(r['review_status'],'SOURCE_REPLAY')
            self.assertNotIn('player_id',r)

    def variant_comparison(self,new_damage):
        rows=[]
        for variant,damage,dt in [('Older',100,'2026-11-29'),('Newer',new_damage,'2026-11-30')]:
            heroes=['A','B','C','D',variant]
            for i in range(2):
                rows.append(dict(id=f'{variant}-{i}',video_id='',source='raidman',boss='Example',tier='L4',
                    damage=damage,date=dt,heroes=heroes,mow='Biovore',archetype='Example',
                    identity=team_identity(heroes,'Biovore')))
        return calculate(rows,self.policy)

    def test_newer_variant_within_band_keeps_its_actual_score(self):
        result=self.variant_comparison(96)
        selected=result['picks']['Example']['META']
        leader=next(t for t in result['teams'] if 'Older' in t['heroes'])
        self.assertIn('Newer',selected['heroes'])
        self.assertEqual(selected['selection_reason'],'newer_variant_within_band')
        self.assertAlmostEqual(selected['score']/leader['score'],.96)
        self.assertLess(selected['score'],leader['score'])
        self.assertFalse(any(o['boss']=='Avatar' for o in self.policy['manual_overrides']))

    def test_every_example_resolves_and_matches_its_selected_team(self):
        byid={r['replay_id']:r for r in self.raidman}
        byid.update({'youtube:'+r['video_id']:r for r in self.youtube})
        refs=json.loads((SITE/'src/data/BossMeta_WebsiteReplayMap.json').read_text())
        groups={}
        for ref in refs:
            replay=byid[ref['replay_id']];team=self.scores['picks'][ref['boss_clean']][ref['meta_choice']]
            heroes=[replay[f'hero_{i}'] for i in range(1,6)]
            self.assertEqual(team_identity(heroes,replay['MoW']),team['identity'])
            self.assertEqual(replay['boss_final'],ref['boss_clean'])
            if ref['evidence_role']=='ranking':self.assertIn(replay['tier_final'],self.policy['eligible_stages'])
            else:self.assertIn(replay['tier_final'],['L1','L2','L3'])
            groups.setdefault((ref['boss_clean'],ref['meta_choice']),[]).append(ref['replay_id'])
        self.assertEqual(len(groups),24)
        for ids in groups.values():self.assertEqual(len(set(ids)),len(ids));self.assertLessEqual(len(ids),10)

    def test_hero_and_machine_artwork_exists(self):
        for r in self.raidman:
            for key in ['hero_1','hero_2','hero_3','hero_4','hero_5','MoW']:
                if r[key]:self.assertTrue((SITE/'public/images/replay-library'/('mow' if key=='MoW' else 'heroes')/(r[key]+'.webp')).exists(),r[key])

    def test_newer_variant_outside_band_does_not_replace_the_leader(self):
        result=self.variant_comparison(94)
        selected=result['picks']['Example']['META']
        self.assertIn('Older',selected['heroes'])
        self.assertEqual(selected['selection_reason'],'highest_score')

    def test_known_weighted_mean_and_singleton_eligibility(self):
        heroes=['A','B','C','D','E'];identity=team_identity(heroes,'Biovore')
        def row(rid,damage,dt,boss='Test'):
            return dict(id=rid,video_id='',source='raidman',boss=boss,tier='L4',damage=damage,date=dt,heroes=heroes,mow='Biovore',archetype='Test',identity=identity)
        result=calculate([row('a',100,'2026-11-30'),row('b',200,'2026-09-01'),row('c',100,'2026-11-30','Other')],self.policy)
        team=next(t for t in result['teams'] if t['boss']=='Test')
        self.assertAlmostEqual(team['performance'],((100+200*.5)/1.5)/150)
        self.assertEqual(team['staleness_factor'],1)
        self.assertIsNone(result['picks']['Other']['META'])

    def test_staleness_half_life_beyond_grace(self):
        from datetime import date,timedelta
        now=date(2026,11,30);old=now-timedelta(days=485);heroes=['A','B','C','D','E']
        def row(rid,boss,dt):return dict(id=rid,video_id='',source='raidman',boss=boss,tier='L4',damage=100,date=str(dt),heroes=heroes,mow='Biovore',archetype='Test',identity=team_identity(heroes,'Biovore'))
        result=calculate([row('a','Old',old),row('b','Old',old),row('c','New',now)],self.policy)
        old_team=next(t for t in result['teams'] if t['boss']=='Old')
        self.assertAlmostEqual(old_team['staleness_factor'],.5)
        self.assertAlmostEqual(old_team['performance'],1)

if __name__=='__main__':unittest.main()
