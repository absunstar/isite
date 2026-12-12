'use strict';
const assert=require('node:assert/strict'), os=require('node:os'), path=require('node:path');
const {randomUUID}=require('node:crypto'),{performance}=require('node:perf_hooks');
assert.ok(process.getuid()!==0&&Object.values(os.networkInterfaces()).flat().every(a=>a.internal),'Requires unprivileged loopback-only namespace');
assert.equal(process.env.ISITE_CONSUMER_QA,'disposable');
const root=process.argv[2];assert.ok(root&&path.isAbsolute(root));
const db='isite_qa_'+randomUUID().replaceAll('-','');
const site=require('../index')({name:'collection-load-qa',apps:false,stdin:false,help:false,log:false,mongodb:{enabled:true,url:'mongodb://127.0.0.1:27927',db},security:{enabled:true,users:[]},session:{enabled:false,save:false,storage:'file'},https:{enabled:false},dir:process.env.HOME});
const invoke=(fn,...args)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('callback timeout')),8000);fn(...args,(e,r)=>{clearTimeout(timer);e?reject(e):resolve(r);});});
async function batch(count,work){for(let i=0;i<count;i+=8)await Promise.all(Array.from({length:Math.min(8,count-i)},(_,j)=>work(i+j)));}
(async()=>{const results=[];for(const modulePath of ['appsHmis/patients','appsAccounting/accountsGuide','appsInventories/salesInvoices']){
 const target=path.join(root,modulePath);site.importApp(target);const app=site.getApp(path.basename(target));assert.ok(app&&app.$collection);const count=40, id=i=>980000+i;
 const find=i=>invoke(app.$collection.find.bind(app.$collection),{id:id(i)});
 const start=performance.now();await batch(count,async i=>{await invoke(app.add.bind(app),{id:id(i),name:'Synthetic QA '+i,active:true});});
 await batch(count,async i=>assert.equal((await find(i)).name,'Synthetic QA '+i));
 await batch(count,async i=>{await invoke(app.update.bind(app),{id:id(i),name:'Updated QA '+i,active:true});});
 await batch(count,async i=>assert.equal((await find(i)).name,'Updated QA '+i));
 await batch(count,async i=>{await invoke(app.delete.bind(app),{id:id(i)});});
 await batch(count,async i=>assert.equal((await invoke(app.$collection.findMany.bind(app.$collection),{where:{id:id(i)}})).length,0));
 results.push({module:modulePath,records:count,callbackOperations:count*6,concurrency:8,elapsedMs:+(performance.now()-start).toFixed(1)});
 }console.log(JSON.stringify({results,totalRecords:120,totalOperations:720,failed:0,scope:'collection and application callbacks only; not authenticated business workflows'},null,2));
})().then(()=>{site.diagnostics?.close?.();site.ws?.stopHeartbeat?.();process.exit(0)},e=>{console.error(e);process.exit(1)});
