'use strict';
const assert=require('node:assert/strict'), os=require('node:os'), http=require('node:http');
const {performance}=require('node:perf_hooks');
assert.ok(process.getuid()!==0 && Object.values(os.networkInterfaces()).flat().every(a=>a.internal),'Requires unprivileged loopback-only namespace');
assert.equal(process.env.ISITE_LOAD_QA,'disposable');
assert.equal(typeof global.gc,'function','Run with --expose-gc');
const site=require('../index')({name:'load-qa',apps:false,stdin:false,help:false,log:false,mongodb:{enabled:false},security:{enabled:false},session:{enabled:false,save:false,storage:'file'},https:{enabled:false}});
site.get({name:'/qa/:id',public:true},(req,res)=>res.json({id:req.params.id}));
const server=http.createServer(site.routing.handleServer);
const percentile=(a,p)=>a.sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
const memory=()=>{global.gc();const m=process.memoryUsage();return {heapMiB:+(m.heapUsed/1048576).toFixed(2),rssMiB:+(m.rss/1048576).toFixed(2)};};
(async()=>{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const base='http://127.0.0.1:'+server.address().port;
 async function round(total,concurrency){let next=0;const latency=[];const start=performance.now();await Promise.all(Array.from({length:concurrency},async()=>{for(;;){const n=next++;if(n>=total)return;const t=performance.now();const response=await fetch(base+'/qa/'+n,{signal:AbortSignal.timeout(5000)});assert.equal(response.status,200);assert.equal(String((await response.json()).id),String(n));latency.push(performance.now()-t);}}));const sec=(performance.now()-start)/1000;return {requests:total,concurrency,seconds:+sec.toFixed(3),requestsPerSec:+(total/sec).toFixed(1),p50Ms:+percentile(latency,.5).toFixed(2),p95Ms:+percentile(latency,.95).toFixed(2),p99Ms:+percentile(latency,.99).toFixed(2),...memory()};}
 try{await round(300,8);const baseline=memory();const rounds=[];for(let i=0;i<6;i++)rounds.push(await round(1000,16));console.log(JSON.stringify({baseline,rounds,totalRequests:6000,failed:0,final:memory()},null,2));}finally{server.closeAllConnections?.();await new Promise(r=>server.close(r));site.ws?.stopHeartbeat?.();site.diagnostics?.close?.();}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
