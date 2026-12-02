"""Prove the scheduled checker catches regressions using deliberately damaged fixtures."""
import importlib.util, tempfile, unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('site_health',Path(__file__).with_name('site-health.py'))
health=importlib.util.module_from_spec(spec);spec.loader.exec_module(health)

class HealthChecks(unittest.TestCase):
    def test_host_beacon_normalization_preserves_application_code(self):
        beacon=b'<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js/version" data-cf-beacon=\'{"token":"example"}\'></script>\n'
        app=b'<script src="/_astro/site.js"></script>'
        self.assertEqual(health.normalize_hosted_html(app+beacon+b'</body>'),(app+b'</body>',1))
        for other in [app,beacon.replace(b'static.cloudflareinsights.com',b'unknown.example'),beacon.replace(b'></script>',b'>alert(1)</script>')]:
            self.assertEqual(health.normalize_hosted_html(other),(other,0))
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
        self.html='<title>Example</title><meta name="description" content="Useful description"><link rel="canonical" href="https://terminusmaximus.com/"><h1>Example</h1><script type="application/ld+json">{"@type":"WebPage"}</script>'
        (self.root/'index.html').write_text(self.html)
        (self.root/'404.html').write_text('<meta name="robots" content="noindex"><h1>Not found</h1>')
        (self.root/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://terminusmaximus.com/</loc></url></urlset>')
    def tearDown(self): self.temp.cleanup()
    def checks(self): return {e['check'] for e in health.audit(self.root)['errors']}
    def test_valid_fixture(self): self.assertEqual(self.checks(),set())
    def test_heading_and_canonical_regressions(self):
        (self.root/'index.html').write_text(self.html.replace('<h1>Example</h1>','').replace('https://terminusmaximus.com/','https://www.terminusmaximus.com/'))
        self.assertTrue({'h1','canonical'}<=self.checks())
    def test_missing_404_and_destination(self):
        (self.root/'404.html').unlink();(self.root/'index.html').write_text(self.html+'<img src="/missing.png">')
        self.assertTrue({'missing_top_level_404','missing_local_destination'}<=self.checks())
    def test_bad_schema_and_sitemap(self):
        (self.root/'index.html').write_text(self.html.replace('{"@type":"WebPage"}','{bad}'))
        (self.root/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"/>')
        self.assertTrue({'invalid_jsonld','sitemap_routes'}<=self.checks())
    def test_replay_overview_requires_counts_and_boss_links_without_examples(self):
        page=self.root/'replay-library/index.html';page.parent.mkdir()
        html=self.html.replace('<title>Example</title>','<title>Replay Library</title>').replace('href="https://terminusmaximus.com/"','href="https://terminusmaximus.com/replay-library/"')
        sitemap=self.root/'sitemap.xml'
        sitemap.write_text(sitemap.read_text().replace('</urlset>','<url><loc>https://terminusmaximus.com/replay-library/</loc></url></urlset>'))
        link='<a href="/replay-library/?boss=Avatar#replay-filters-heading">Avatar</a>'
        results='<strong data-stat="matchingReplays">1</strong><div data-default-boss="Avatar"><table><tbody><tr class="replay-row" data-replay-url="https://youtu.be/example"><td><a href="https://youtu.be/example" data-replay-open data-replay-boss="Avatar">Replay</a></td></tr></tbody></table></div>'
        html+=results
        page.write_text(html+'<section data-library-count="12">'+link+'</section>')
        self.assertEqual(self.checks(),set())
        for content in ['<section data-library-count="12"></section>', '<section data-library-count="0">'+link+'</section>', '<section data-library-count="12">'+link+link+'</section>']:
            page.write_text(html+content)
            self.assertIn('initial_replay_evidence',self.checks())
        for broken in [results.replace('<tr class="replay-row"', '<tr class="missing-row"'), results.replace('>1</strong>', '>2</strong>'), results.replace('data-replay-boss="Avatar"', 'data-replay-boss="Cawl"'), results.replace('href="https://youtu.be/example"', 'href="https://youtu.be/different"')]:
            page.write_text(html.replace(results,broken)+'<section data-library-count="12">'+link+'</section>')
            self.assertIn('initial_replay_results',self.checks())
    def test_stale_event_and_empty_replay(self):
        (self.root/'index.html').write_text(self.html+'<div data-event-state="upcoming" data-event-start="2000-01-01" data-event-end="2000-01-02"></div>')
        (self.root/'replay-library').mkdir();(self.root/'replay-library/index.html').write_text(self.html+'<section data-library-count="0"></section>')
        self.assertTrue({'event_state','initial_replay_evidence'}<=self.checks())

if __name__=='__main__': unittest.main()
