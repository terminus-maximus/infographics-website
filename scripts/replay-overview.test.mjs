import test from 'node:test';
import assert from 'node:assert/strict';
import { replayOverview } from '../src/lib/replayOverview.ts';
test('overview counts approved input and distinct bosses, with a stable latest source date',()=>{
 const row=(id,boss,date,source='youtube',heroes=['A','B','C','D','E'])=>({id,boss,bossLongName:boss,publishedAtTimestamp:date,source,heroes,map:boss+"_01"});
 const rows=[row('a','Cawl',1),row('c','Cawl',3,'raidman',['A']),row('b','Cawl',2,'raidman'),row('d','Avatar',2)];
 const result=replayOverview(rows);
 assert.equal(result.total,4);assert.equal(result.youtube,2);assert.equal(result.raidman,2);
 assert.deepEqual(result.bosses,[{boss:'Avatar',name:'Avatar',count:1},{boss:'Cawl',name:'Cawl',count:3}]);
 assert.equal(result.latest.id,'c');
 assert.equal(result.uniqueMaps,2);
 assert.equal(replayOverview([{...rows[0],map:'Unmapped'},{...rows[1],map:''}]).uniqueMaps,0);
 assert.deepEqual(replayOverview([...rows].reverse()),result);
 assert.equal(replayOverview([]).latest,null);
});
