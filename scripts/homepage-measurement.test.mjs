import test from 'node:test';
import assert from 'node:assert/strict';
import { installHomepageMeasurement } from '../src/lib/homepageMeasurement.mjs';

function setup({hidden = false, observer = true, tracking = true, firstWeek = false} = {}) {
  const sent = [], timers = new Map(), docHandlers = {}, winHandlers = {};
  let timerId = 0, tick = 0, observe;
  const features = ['incursion-mow','boss-meta','machine-spirit-resurgent','lysander-lre'].map((id,index) => {
    const el = {dataset:{homeFeature:id}, index, rect:{left:0,right:300,top:0,bottom:400,width:300,height:400},getBoundingClientRect(){return this.rect;},querySelector(selector){return selector==='h2'?{textContent:id}:{href:`https://example.test/${id}/`};}};
    return el;
  });
  const tile = firstWeek ? {...features[0],dataset:{homeDirectory:'first_week'},querySelector:()=>({href:'https://example.test/beginner-guide/'})} : null;
  const root = {querySelector:()=>tile,dataset:{homeLayout:'stacked-webp-v1',homeFeatureSet:'set-v1'},querySelectorAll(){return features;},contains(){return true;},addEventListener(e,fn){this[e]=fn;},removeEventListener(e){delete this[e];}};
  const doc = {visibilityState:hidden?'hidden':'visible',addEventListener(e,fn){docHandlers[e]=fn;},removeEventListener(e){delete docHandlers[e];}};
  const win = {location:{href:'https://example.test/',origin:'https://example.test'},innerWidth:390,innerHeight:844,crypto:{randomUUID:()=> 'view-1'},
    setTimeout(fn,ms){const id=++timerId;timers.set(id,{at:tick+ms,fn});return id;},clearTimeout(id){timers.delete(id);},addEventListener(e,fn){winHandlers[e]=fn;},removeEventListener(e){delete winHandlers[e];}};
  if(tracking)win.gtag=(...args)=>sent.push(args);
  if(observer) win.IntersectionObserver=class {constructor(fn){observe=fn;} observe(){} unobserve(){} disconnect(){}};
  const cleanup = installHomepageMeasurement(root,win,doc);
  return {sent,features,root,doc,win,cleanup,
    tileVisible(ratio){observe([{target:tile,isIntersecting:ratio>0,intersectionRatio:ratio}]);},
    tileClick(){
      const link={dataset:{},href:'https://example.test/beginner-guide/',textContent:'Your first 7 days',
        closest(sel){return sel==='[data-home-directory]'?tile:null;}};
      root.click({target:{closest:()=>link}});
    },
    intersect(index,ratio){features[index].rect.top=ratio>=.5?0:900;features[index].rect.bottom=features[index].rect.top+400;observe([{target:features[index],isIntersecting:ratio>0,intersectionRatio:ratio}]);},
    advance(ms){tick+=ms;for(const [id,t] of [...timers])if(t.at<=tick){timers.delete(id);t.fn();}},
    visibility(state){doc.visibilityState=state;docHandlers.visibilitychange();},
    click(index,area='image',{directory=false,global=false,external=false,artwork=false,accessible=''}={}){
      const feature=features[index];const link={getAttribute:key=>key==='aria-label'?accessible:null,hasAttribute:key=>key==='data-ga4-infographic-open' && artwork,dataset:{homeFeatureLink:area},href:external?'https://outside.test/':`https://example.test/${directory?'campaigns':feature.dataset.homeFeature}/`,textContent:area==='image'?'':`  Guide \n title  `,
        closest(sel){if(sel==='[data-ga4-nav-location]')return global?{}:null;if(sel==='[data-home-feature]')return directory?null:feature;if(sel==='[data-home-directory]')return directory?{dataset:{homeDirectory:'campaigns'}}:null;return null;}};
      root.click({target:{closest:()=>link}});
    }, restore(){winHandlers.pagehide();winHandlers.pageshow();}
  };
}
const events = (h,name) => h.sent.filter(x=>x[1]===name);
test('one layout event with four stable public IDs; duplicate install is inert',()=>{
 const h=setup();installHomepageMeasurement(h.root,h.win,h.doc);assert.equal(h.sent.length,1);const p=h.sent[0][2];assert.equal(p.feature_count,4);assert.equal(p.home_layout,'stacked-webp-v1');assert.equal(p.feature_ids.split('|').length,4);
});
test('impression requires half the panel continuously visible for a second',()=>{
 const h=setup();h.intersect(2,.49);h.advance(1200);assert.equal(events(h,'home_feature_view').length,0);
 h.intersect(2,.5);h.advance(999);assert.equal(events(h,'home_feature_view').length,0);h.advance(1);
 const p=events(h,'home_feature_view')[0][2];assert.equal(p.feature_id,'machine-spirit-resurgent');assert.equal(p.feature_position,3);assert.equal(p.feature_count,4);assert.equal(p.home_view_id,'view-1');
 h.intersect(2,0);h.intersect(2,1);h.advance(2000);assert.equal(events(h,'home_feature_view').length,1);
});
test('leaving the viewport or backgrounding cancels the dwell; return starts anew',()=>{
 const h=setup();h.intersect(0,1);h.advance(700);h.intersect(0,0);h.advance(700);assert.equal(events(h,'home_feature_view').length,0);
 h.intersect(0,1);h.advance(600);h.visibility('hidden');h.advance(5000);assert.equal(events(h,'home_feature_view').length,0);
 h.visibility('visible');h.advance(999);assert.equal(events(h,'home_feature_view').length,0);h.advance(1);assert.ok(events(h,'home_feature_view').some(x=>x[2].feature_id==='incursion-mow'));
});
test('clicks use one nav event per heading/image/CTA, with position and view linkage',()=>{
 const h=setup();h.click(3,'image');let p=events(h,'nav_click')[0][2];assert.equal(p.feature_viewed,0);assert.equal(events(h,'home_feature_view').length,0);assert.equal(p.link_text,'lysander-lre');
 h.intersect(3,1);h.advance(1000);h.click(3,'heading');h.click(3,'cta');const clicks=events(h,'nav_click');assert.equal(clicks.length,3);p=clicks[2][2];assert.equal(p.nav_location,'home_features');assert.equal(p.feature_position,4);assert.equal(p.feature_viewed,1);assert.equal(p.link_area,'cta');assert.equal(p.feature_set_id,'set-v1');assert.equal(p.home_view_id,events(h,'home_feature_view')[0][2].home_view_id);
});
test('the cover breadcrumb neither changes the promoted destination nor counts as a feature click', () => {
  const h = setup();
  const feature = h.features[0];
  const home = { href: 'https://example.test/', dataset: {}, closest: selector =>
    selector === '[data-home-feature]' ? feature : null };
  const heading = { href: 'https://example.test/incursion-mow/' };
  feature.querySelector = selector => selector === 'a[data-home-feature-link="heading"]' ? heading : home;
  h.intersect(0, 1);
  h.advance(1000);
  assert.equal(events(h, 'home_feature_view')[0][2].destination, '/incursion-mow/');
  h.root.click({ target: { closest: () => home } });
  assert.equal(events(h, 'nav_click').length, 0);
  h.click(0, 'heading');
  assert.equal(events(h, 'nav_click')[0][2].destination, '/incursion-mow/');
});
test('directory clicks are distinct and never duplicate global header/News tracking',()=>{
 const h=setup();h.click(0,'other',{directory:true});const p=events(h,'nav_click')[0][2];assert.equal(p.nav_location,'home_directory');assert.equal(p.nav_section,'campaigns');assert.equal('feature_id' in p,false);h.click(0,'other',{directory:true,global:true});h.click(0,'image',{external:true});assert.equal(events(h,'nav_click').length,1);
});
test('hidden prerenders produce no layout/exposure until visible',()=>{
 const h=setup({hidden:true});h.intersect(0,1);h.advance(3000);assert.equal(h.sent.length,0);h.visibility('visible');assert.equal(events(h,'home_layout_view').length,1);h.advance(1000);assert.ok(events(h,'home_feature_view').length>0);
});
test('missing observer reports unsupported impressions but preserves navigation',()=>{
 const h=setup({observer:false});h.click(0);assert.equal(h.sent[0][2].impression_supported,0);assert.equal(events(h,'nav_click').length,1);assert.equal(events(h,'home_feature_view').length,0);
});
test('unavailable or throwing analytics never blocks clicks; visible retry works',()=>{
 const h=setup({tracking:false});assert.doesNotThrow(()=>h.click(1));h.win.gtag=()=>{throw Error('blocked')};assert.doesNotThrow(()=>h.click(1));h.win.gtag=(...args)=>h.sent.push(args);h.visibility('visible');h.advance(1000);assert.equal(events(h,'home_layout_view').length,1);assert.ok(events(h,'home_feature_view').length>0);
});
test('BFCache restore keeps document identity and does not duplicate counted exposure',()=>{
 const h=setup();h.intersect(0,1);h.advance(1000);h.restore();h.advance(1000);assert.equal(events(h,'home_layout_view').length,1);assert.equal(events(h,'home_feature_view').filter(x=>x[2].feature_id==='incursion-mow').length,1);
 h.cleanup();h.advance(2000);assert.equal(h.root.click,undefined);
});

test('opening a full-resolution image does not count as navigating to its guide',()=>{
  const h=setup();
  h.click(0,'image',{artwork:true});
  assert.equal(events(h,'nav_click').length,0);
  h.click(0,'cta');
  assert.equal(events(h,'nav_click').length,1);
});

test('first-week tile qualifies independently and preserves promotion order on restore', () => {
  const h = setup({firstWeek:true});
  h.tileVisible(.5);
  h.advance(999);
  h.tileClick();
  assert.equal(events(h,'nav_click')[0][2].directory_viewed,0);
  h.tileVisible(.49);
  h.advance(1001);
  assert.equal(events(h,'home_directory_view').length,0);
  h.tileVisible(1);
  h.advance(1000);
  h.tileClick();
  h.restore();
  h.advance(1100);
  const views = events(h,'home_directory_view');
  assert.equal(views.length,1);
  const v = views[0][2], c = events(h,'nav_click')[1][2];
  assert.equal(v.home_view_id,c.home_view_id);
  assert.equal(v.destination,'/beginner-guide/');
  assert.equal(v.directory_id,'first_week');
  assert.equal(c.directory_viewed,1);
  assert.equal(c.nav_location,'home_directory');
  assert.equal(c.directory_id,v.directory_id);
  assert.equal(v.feature_count,4);
  assert.equal('feature_id' in v || 'feature_position' in c,false);
  h.click(1);
  assert.equal(events(h,'nav_click').at(-1)[2].feature_position,2);
  h.click(0,'other',{directory:true});
  assert.equal('directory_id' in events(h,'nav_click').at(-1)[2],false);
});
test('icon-only links keep their accessible feature name', () => {
  const h = setup();
  h.click(0, 'image', { accessible: 'Game Update 1.45' });
  const [click] = events(h, 'nav_click');
  assert.equal(click[2].link_text, 'Game Update 1.45');
  assert.equal(click[2].link_area, 'image');
});
