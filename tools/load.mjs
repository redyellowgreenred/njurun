// Run from an isolated copy of the game test tree. No cloud adapter or DSN.
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {sandbox}=await import(resolve('tests/hall-local.mjs'))
const {fixture}=await import(resolve('tests/wallet-fixture.mjs'))
const {prepareShuffle}=await import(resolve('tests/shuffle-local.mjs'))
const {pool,close}=await sandbox(57143)
try{
 assert.equal(pool.options.host,'127.0.0.1')
 const q=async(s,a)=>(await pool.query(s,a)).rows
 const fs=await import('node:fs')
 for(const f of ['gulou','accounts'])await q(fs.readFileSync('cloud/'+f+'.sql','utf8'))
 await fixture(pool);await prepareShuffle(pool)
 await q("insert into njurun.players(uid,nickname,best) values('demo0','试跑同学',555)")
 console.log(JSON.stringify(await q('show server_version')))
 for(const concurrency of [1,8,32]){
 const runs=await q("insert into nju_shuffle.rounds(uid,campus,seed,opened,stock) select 'demo0','xianlin',17,now()-interval '5 minutes',13 from generate_series(1,200) returning ticket")
 const jobs=[...runs,...runs],ms=[]
 let errors=0
 const cpu=process.cpuUsage(),t=performance.now()
 await Promise.all(Array.from({length:concurrency},async()=>{
 while(jobs.length){
 const {ticket}=jobs.pop(),start=performance.now()
 try{
 const [r]=await q("select public.nju_shuffle('demo0','settle',$1::jsonb) result",[{ticket,campus:'xianlin',m:1000,tokens:7,bikes:0}])
 assert.equal(r.result.score,1070)
 }catch(e){if(!errors++)console.error(e.message)}
 ms.push(performance.now()-start)
 }
 }))
 const elapsed=performance.now()-t,used=process.cpuUsage(cpu)
 ms.sort((a,b)=>a-b)
 console.log(JSON.stringify({concurrency,requests:ms.length,errors,rps:400000/elapsed,p50:ms[199],p95:ms[379],p99:ms[395],clientCpuMs:(used.user+used.system)/1000,rssMiB:process.memoryUsage().rss/1048576}))
 assert.equal(errors,0)
 }
 const [row]=await q("select tokens::int as n,(select count(*)::int from nju_shuffle.rounds where finished is not null) as runs from rank_replay.wallets where actor='demo0'")
 assert.deepEqual(row,{n:84526+600*7,runs:600})
 const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
 const c=await pool.connect()
 try{
 await c.query('begin isolation level repeatable read')
 for(const [i,table] of ['rank_replay.wallets','nju_shuffle.rounds','nju_shuffle.best','njurun.players'].entries()){
 const read=async name=>(await c.query('select to_jsonb(t) v from '+name+' t order by 1')).rows
 const snap=await read(table),blob=JSON.stringify(snap.map(x=>x.v))
 await c.query('create temp table check'+i+' (like '+table+') on commit drop')
 await c.query('insert into check'+i+' select * from jsonb_populate_recordset(null::'+table+',$1)',[blob])
 assert.equal(hash(await read('check'+i)),hash(snap))
 console.log(JSON.stringify({table,rows:snap.length,roundTrip:true}))
 }
 }finally{await c.query('rollback');c.release()}
}finally{await close()}
