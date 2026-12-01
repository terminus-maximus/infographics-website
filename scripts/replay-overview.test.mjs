import test from 'node:test';
import assert from 'node:assert/strict';
import { replayOverview } from '../src/lib/replayOverview.ts';
test('overview counts approved input, uses distinct bosses, and chooses stable complete examples',()=>{
 const row=(id,boss,date,source='youtube',heroes=['A','B','C','D','E'])=>({id,boss,bossLongName:boss,publishedAtTimestamp:date,source,heroes});
 const rows=[row('a','Cawl',1),row('c','Cawl',3,'raidman',['A']),row('b','Cawl',2,'raidman'),row('d','Avatar',2)];
 const result=replayOverview(rows);
 assert.equal(result.total,4);assert.equal(result.youtube,2);assert.equal(result.raidman,2);
 assert.deepEqual(result.examples.map(x=>x.id),['d','b']);assert.equal(result.latest.id,'c');
 assert.deepEqual(replayOverview([...rows].reverse()).examples,result.examples);
 assert.equal(replayOverview([]).latest,null);
});
