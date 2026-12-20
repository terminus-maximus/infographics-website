import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyPractice, makeStore, validPractice } from '../src/components/skill-academy/progress.ts';
import { createDaily, lineup } from '../src/components/skill-academy/daily.ts';

function device(){
  const values=new Map();
  return {values,getItem(key){return values.get(key)??null},setItem(key,value){values.set(key,value)}};
}
const miss={attempts:1,selected:0,firstChoice:0,firstCorrect:false,assisted:false,solved:false,misses:1};
const hit={attempts:1,selected:1,firstChoice:1,firstCorrect:true,assisted:false,solved:true,misses:0};

test('practice persists the same attempt between routes, including reveal, without changing the first answer',()=>{
  const d=device();
  const a=makeStore(d);
  a.save('missiles',miss,1,true);
  assert.deepEqual(makeStore(d).current('missiles').state,miss);
  const b=makeStore(d);
  b.save('missiles',{...miss,attempts:2,misses:2,selected:2},1,true);
  b.save('missiles',{...miss,attempts:2,misses:2,assisted:true,shown:true,selected:1},1);
  const shown=a.current('missiles');
  assert.equal(shown.cleared,false);
  assert.ok(shown.state.shown && shown.state.assisted);
  b.save('missiles',{...hit,attempts:3,misses:2},1,true);
  assert.deepEqual(a.current('missiles').state,{...hit,firstChoice:0,firstCorrect:false,assisted:true,attempts:3,misses:2});
  assert.ok(a.current('missiles').cleared);
});

test('a rerun resets the attempt only, keeps the clear and never overwrites a newer run from an old tab',()=>{
  const s=makeStore(device());
  s.save('one',hit,1,true);s.save('two',miss,1,true);
  s.repeat('one');s.save('one',miss,1,true);
  assert.deepEqual(s.current('one'),{run:2,cleared:true});
  assert.deepEqual(s.current('two').state,miss);
  s.save('one',miss,2,true);s.save('one',hit,1,true);
  assert.deepEqual(s.current('one'),{run:2,cleared:true,state:miss});
  s.repeat('one');assert.equal(s.current('one').run,3);
});

test('sequential stale tabs give exactly one first answer and preserve two misses through a stale solve',()=>{
  const d=device(),a=makeStore(d),b=makeStore(d);
  a.save('missiles',miss,1,true);b.save('missiles',miss,1,true);
  a.save('missiles',hit,1,true);
  const {state}=b.current('missiles');
  assert.equal(state.attempts,3);assert.equal(state.misses,2);
  assert.equal(state.firstCorrect,false);assert.equal(state.firstChoice,0);assert.equal(state.solved,true);
  b.save('missiles',miss,1,true);
  assert.equal(a.current('missiles').state.solved,true);
});

test('disabled or lost storage preserves in-page progress, even after a successful earlier read',()=>{
  const d=device(),s=makeStore(d);
  s.save('missiles',miss,1,true);
  const b=makeStore(d);
  assert.equal(b.current('missiles').state.misses,1);
  d.getItem=()=>{throw Error('revoked')};
  assert.deepEqual(b.current('missiles').state,miss);
  assert.equal(b.persistent(),false);
  b.save('missiles',hit,1,true);
  assert.equal(b.current('missiles').state.firstCorrect,false);
  const ephemeral=makeStore(undefined);
  ephemeral.save('missiles',miss,1,true);
  assert.deepEqual(ephemeral.current('missiles').state,miss);
  assert.deepEqual(makeStore(undefined).current('missiles'),emptyPractice());
  const quota=makeStore({getItem:()=>null,setItem(){throw Error('full')}});
  quota.save('one',hit,1,true);
  assert.ok(quota.current('one').cleared && !quota.persistent());
});

test('corrupt or explicitly removed records never reappear or lock a player out',()=>{
  const d=device(),s=makeStore(d);
  for(const raw of ['broken','null','{}','{"run":0,"cleared":true}','{"run":2,"cleared":true,"state":{"selected":99}}']){
    d.values.set('tm.practice.v1.one',raw);
    assert.deepEqual(s.current('one'),emptyPractice());
  }
  s.save('one',hit,1,true);assert.ok(s.current('one').cleared);
  d.values.clear();assert.deepEqual(s.current('one'),emptyPractice());
  d.getItem=()=>{throw Error('revoked')};
  assert.deepEqual(s.current('one'),emptyPractice());
  assert.equal(validPractice({run:1,cleared:true,state:{...hit,misses:-1}}),false);
  assert.equal(validPractice({run:1,cleared:true,state:{...hit,firstChoice:9000}}),false);
});

test('daily deduplicates stale first attempts independently of the practice record',()=>{
  const d=device(),s=makeStore(d),day='2026-12-20',key=lineup(day)[0];
  s.save(key,hit,1,true);
  const a=createDaily(s),b=createDaily(makeStore(d));
  function play(engine,state){return engine.record(day,{action:'answer',key,mirrored:false,choice:state.selected,correct:state.firstCorrect,state})}
  play(a,miss);play(b,miss);const after=play(a,hit);
  assert.deepEqual(after.results,[false,null,null,null,null]);
  assert.equal(after.answered,1);
  assert.equal(after.maps[key].state.attempts,3);
  assert.equal(after.maps[key].state.misses,2);
  assert.ok(after.maps[key].state.solved);
  assert.ok(s.current(key).state.firstCorrect);
});
