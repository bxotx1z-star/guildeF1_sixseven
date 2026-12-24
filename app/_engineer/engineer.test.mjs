import assert from 'node:assert/strict';
import test from 'node:test';
import {simulate,preset,compare} from './strategy.ts';
import {parseCar,nearest,createOpenF1} from './openf1.ts';

const base={laps:10,base:85,pit:20,rain:0,wetness:'damp',temperature:32,traffic:0,caution:0,cautionType:'SC',wear:1};
test('same configuration is deterministic and produces ordered totals',()=>{
 const plan=preset(10,1,'Soft'), a=simulate(base,plan);
 assert.deepEqual(simulate(base,plan),a);
 assert.ok(a.rows.every((row,i)=>!i||row.total>a.rows[i-1].total));
 assert.equal(a.rows[5].age,1);
});
test('degradation rises with age and wear',()=>{
 const plan=preset(10,0,'Hard');
 const normal=simulate(base,plan),heavy=simulate({...base,wear:2},plan);
 assert.ok(normal.rows[9].degradation>normal.rows[4].degradation);
 assert.ok(heavy.rows[9].degradation>normal.rows[9].degradation);
});
test('pit loss only on start of new stint and SC reduces relative loss',()=>{
 const plan=preset(10,1,'Medium');
 assert.equal(simulate(base,plan).pitLoss,20);
 const caution=simulate({...base,caution:6},plan);
 assert.equal(caution.pitLoss,11);
 assert.equal(caution.rows[5].stop,true);
});
test('invalid order/NaN are rejected and comparison preserves output order',()=>{
 assert.throws(()=>simulate(base,[{end:3,tyre:'Hard'},{end:2,tyre:'Wet'},{end:10,tyre:'Medium'}]));
 assert.throws(()=>simulate({...base,pit:NaN},preset(10,1,'Hard')));
 assert.deepEqual(compare(base,[0,1,2].map(n=>preset(10,n,'Hard'))).map(r=>r.pitLoss),[0,20,40]);
 assert.equal(simulate(base,preset(10,0,'Hard')).needsSecondDry,true);
});
test('car parsing rejects malformed collections and ignores wrong scope and null samples',()=>{
 const start=Date.parse('2024-01-01T12:00:00Z');
 const row={date:new Date(start+300).toISOString(),session_key:7,driver_number:1,speed:249};
 assert.throws(()=>parseCar({},start,start+1000,7,1));
 const rows=parseCar([row,{...row,driver_number:2},{...row,date:'wrong'},null],start,start+1000,7,1);
 assert.equal(rows.length,1);
 assert.equal(rows[0].rpm,null);
 assert.equal(rows[0].t,.3);
});
test('timestamp cursor skips gaps and never invents interpolated data',()=>{
 const rows=[{t:.8},{t:1},{t:4}];
 assert.equal(nearest(rows,.95)?.t,1);
 assert.equal(nearest(rows,2),undefined);
 assert.equal(nearest([],0),undefined);
});
test('API deduplicates and caches recent requests and honors 429 Retry-After',async()=>{
 let time=Date.parse('2025-01-02'),calls=0;
 const api=createOpenF1({now:()=>time,fetcher:async()=>{calls++;return calls===1?
  Response.json([{year:2024,meeting_key:9,meeting_name:'Test'}]):new Response(null,{status:429,headers:{'Retry-After':'30'}});}});
 assert.deepEqual(await Promise.all([api.meetings(2024),api.meetings(2024)]),[[{year:2024,meeting_key:9,meeting_name:'Test'}],[{year:2024,meeting_key:9,meeting_name:'Test'}]]);
 await api.meetings(2024);assert.equal(calls,1);
 time+=800;
 await assert.rejects(api.meetings(2023),/429/);
 await assert.rejects(api.meetings(2023),/ขีดจำกัด/);
 assert.equal(calls,2);
});
test('malformed upstream collection is rejected without caching',async()=>{
 let time=Date.parse('2025-01-02'),calls=0;
 const api=createOpenF1({now:()=>time,fetcher:async()=>{calls++;return Response.json({error:'invalid'});}});
 await assert.rejects(api.meetings(2024));
 time+=500;
 await assert.rejects(api.meetings(2024));
 assert.equal(calls,2);
});
