'use strict';
const assert = require('node:assert/strict');
const old = String.prototype.like;
String.prototype.like = function (pattern) { return this.toLowerCase().endsWith(pattern.slice(1).toLowerCase()); };
const envs=['ISITE_EGYTAG_MAIL_API_KEY','ISITE_SOCIAL_BROWSER_MAIL_API_KEY'];
const saved=envs.map(key=>process.env[key]);
for(const key of envs) delete process.env[key];
async function test(init,legacyBundle=false){
  let called;
  const site={options:{mail:{}},fetch:async(url,options)=>{called={url,options}; return {json:async()=>({done:true})};}};
  init(site);
  const send=from=>new Promise((resolve,reject)=>site.sendFreeMail({from,to:'test@example.invalid',subject:'fixture',message:'fixture'},(err,result)=>err?reject(err):resolve(result)));
  assert.deepEqual(await send('no-reply@egytag.com'),{done:true});
  assert.equal(called.url,'http://emails.egytag.com/api/emails/add');
  assert.equal(called.options.headers['X-Temp-Mail-API-Key'],undefined);
  assert.equal(JSON.parse(called.options.body).source,'isite');
  await send('no-reply@social-browser.com');
  assert.equal(called.url,legacyBundle?'http://emails.egytag.com/api/emails/add':'http://emails.social-browser.com/api/emails/add');
  assert.equal(JSON.parse(called.options.body).from,legacyBundle?'no-reply@egytag.com':'no-reply@social-browser.com');
  site.options.mail.egytagApiKey='fixture-egytag';
  site.options.mail.socialBrowserApiKey='fixture-social';
  await send('no-reply@egytag.com');
  assert.equal(called.url,'https://emails.egytag.com/api/emails/add');
  assert.equal(called.options.headers['X-Temp-Mail-API-Key'],'fixture-egytag');
  assert.equal(called.options.redirect,'error');
  assert(!called.options.body.includes('fixture-egytag'));
  await send('no-reply@social-browser.com');
  assert.equal(called.url,'https://emails.social-browser.com/api/emails/add');
  assert.equal(called.options.headers['X-Temp-Mail-API-Key'],'fixture-social');
  delete site.options.mail.socialBrowserApiKey;
  await send('no-reply@social-browser.com');
  assert.equal(called.options.headers['X-Temp-Mail-API-Key'],undefined);
  process.env.ISITE_SOCIAL_BROWSER_MAIL_API_KEY='fixture-env';
  await send('no-reply@social-browser.com');
  assert.equal(called.options.headers['X-Temp-Mail-API-Key'],'fixture-env');
  delete process.env.ISITE_SOCIAL_BROWSER_MAIL_API_KEY;
  const client=site.createTempMailClient({server:'egytag'});
  for(const [call,route] of [[()=>client.generate(),'/generate-new-email'],[()=>client.inbox('box@example.test','owner',100),'/api/temp-mail/inbox'],[()=>client.read('box@example.test','owner','guid'),'/api/temp-mail/message'],[()=>client.delete('box@example.test','owner','guid'),'/api/temp-mail/delete'],[()=>client.send({from:'sender@example.test'}),'/api/emails/add']]){
    await call();assert.equal(called.url,'https://emails.egytag.com'+route);assert.equal(called.options.headers['X-Temp-Mail-API-Key'],'fixture-egytag');assert.equal(called.options.redirect,'error');
  }
  assert.throws(()=>site.createTempMailClient({server:'https://example.invalid'}),/Unknown/);
  assert.throws(()=>client.inbox('box@example.test',''),/ownerToken/);
  let requests=0;
  site.fetch=async()=>{requests++; return {json:async()=>({done:false,error:'INVALID_INTEGRATION_KEY'})};};
  await assert.rejects(client.generate(),e=>e.code==='INVALID_INTEGRATION_KEY');
  assert.equal(requests,1);requests=0;
  const rejected=await send('no-reply@egytag.com');
  assert.equal(rejected.done,false);assert.equal(requests,1);
}
(async()=>{
  await test(require('../lib/email'));
  await test(require('../lib/service-startup-bundle').email,true);
  await test(require('../lib/service-startup-bundle-nomongo').email,true);
  console.log('iSite legacy/keyed email API contracts (module/full/no-Mongo): PASS');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{ if(old===undefined) delete String.prototype.like; else String.prototype.like=old; envs.forEach((k,i)=>saved[i]===undefined?delete process.env[k]:process.env[k]=saved[i]);});
