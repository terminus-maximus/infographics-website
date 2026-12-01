"""Numerical and selection invariants for the research model, not production tests."""
import importlib.util
import unittest
from datetime import date, timedelta
from pathlib import Path

spec = importlib.util.spec_from_file_location('study', Path(__file__).with_name('study-boss-meta-rules.py'))
study = importlib.util.module_from_spec(spec)
spec.loader.exec_module(study)
ANCHOR = date(2026, 11, 30)
POLICY = study.read(study.SITE/'src/data/boss-meta-policy.json')
MODEL = dict(id='test', method='supported', window_days=180, half_life_days=90, tier_prior=2, close_score_band=0)


def row(identifier, heroes=None, archetype='A', age=0, damage=100, boss='Example', tier='M1', mow='Biovore'):
    heroes = heroes or ['a', 'b', 'c', 'd', 'e']
    day = ANCHOR-timedelta(days=age)
    return dict(id=identifier, video_id=identifier, source='youtube', boss=boss, tier=tier,
                damage=damage, date=str(day), _day=day, heroes=heroes, mow=mow, archetype=archetype,
                identity='|'.join(sorted(heroes))+'||'+mow, creator='fixture', url='fixture')


class RulesTests(unittest.TestCase):
    def test_weighted_baseline_and_tie(self):
        self.assertEqual(study.weighted_median([(10, 1), (20, 1)]), 15)
        self.assertEqual(study.weighted_median([(10, 1), (20, 2), (1000, .1)]), 20)

    def test_single_tier_score_and_age_decay(self):
        rows = [row('one'), row('two')]
        fresh = study.rank(rows, POLICY, MODEL, ANCHOR)[0]
        old = study.rank(rows, POLICY, MODEL, ANCHOR+timedelta(days=90))[0]
        # Two fresh observations give 2/(2+2) credit; aging to one effective observation gives 1/3.
        self.assertAlmostEqual(fresh['score'], 50)
        self.assertAlmostEqual(old['score'], 100/3)
        self.assertEqual(fresh['n'], old['n'])

    def test_no_future_leakage(self):
        rows = [row('one'), row('two')]
        before = study.rank(rows, POLICY, MODEL, ANCHOR)
        after = study.rank(rows+[row('future', age=-1, damage=1_000_000)], POLICY, MODEL, ANCHOR)
        self.assertEqual(before, after)

    def test_fallback_preserves_current_meta(self):
        rows = [row('one'), row('two')]+[row(f'old{i}', ['v','w','x','y','z'], 'B', age=200, damage=10000) for i in range(4)]
        picks = study.run(rows, POLICY, MODEL, ANCHOR, ['Example'])['picks']['Example']
        self.assertEqual(picks['META']['archetype'], 'A')
        self.assertFalse(picks['META']['fallback'])
        self.assertEqual(picks['ALTERNATE']['archetype'], 'B')
        self.assertTrue(picks['ALTERNATE']['fallback'])
        self.assertEqual(picks['ALTERNATE']['window_days'], 365)

    def test_boss_name_cannot_change_selection(self):
        rows = [row('one'), row('two'), row('three', ['f','g','h','i','j'], 'B'), row('four', ['f','g','h','i','j'], 'B')]
        expected = study.run(rows, POLICY, MODEL, ANCHOR, ['Example'])['picks']['Example']
        renamed = study.run([dict(r, boss='Magnus') for r in rows], POLICY, MODEL, ANCHOR, ['Magnus'])['picks']['Magnus']
        self.assertEqual({s: t['identity'] for s, t in expected.items()}, {s: t['identity'] for s, t in renamed.items()})

    def test_mow_only_change_is_not_distinct_alternate(self):
        rows = [row('one'), row('two'), row('three', mow='Reanimator'), row('four', mow='Reanimator')]
        picks = study.run(rows, POLICY, MODEL, ANCHOR, ['Example'], 'different_heroes')['picks']['Example']
        self.assertIsNotNone(picks['META'])
        self.assertIsNone(picks['ALTERNATE'])

    def test_no_evidence_does_not_invent_selection(self):
        picks = study.run([row('one', age=366)], POLICY, MODEL, ANCHOR, ['Example'])['picks']['Example']
        self.assertEqual(picks, {'META': None, 'ALTERNATE': None})


if __name__ == '__main__':
    unittest.main()
