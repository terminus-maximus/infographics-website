#!/usr/bin/env python3
"""Read-only checks of built HTML, with optional production HTTP verification."""
import argparse, concurrent.futures, hashlib, json, re, sys
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote, parse_qs
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
import xml.etree.ElementTree as ET

BASE = 'https://terminusmaximus.com'
# Pages injects its empty external analytics script after the site's build.
# Match only the known host/path with its beacon attribute; preserve all app scripts.
HOST_BEACON = re.compile(rb'<script\b(?=[^>]*\bsrc=[\"\x27]https://static\.cloudflareinsights\.com/beacon\.min\.js(?:/[^\"\x27]*)?[\"\x27])(?=[^>]*\bdata-cf-beacon=)[^>]*>\s*</script>\r?\n?', re.I)
def normalize_hosted_html(body):
    return HOST_BEACON.subn(b'',body)

class Page(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.replay_rows=[]; self.replay_links=[]
        self.title=''; self.h1=0; self.canonical=''; self.description=''; self.refresh=''; self.noindex=False
        self.links=[]; self.assets=[]; self.images=[]; self.schemas=[]; self.events=[]; self.in_title=False; self.in_schema=False; self.schema=''
        self.feed(html)
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='tr' and 'replay-row' in a.get('class','').split(): self.replay_rows.append(a)
        if tag=='a' and 'data-replay-open' in a: self.replay_links.append(a)
        if tag=='title': self.in_title=True
        if tag=='h1': self.h1+=1
        if tag=='link' and a.get('rel')=='canonical': self.canonical=a.get('href','')
        if tag=='meta':
            if a.get('name')=='description': self.description=a.get('content','')
            if a.get('name')=='robots': self.noindex='noindex' in a.get('content','')
            if a.get('http-equiv','').lower()=='refresh': self.refresh=a.get('content','')
        if tag=='a' and a.get('href'): self.links.append(a['href'])
        if tag in ('img','script') and a.get('src'): self.assets.append(a['src'])
        if tag=='img': self.images.append(a)
        if tag=='script' and a.get('type')=='application/ld+json': self.in_schema=True; self.schema=''
        if 'data-event-state' in a: self.events.append(a)
    def handle_data(self,data):
        if self.in_title: self.title+=data
        if self.in_schema: self.schema+=data
    def handle_endtag(self,tag):
        if tag=='title': self.in_title=False
        if tag=='script' and self.in_schema:
            self.schemas.append(self.schema); self.in_schema=False

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def fetch(url):
    try:
        with build_opener(NoRedirect()).open(Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=30) as r:
            return {'url':url,'status':r.status,'location':r.headers.get('Location'),'body':r.read()}
    except HTTPError as e:
        return {'url':url,'status':e.code,'location':e.headers.get('Location'),'body':e.read()}
    except Exception as e: return {'url':url,'error':str(e)}

def audit(build, live=None):
    errors=[]; warnings=[]; pages={}; day=datetime.now(timezone.utc).date().isoformat()
    sitemap=ET.parse(build/'sitemap.xml')
    urls=[x.text for x in sitemap.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    for f in sorted(build.rglob('*.html')):
        rel=f.relative_to(build).as_posix(); route='/' if rel=='index.html' else '/'+(rel[:-10] if rel.endswith('index.html') else rel[:-5]+'/')
        pages[route]=(Page(f.read_text()),f)
    indexed=[]
    for route,(p,f) in pages.items():
        if p.refresh or p.noindex: continue
        indexed.append(BASE+route)
        if p.h1!=1: errors.append({'route':route,'check':'h1','actual':p.h1})
        if not p.title or not p.description: errors.append({'route':route,'check':'title_or_description_missing'})
        if p.canonical!=BASE+route: errors.append({'route':route,'check':'canonical','actual':p.canonical})
        if not p.schemas: errors.append({'route':route,'check':'missing_jsonld'})
        for schema in p.schemas:
            try: json.loads(schema)
            except ValueError: errors.append({'route':route,'check':'invalid_jsonld'})
        for e in p.events:
            start,end=e.get('data-event-start'),e.get('data-event-end')
            if start and end:
                expected='upcoming' if day<start else 'ended' if day>end else 'active'
                if e['data-event-state']!=expected: errors.append({'route':route,'check':'event_state','expected':expected})
        for raw in set(p.assets+p.links):
            parsed=urlsplit(urljoin(BASE+route,raw))
            if parsed.hostname!='terminusmaximus.com': continue
            path=unquote(parsed.path)
            if path in pages or path.rstrip('/')+'/' in pages: continue
            target=build/path.lstrip('/')
            if not target.is_file(): errors.append({'route':route,'check':'missing_local_destination','path':path})
        for img in p.images:
            if '/thumbnails/' in img.get('src','') and img['src'].endswith('.png'):
                warnings.append({'route':route,'check':'png_thumbnail','path':img['src']})
    if set(urls)!=set(indexed): errors.append({'check':'sitemap_routes','missing':sorted(set(indexed)-set(urls)),'unexpected':sorted(set(urls)-set(indexed))})
    titles={}
    for route,(p,_) in pages.items():
        if not p.refresh and not p.noindex: titles.setdefault(p.title,[]).append(route)
    for title,routes in titles.items():
        if len(routes)>1: errors.append({'check':'duplicate_title','title':title,'routes':routes})
    if not (build/'404.html').is_file(): errors.append({'check':'missing_top_level_404'})
    replay=pages.get('/replay-library/')
    if replay:
        html=replay[1].read_text()
        count=re.search(r'data-library-count="(\d+)"',html)
        # The overview shows library-wide counts and boss shortcuts; the results contain the default boss.
        bosses=[]
        for href in replay[0].links:
            url=urlsplit(urljoin(BASE+'/replay-library/',href))
            if url.hostname=='terminusmaximus.com' and url.path=='/replay-library/':
                bosses.extend(parse_qs(url.query).get('boss',[]))
        if not count or int(count[1])==0 or not bosses or len(bosses)!=len(set(bosses)):
            errors.append({'route':'/replay-library/','check':'initial_replay_evidence'})
        default_boss=re.search(r'data-default-boss="([^"]+)"',html)
        matching=re.search(r'data-stat="matchingReplays"[^>]*>([0-9,]+)',html)
        initial=replay[0]
        row_urls={row.get('data-replay-url') for row in initial.replay_rows}
        link_urls={link.get('href') for link in initial.replay_links}
        if (not default_boss or not matching or int(matching[1].replace(',',''))==0
            or len(initial.replay_rows)!=int(matching[1].replace(',',''))
            or not row_urls <= link_urls
            or {link.get('data-replay-boss') for link in initial.replay_links}!={default_boss[1]}):
            errors.append({'route':'/replay-library/','check':'initial_replay_results'})

    live_results=[]
    if live:
        paths=[urlsplit(u).path for u in urls]+['/__jorge_missing_route__/','/heroes/__jorge_missing_route__/','/images/__jorge_missing_asset__.png']
        redirects=[]
        for line in (build/'_redirects').read_text().splitlines():
            parts=line.split()
            if len(parts)==3 and not parts[0].startswith('#') and '*' not in parts[0]: redirects.append(parts)
        paths+= [r[0] for r in redirects]
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: fetched=list(pool.map(fetch,[live.rstrip('/')+p for p in paths]))
        redirect_map={r[0]:(r[1],int(r[2])) for r in redirects}
        for path,result in zip(paths,fetched):
            body=result.pop('body',b'');result['bytes']=len(body);result['sha256']=hashlib.sha256(body).hexdigest();live_results.append(result)
            expected=404 if '__jorge_missing_' in path else redirect_map[path][1] if path in redirect_map else 200
            if result.get('status')!=expected: errors.append({'path':path,'check':'live_status','expected':expected,'actual':result.get('status'),'error':result.get('error')});continue
            if path in redirect_map:
                if urljoin(live,result.get('location',''))!=urljoin(live,redirect_map[path][0]): errors.append({'path':path,'check':'live_redirect_destination','actual':result.get('location')})
            elif expected==200:
                actual=Page(body.decode('utf8'))
                if actual.canonical!=BASE+path: errors.append({'path':path,'check':'live_canonical','actual':actual.canonical})
                # Volatile date strings are avoided by using the same UTC build on release.
                expected_body=pages[path][1].read_bytes()
                normalized,beacons=normalize_hosted_html(body)
                result['cloudflare_beacons_ignored']=beacons
                result['normalized_sha256']=hashlib.sha256(normalized).hexdigest()
                if normalized!=expected_body: warnings.append({'path':path,'check':'live_build_bytes_differ'})
    return {'checked_at':datetime.now(timezone.utc).isoformat(),'build':str(build),'live_base':live,'html_pages':len(pages),'sitemap_urls':len(urls),'errors':errors,'warnings':warnings,'live_results':live_results,'passed':not errors}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--build',default='dist');p.add_argument('--live-base');p.add_argument('--output',required=True);a=p.parse_args()
    result=audit(Path(a.build).resolve(),a.live_base);out=Path(a.output);out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:result[k] for k in ['html_pages','sitemap_urls','passed']},indent=2));print(f"{len(result['errors'])} errors, {len(result['warnings'])} warnings; evidence: {out}")
    for e in result['errors'][:25]: print(json.dumps(e))
    sys.exit(0 if result['passed'] else 1)
