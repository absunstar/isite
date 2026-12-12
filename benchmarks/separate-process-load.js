'use strict';
const assert=require('node:assert/strict'),os=require('node:os'),http=require('node:http');
const {fork}=require('node:child_process'),{performance}=require('node:perf_hooks');
assert.ok(process.getuid()!==0&&Object.values(os.networkInterfaces()).flat().every(a=>a.internal),'Requires unprivileged loopback-only namespace');
assert.equal(process.env.ISITE_LOAD_QA,'disposable');
const mem=()=>{const m=process.memoryUsage();return {rssMiB:+(m.rss/1048576).toFixed(2),heapMiB:+(m.heapUsed/1048576).toFixed(2),externalMiB:+(m.external/1048576).toFixed(2)};};
if(process.argv[2]==='server'){
 const site=require('../index')({name:'separate-load-qa',apps:false,stdin:false,help:false,log:false,mongodb:{enabled:false},security:{enabled:false},session:{enabled:false,save:false,storage:'file'},https:{enabled:false}});
 site.get({name:'/qa/:id',public:true},(req,res)=>res.json({id:req.params.id}));
 const server=http.createServer(site.routing.handleServer);server.listen(0,'127.0.0.1',()=>process.send({port:server.address().port,memory:mem()}));
 process.on('message',m=>{if(m==='sample')process.send({memory:mem()});if(m==='stop'){server.closeAllConnections?.();server.close(()=>process.exit(0));}});process.on('disconnect',()=>process.exit(0));
}else(async()=>{
 const child=fork(__filename,['server'],{execArgv:['--max-old-space-size=256'],stdio:['ignore','ignore','inherit','ipc']});
 const recv=()=>new Promise((resolve,reject)=>{const t=setTimeout(()=>{cleanup();reject(Error('child timeout'));},5000);const done=m=>{cleanup();resolve(m)};const fail=()=>{cleanup();reject(Error('child exited'))};function cleanup(){clearTimeout(t);child.off('message',done);child.off('exit',fail)}child.once('message',done);child.once('exit',fail);});
 const sample=async()=>{const p=recv();child.send('sample');return (await p).memory;};
 try{const ready=await recv();const base='http://127.0.0.1:'+ready.port;let id=0;async function run(seconds,concurrency){const start=performance.now(),deadline=start+seconds*1000;let count=0;const hist=[];await Promise.all(Array.from({length:concurrency},async()=>{while(performance.now()<deadline){const n=id++,t=performance.now();const r=await fetch(base+'/qa/'+n,{signal:AbortSignal.timeout(5000)});assert.equal(r.status,200);assert.equal(String((await r.json()).id),String(n));hist.push(performance.now()-t);count++;}}));hist.sort((a,b)=>a-b);const elapsed=(performance.now()-start)/1000;return {count,seconds:+elapsed.toFixed(3),rate:+(count/elapsed).toFixed(1),p95Ms:+hist[Math.ceil(hist.length*.95)-1].toFixed(2),...await sample()};}
 await run(2,8);const baseline=await sample();const rounds=[];for(let i=0;i<4;i++){rounds.push(await run(5,16));}await new Promise(r=>setTimeout(r,3000));const idle=await sample();console.log(JSON.stringify({baseline,rounds,totalRequests:rounds.reduce((a,b)=>a+b.count,0),failed:0,idle},null,2));
 }finally{if(child.connected){child.send('stop');child.disconnect();}child.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
