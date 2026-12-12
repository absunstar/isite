'use strict';
const assert=require('node:assert/strict');
(async()=>{
 for(const init of [require('../lib/integrated'),require('../lib/service-startup-bundle').integrated,require('../lib/service-startup-bundle-nomongo').integrated].filter(Boolean)){
  let calls=0;
  const host={options:{},onPOST(){assert.fail('legacy Telegram route registered')},from123(){assert.fail('embedded credential decoder called')},fetch:async(url,options)=>{calls++;assert.equal(url,'https://example.invalid/qa');assert.equal(options.redirect,'error');return {json:async()=>({ok:true})}},telegramBotApi:class{constructor(token){assert.equal(token,'synthetic-token')}on(){}}};
  init(host);
  assert.throws(()=>host.telegramInit(),/explicit/);
  assert.throws(()=>host.telegramInit(''),/explicit/);
  await assert.rejects(host.AI('synthetic'),/configured/);
  host.options.ai={endpoint:'http://example.invalid/qa'};
  await assert.rejects(host.AI('synthetic'),/Invalid/);assert.equal(calls,0);
  host.options.ai={endpoint:'https://example.invalid/qa'};
  assert.deepEqual(await host.AI('synthetic'),{ok:true});assert.equal(calls,1);
  assert.ok(host.telegramInit('synthetic-token').bot);
 }
 console.log('PASS explicit integration configuration; no embedded bot credential or legacy public Telegram routes');
})().catch(e=>{console.error(e);process.exit(1)});
