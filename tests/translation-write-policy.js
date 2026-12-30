'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
(async () => {
    const site = require('../index')({name:'translation-qa',apps:false,stdin:false,help:false,log:false,mongodb:{enabled:false},security:{enabled:false},session:{enabled:false,save:false,storage:'file',timeout:1,memoryTimeout:1},port:0});
    site.words.add({name:'qa',En:'Original',Ar:'أصلي',id:7,hostList:['trusted']});
    for (const length of [307,1024,1025]) site.words.add({name:'x'.repeat(length),En:'Before',Ar:'قبل'});
    const arabicRows = Array.from({length: 500}, (_, i) => ({name:'arabic-'+i,Ar:'ترجمة عربية '.repeat(40)}));
    arabicRows.forEach(word => site.words.add({...word}));
    site.call(site.strings[9]);
    const server=http.createServer(site.routing.handleServer);
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
    const base='http://127.0.0.1:'+server.address().port;
    let persisted=[],calls=0;
    const post=async(rows,authorized=true,contentType='application/json')=>{const res=await fetch(base+'/x-api/words/save',{method:'POST',headers:{'Content-Type':contentType, 'x-test-authorized':authorized?'yes':'no',connection:'close'},body:JSON.stringify(rows)});return {status:res.status,body:await res.json()};};
    const row=()=>[{name:'qa',En:'Updated',Ar:'محدث',id:999,hostList:['untrusted']}];
    try {
        assert.equal((await post(row())).status,403);
        assert.throws(()=>site.words.configureTranslationWrites({authorize:()=>true}));
        const policy={authorize:req=>req.headers['x-test-authorized']==='yes',persist:async changes=>{calls++;persisted=changes;return true;}};
        site.words.configureTranslationWrites(policy);
        assert.equal((await post(row(),false)).status,403);
        assert.equal((await post([{name:'qa',En:'<invalid>'}])).status,400);
        assert.equal((await post([{name:'qa',En:'##invalid##'}])).status,400);
        assert.equal((await post([{name:'new',En:'New'}])).status,400);
        assert.equal((await post([...row(),...row()])).status,400);
        assert.equal((await post(row(),true,'text/plain')).status,415);
        assert.equal((await post(arabicRows)).body.count,0);
        assert.equal(calls,0);
        assert.equal(site.words.get('qa').En,'Original');
        site.words.configureTranslationWrites({...policy,persist:async()=>false});
        assert.equal((await post(row())).status,503);
        assert.equal(site.words.get('qa').En,'Original');
        site.words.configureTranslationWrites(policy);
        const result=await post(row());assert.equal(result.status,200);assert.equal(result.body.done,true);assert.equal(result.body.count,1);
        assert.deepEqual(persisted,[{name:'qa',Ar:'محدث',En:'Updated'}]);assert.ok(Object.isFrozen(persisted)&&Object.isFrozen(persisted[0]));
        assert.equal(site.words.get('qa').En,'Updated');assert.equal(site.words.get('qa').id,7);assert.deepEqual(site.words.get('qa').hostList,['trusted']);
        assert.equal((await post(row())).body.count,0);assert.equal(calls,1);
        for (const length of [307,1024]) {
            const name='x'.repeat(length);
            const saved=await post([...row(),{name,En:'After'}]);
            assert.equal(saved.body.count,1);
            assert.equal(site.words.get(name).En,'After');
        }
        assert.equal((await post([{name:'x'.repeat(1025),En:'After'}])).status,400);
        site.words.configureTranslationWrites({...policy,authorize:async()=>{throw Error('synthetic');}});
        assert.equal((await post(row())).status,503);
        site.words.configureTranslationWrites(null);
        assert.equal((await post(row())).status,403);
        console.log('PASS translation policy: default denial, authorization, validation, persistence, metadata preservation, no-op and revocation');
    } finally {server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve));site.ws?.stopHeartbeat?.();site.scheduler?.clear?.();site.diagnostics?.close?.();}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
