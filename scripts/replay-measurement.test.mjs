import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const text=fs.readFileSync(new URL('../src/pages/replay-library/index.astro',import.meta.url),'utf8');
const code=text.slice(text.indexOf('    let lastTrackedFilter = "";'),text.indexOf('    form.addEventListener("input"',text.indexOf('    let lastTrackedFilter = "";')));
function setup() {
  const sent=[],handlers={},timers=new Map();let sequence=0,timer=0;
  class Element { constructor(id){this.dataset={replayId:id};} closest(){return this;} }
  const youtube={id:'youtube:a',source:'youtube',videoId:'abcdefghijk',boss:'Avatar',team:'Neuro',tier:'L4',creator:'Test',videoUrl:'https://youtu.be/abcdefghijk'};
  const raidman={id:'raidman:b',source:'raidman',boss:'Avatar',team:'Neuro',tier:'L4',creator:'Test',videoUrl:'https://example.invalid/replay/b'};
  const ctx={window:{gtag:(...args)=>sent.push(args),crypto:{randomUUID:()=>`view-${++sequence}`},location:{pathname:'/replay-library'}},document:{addEventListener:(event,fn)=>handlers[event]=fn},Element,
    replayLibraryData:{replays:[youtube,raidman]},state:{unknownBoss:false},filters:{},rows:[youtube,raidman],
    getActiveFilters:()=>ctx.filters,filterReplays:()=>ctx.rows,sortReplays:x=>x,
    updateDependentFilters(){},applyFiltersToControls(){},updateSortHeaders(){},updateStatistics(){},updateResults(){},writeFiltersToUrl(){},
    setTimeout:fn=>{timers.set(++timer,fn);return timer;},clearTimeout:id=>timers.delete(id)};
  vm.createContext(ctx);vm.runInContext(code+'\nglobalThis.runRender=render;',ctx);
  return {ctx,sent,render:options=>ctx.runRender(options),click:id=>handlers.click({target:new Element(id)}),flush:()=>{const jobs=[...timers.values()];timers.clear();jobs.forEach(fn=>fn());}};
}
test('one rendered-state event per distinct filter/results state',()=>{
 const h=setup();h.render();h.render();assert.equal(h.sent.length,1);assert.equal(h.sent[0][1],'replay_results_view');assert.equal(h.sent[0][2].result_count,2);
 h.ctx.filters={boss:'Avatar'};h.render();assert.equal(h.sent.length,2);assert.notEqual(h.sent[0][2].result_view_id,h.sent[1][2].result_view_id);
});
test('YouTube open and compatibility event share one view, count and position',()=>{
 const h=setup();h.render();h.click('youtube:a');assert.deepEqual(h.sent.map(x=>x[1]),['replay_results_view','replay_open','replay_youtube_click']);
 const p=h.sent[1][2];assert.equal(p.result_view_id,h.sent[0][2].result_view_id);assert.equal(p.result_position,1);assert.equal(p.result_count,2);assert.equal(p.video_id,'abcdefghijk');assert.equal(p.measurement_version,2);
});
test('Raidman open has its source and position without a YouTube event or ID',()=>{
 const h=setup();h.render();h.click('raidman:b');assert.equal(h.sent.length,2);const p=h.sent[1][2];assert.equal(p.replay_source,'raidman');assert.equal(p.result_position,2);assert.equal('video_id' in p,false);
});
test('stale or unrendered result links cannot emit mismatched opens',()=>{
 const h=setup();h.ctx.rows=[h.ctx.replayLibraryData.replays[0]];h.render();h.click('raidman:b');assert.equal(h.sent.length,1);
});
test('filter changes debounce and include action, state and zero-result context',()=>{
 const h=setup();h.render();h.ctx.filters={boss:'Missing'};h.ctx.rows=[];h.render({syncUrl:true});h.render({syncUrl:true});h.flush();
 const events=h.sent.filter(x=>x[1]==='replay_filter_apply');assert.equal(events.length,1);assert.equal(events[0][2].filter_action,'apply');assert.equal(events[0][2].result_count,0);assert.ok(events[0][2].result_view_id);assert.equal(h.sent.at(-1)[1],'replay_zero_results');
});
test('initial Avatar results are measured without a user filter event',()=>{
 const h=setup();h.ctx.filters={boss:'Avatar'};h.render();h.flush();
 assert.deepEqual(h.sent.map(x=>x[1]),['replay_results_view']);
});
test('Clear Filters restores Avatar and records an explicit clear action',()=>{
 const h=setup();h.ctx.filters={boss:'Cawl'};h.render();
 h.ctx.state=h.ctx.filters;h.ctx.createDefaultFilterState=()=>({boss:'Avatar'});
 h.ctx.closeAllChoiceMenus=()=>{};h.ctx.heroMenus={};h.ctx.closeHeroMenu=()=>{};
 h.ctx.clearFiltersButton={addEventListener:(_event,handler)=>{h.ctx.clear=handler;}};
 const clearCode=text.slice(text.indexOf('    clearFiltersButton.addEventListener("click"'),text.indexOf('    window.addEventListener("popstate"'));
 vm.runInContext(clearCode,h.ctx);h.ctx.clear();h.flush();
 assert.equal(h.ctx.filters.boss,'Avatar');assert.equal(h.sent.at(-1)[2].filter_action,'clear');
 assert.ok(!h.sent.some(x=>x[1]==='replay_zero_results'));
});
test('choosing All Bosses is a filter action even with no active constraints',()=>{
 const h=setup();h.render({syncUrl:true});h.flush();assert.equal(h.sent.at(-1)[2].filter_action,'apply');
});
test('tracking unavailable does not prevent rendering and retries once available',()=>{
 const h=setup(),gtag=h.ctx.window.gtag;delete h.ctx.window.gtag;h.render();assert.equal(h.sent.length,0);h.ctx.window.gtag=gtag;h.render();assert.equal(h.sent.length,1);
});
test('browsers without randomUUID still get a nonempty view identifier',()=>{
 const h=setup();delete h.ctx.window.crypto;h.render();assert.ok(h.sent[0][2].result_view_id);
});

test('result boss represents the chosen filter even for empty and unknown states', () => {
  const h = setup();
  h.ctx.rows = [];
  h.ctx.filters = {boss:'Hive Tyrant'};
  h.render();
  h.ctx.filters = {};
  h.render();
  h.ctx.state.unknownBoss = true;
  h.render();
  h.render();
  assert.deepEqual(h.sent.map(x=>x[2].boss),['Hive Tyrant','all','unknown']);
  assert.equal(new Set(h.sent.map(x=>x[2].result_view_id)).size,3);
});
test('one intentional open per action, with a distinct ID for a deliberate repeat', () => {
  const h = setup();
  h.ctx.filters = {boss:'Avatar'};
  h.render();
  h.click('youtube:a');
  h.click('raidman:b');
  const opens = () => h.sent.filter(e=>e[1]==='replay_open').map(e=>e[2]);
  assert.deepEqual(opens().map(x=>x.replay_source),['youtube','raidman']);
  assert.equal(h.sent[2][2].replay_open_id,opens()[0].replay_open_id);
  h.click('youtube:a');
  assert.equal(new Set(opens().map(x=>x.replay_open_id)).size,3);
  assert.ok(opens().every(x=>x.replay_open_id && x.result_view_id===h.sent[0][2].result_view_id));
});
test('blocked result cannot attribute a click to a previous view', () => {
  const h = setup(), gtag = h.ctx.window.gtag;
  h.render();
  h.ctx.filters = {boss:'Avatar'};
  h.ctx.window.gtag = () => { throw Error('blocked'); };
  assert.doesNotThrow(()=>h.render({syncUrl:true}));
  h.ctx.window.gtag = gtag;
  h.flush();
  h.click('youtube:a');
  assert.equal(h.sent.length,1);
  h.render();
  h.click('raidman:b');
  assert.deepEqual(h.sent.map(e=>e[1]),['replay_results_view','replay_results_view','replay_open']);
});
