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
        self.assertEqual(len(groups),sum(t is not None for slots in self.scores['picks'].values() for t in slots.values()))
        for ids in groups.values():self.assertEqual(len(set(ids)),len(ids));self.assertLessEqual(len(ids),10)

    def test_hero_and_machine_artwork_exists(self):
        for r in self.raidman:
            for key in ['hero_1','hero_2','hero_3','hero_4','hero_5','MoW']:
                if r[key]:self.assertTrue((SITE/'public/images/replay-library'/('mow' if key=='MoW' else 'heroes')/(r[key]+'.webp')).exists(),r[key])

    def fixture(self,rid,damage=100,age=0,boss='Example',archetype='A',heroes=None,mow='Biovore'):
        from datetime import date,timedelta
        heroes=heroes or ['A','B','C','D','E']
        return dict(id=rid,video_id=rid,source='raidman',boss=boss,tier='L4',damage=damage,
            date=str(date(2026,11,30)-timedelta(days=age)),heroes=heroes,mow=mow,
            archetype=archetype,identity=team_identity(heroes,mow))

    def test_known_support_arithmetic_and_aging(self):
        from datetime import date,timedelta
        rows=[self.fixture('a'),self.fixture('b')]
        fresh=calculate(rows,self.policy,anchor='2026-11-30')['picks']['Example']['META']
        aged=calculate(rows,self.policy,anchor=str(date(2026,11,30)+timedelta(days=90)))['picks']['Example']['META']
        prior=self.policy['tier_support_prior']
        self.assertAlmostEqual(fresh['score'],100*2/(2+prior))
        self.assertAlmostEqual(aged['score'],100/(1+prior))
        self.assertEqual(fresh['n'],aged['n'])

    def test_weighted_baseline_and_singleton_eligibility(self):
        result=calculate([self.fixture('a'),self.fixture('b',damage=200,age=90),self.fixture('c',boss='Other')],self.policy)
        team=result['picks']['Example']['META']
        self.assertAlmostEqual(team['stages'][0]['baseline'],100)
        self.assertAlmostEqual(team['score'],100*((100+200*.5)/1.5/100)*(1.5/(1.5+self.policy['tier_support_prior'])))
        self.assertIsNone(result['picks']['Other']['META'])

    def test_support_prior_balances_repeatability_and_damage(self):
        # More recordings can outweigh a small damage edge; changing the shared
        # prior must affect the calculation, not replace the team by name.
        rows=[self.fixture(f'a{i}') for i in range(6)]+[
            self.fixture(f'b{i}',120,archetype='B',heroes=['V','W','X','Y','Z']) for i in range(3)]
        conservative=calculate(rows,dict(self.policy,tier_support_prior=2))['picks']['Example']
        lighter=calculate(rows,dict(self.policy,tier_support_prior=1.25))['picks']['Example']
        self.assertEqual(conservative['META']['archetype'],'A')
        self.assertEqual(lighter['META']['archetype'],'B')
        self.assertEqual(lighter['ALTERNATE']['archetype'],'A')
        renamed=calculate([dict(r,boss='Different boss') for r in rows],dict(self.policy,tier_support_prior=1.25))['picks']['Different boss']
        self.assertEqual(lighter['META']['identity'],renamed['META']['identity'])

    def test_fallback_preserves_current_meta_and_is_labelled(self):
        rows=[self.fixture('a'),self.fixture('b')]+[self.fixture('old'+str(i),10000,200,archetype='B',heroes=['V','W','X','Y','Z']) for i in range(4)]
        result=calculate(rows,self.policy,anchor='2026-11-30')
        meta=result['picks']['Example']['META'];alt=result['picks']['Example']['ALTERNATE']
        self.assertEqual(meta['archetype'],'A');self.assertFalse(meta['historical_fallback'])
        self.assertEqual(alt['archetype'],'B');self.assertTrue(alt['historical_fallback'])
        self.assertEqual(alt['window_days'],365)
        self.assertEqual(result['scored_replays'],6)  # Window overlap never double-counts source records.
        self.assertEqual(sum(result['source_counts'].values()),6)

    def test_no_future_leakage(self):
        rows=[self.fixture('a'),self.fixture('b')]
        before=calculate(rows,self.policy,anchor='2026-11-30')
        after=calculate(rows+[self.fixture('future',1000000,-1)],self.policy,anchor='2026-11-30')
        self.assertEqual(before,after)

    def test_same_rules_for_magnus_and_every_other_boss(self):
        rows=[self.fixture('a'),self.fixture('b'),self.fixture('c',90,heroes=['A','B','C','D','F']),self.fixture('d',90,heroes=['A','B','C','D','F'])]
        normal=calculate(rows,self.policy)['picks']['Example']
        renamed=calculate([dict(r,boss='Magnus') for r in rows],self.policy)['picks']['Magnus']
        self.assertEqual(normal['META']['identity'],renamed['META']['identity'])
        self.assertIsNone(normal['ALTERNATE']);self.assertIsNone(renamed['ALTERNATE'])
        self.assertEqual(self.policy['manual_overrides'],[])
        self.assertEqual(self.policy['same_archetype_alternate_exceptions'],[])

    def test_overrides_are_rejected_and_expired_slots_are_empty(self):
        import copy
        cfg=copy.deepcopy(self.policy);cfg['manual_overrides']=[{'boss':'Example'}]
        with self.assertRaises(ValueError):calculate([self.fixture('a')],cfg)
        result=calculate([self.fixture('a',age=366),self.fixture('b',age=366)],self.policy,anchor='2026-11-30')
        self.assertIsNone(result['picks']['Example']['META'])
        self.assertIsNone(result['picks']['Example']['ALTERNATE'])

    def test_selected_windows_counts_and_universal_archetype_rule(self):
        from datetime import date
        from src.boss_meta import master_records,raidman_records
        rows=master_records(LIBRARY/'data/replays_master.csv')+raidman_records(json.loads((LIBRARY/'data/raidman/replays.json').read_text()))
        byid={r['id']:r for r in rows};anchor=date.fromisoformat(self.scores['anchor'])
        for boss,slots in self.scores['picks'].items():
            if all(slots.values()):self.assertNotEqual(slots['META']['archetype'],slots['ALTERNATE']['archetype'])
            for t in slots.values():
                if not t:continue
                self.assertEqual(t['n'],len(t['replay_ids']))
                self.assertEqual(t['n'],t['youtube_n']+t['raidman_n'])
                self.assertEqual(t['n'],sum(s['n'] for s in t['stages']))
                self.assertEqual(t['window_days'],365 if t['historical_fallback'] else 90)
                self.assertTrue(all(0 <= (anchor-date.fromisoformat(byid[rid]['date'])).days <= t['window_days'] for rid in t['replay_ids']))
        for ref in json.loads((SITE/'src/data/BossMeta_WebsiteReplayMap.json').read_text()):
            team=self.scores['picks'][ref['boss_clean']][ref['meta_choice']]
            row=byid[ref['replay_id']]
            self.assertTrue(0 <= (anchor-date.fromisoformat(row['date'])).days <= team['window_days'])

    def test_unclassified_challengers_trigger_review(self):
        rows=[self.fixture('a'),self.fixture('b')]+[self.fixture('u'+str(i),200,archetype='Unclassified',heroes=['U','V','W','X','Y']) for i in range(2)]
        result=calculate(rows,self.policy)
        self.assertTrue(result['uncertainty'])
        self.assertEqual(result['picks']['Example']['META']['archetype'],'A')

if __name__=='__main__':unittest.main()
