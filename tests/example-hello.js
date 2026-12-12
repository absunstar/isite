'use strict';
const assert=require('node:assert/strict');
const server=require('../examples/hello');
server.listen(0,'127.0.0.1',async()=>{
 try{const r=await fetch('http://127.0.0.1:'+server.address().port+'/hello');assert.equal(r.status,200);assert.deepEqual(await r.json(),{message:'Hello from iSite'});console.log('PASS runnable local example');server.close(()=>process.exit(0));}
 catch(e){console.error(e);server.close(()=>process.exit(1));}
});
