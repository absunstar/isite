'use strict';
const assert = require('node:assert/strict');
const old = String.prototype.like;
String.prototype.like = function (pattern) { return this.toLowerCase().endsWith(pattern.slice(1).toLowerCase()); };
const envs=['ISITE_EGYTAG_MAIL_API_KEY','ISITE_SOCIAL_BROWSER_MAIL_API_KEY','ISITE_EGYTAG_MAIL_API_KEY_123','ISITE_SOCIAL_BROWSER_MAIL_API_KEY_123'];
const saved=envs.map(key=>process.env[key]);
for(const key of envs) delete process.env[key];
async function test(init,legacyBundle=false){
  let called;
  const site={options:{mail:{}},fetch:async(url,options)=>{called={url,options}; return {json:async()=>({done:true})};}};
  require('../object-options/lib/fn.js')(site);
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
  const fixture='tmk_'+'A'.repeat(43);
  const encoded=site.to123(fixture);
  assert.notEqual(encoded,fixture);assert.equal(site.from123(encoded),fixture);
  delete site.options.mail.egytagApiKey;
  site.options.mail.egytagApiKey123=encoded;
  await send('no-reply@egytag.com');assert.equal(called.options.headers['X-Temp-Mail-API-Key'],fixture);
  await site.createTempMailClient({server:'egytag'}).generate();assert.equal(called.options.headers['X-Temp-Mail-API-Key'],fixture);
  await site.createTempMailClient({server:'social-browser',apiKey123:encoded}).generate();assert.equal(called.options.headers['X-Temp-Mail-API-Key'],fixture);
  assert.throws(()=>site.createTempMailClient({apiKey123:'12'}),/Invalid Temp Mail 123/);
  site.options.mail.egytagApiKey123='12';
  await assert.rejects(send('no-reply@egytag.com'),/Invalid Temp Mail 123/);
  delete site.options.mail.egytagApiKey123;
  site.options.mail.egytagApiKey='fixture-egytag';
  site.options.mail.socialBrowserApiKey123='12';
  await send('no-reply@egytag.com');assert.equal(called.options.headers['X-Temp-Mail-API-Key'],'fixture-egytag');
  await assert.rejects(send('no-reply@social-browser.com'),/Invalid Temp Mail 123/);
  delete site.options.mail.socialBrowserApiKey123;
  await site.createTempMailClient({server:'egytag',apiKey123:encoded}).generate();assert.equal(called.options.headers['X-Temp-Mail-API-Key'],fixture);
  let requests=0;
  site.fetch=async()=>{requests++; return {json:async()=>({done:false,error:'INVALID_INTEGRATION_KEY'})};};
  await assert.rejects(client.generate(),e=>e.code==='INVALID_INTEGRATION_KEY');
  assert.equal(requests,1);requests=0;
  const rejected=await send('no-reply@egytag.com');
  assert.equal(rejected.done,false);assert.equal(requests,1);
}
async function testEnvFile(init, useFallback=false){
  const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), util=require('node:util');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'isite-mail-env-'));
  const cwd=process.cwd(), originalParse=util.parseEnv;
  let called;
  const site={options:{mail:{}},fetch:async(url,options)=>{called={url,options};return {json:async()=>({done:true})};}};
  require('../object-options/lib/fn.js')(site);
  init(site);
  const send=from=>new Promise((resolve,reject)=>site.sendFreeMail({from,to:'test@example.invalid',subject:'fixture',message:'fixture'},(err,result)=>err?reject(err):resolve(result)));
  const file=path.join(dir,'.env');
  const key='tmk_'+'A'.repeat(43), other='tmk_'+'B'.repeat(43), rotated='tmk_'+'C'.repeat(43);
  try{
    process.chdir(dir);
    if(useFallback)util.parseEnv=undefined;
    fs.writeFileSync(file,'# test only\nUNRELATED_VAR=ignored\nexport ISITE_EGYTAG_MAIL_API_KEY = "'+key+'" # comment\nISITE_SOCIAL_BROWSER_MAIL_API_KEY='+other+'\n',{mode:0o600});
    await send('no-reply@egytag.com');
    assert.equal(called.url,'https://emails.egytag.com/api/emails/add');
    assert.equal(called.options.headers['X-Temp-Mail-API-Key'],key);
    assert.equal(called.options.redirect,'error');
    assert(!called.options.body.includes(key));
    await send('no-reply@social-browser.com');
    assert.equal(called.url,'https://emails.social-browser.com/api/emails/add');
    assert.equal(called.options.headers['X-Temp-Mail-API-Key'],other);
    await site.createTempMailClient({server:'egytag'}).generate();
    assert.equal(called.options.headers['X-Temp-Mail-API-Key'],key);
    assert.equal(process.env.ISITE_EGYTAG_MAIL_API_KEY,undefined);
    process.env.ISITE_EGYTAG_MAIL_API_KEY=other;
    await send('no-reply@egytag.com');
    assert.equal(called.options.headers['X-Temp-Mail-API-Key'],other);
    site.options.mail.egytagApiKey=rotated;
    await send('no-reply@egytag.com');
    assert.equal(called.options.headers['X-Temp-Mail-API-Key'],rotated);
    delete site.options.mail.egytagApiKey;
    delete process.env.ISITE_EGYTAG_MAIL_API_KEY;
    fs.writeFileSync(file,'ISITE_EGYTAG_MAIL_API_KEY='+rotated+'\n');
    await send('no-reply@egytag.com');
    assert.equal(called.options.headers['X-Temp-Mail-API-Key'],rotated);
    fs.writeFileSync(file,'ISITE_EGYTAG_MAIL_API_KEY_123='+site.to123(key)+'\n');
    await send('no-reply@egytag.com');
    assert.equal(called.options.headers['X-Temp-Mail-API-Key'],key);
    fs.writeFileSync(file,'ISITE_EGYTAG_MAIL_API_KEY_123=12\nISITE_SOCIAL_BROWSER_MAIL_API_KEY='+other+'\n');
    await assert.rejects(send('no-reply@egytag.com'),/Invalid Temp Mail 123/);
    await send('no-reply@social-browser.com');
    assert.equal(called.options.headers['X-Temp-Mail-API-Key'],other);
    fs.unlinkSync(file);
    await send('no-reply@egytag.com');
    assert.equal(called.url,'http://emails.egytag.com/api/emails/add');
    assert.equal(called.options.headers['X-Temp-Mail-API-Key'],undefined);
    console.log('Application .env contract ('+(useFallback?'compat parser':'native parser')+'): PASS');
  }finally{
    util.parseEnv=originalParse;
    delete process.env.ISITE_EGYTAG_MAIL_API_KEY;
    process.chdir(cwd);
    fs.rmSync(dir,{recursive:true,force:true});
  }
}
(async()=>{
  for(const init of [require('../lib/email'),require('../lib/service-startup-bundle').email,require('../lib/service-startup-bundle-nomongo').email]){
    await testEnvFile(init);
    await testEnvFile(init,true);
  }
  await test(require('../lib/email'));
  await test(require('../lib/service-startup-bundle').email,true);
  await test(require('../lib/service-startup-bundle-nomongo').email,true);
  for (const init of [require('../lib/email'), require('../lib/service-startup-bundle').email, require('../lib/service-startup-bundle-nomongo').email]) {
    const logs = [], log = console.log;
    let options, message;
    const site = {options: {mail: {}}, getDateTime: () => new Date(), nodemailer: {
      createTransport(o) {
        options = o;
        return {sendMail(m, cb) { message = m; cb(null, {response: 'PRIVATE_RESPONSE'}); }};
      }
    }};
    console.log = (...args) => logs.push(args.join(' '));
    try {
      init(site);
      site.sendSmptMail({from:'fixture@example.test',to:'sink@example.test',subject:'fixture',message:'PRIVATE_BODY',password:'PRIVATE_PASSWORD'});
      assert.equal(options.logger, false);
      assert.equal(options.debug, false);
      assert.equal(options.auth.pass, 'PRIVATE_PASSWORD');
      assert.equal(message.html, 'PRIVATE_BODY');
      assert(!logs.some(line => line.includes('PRIVATE_')));
      let called = false;
      site.sendSmptMail({from:'fixture@example.test',to:'sink@example.test',subject:'fixture',message:'fixture'}, (err, result) => {
        assert.ifError(err);
        assert.equal(result.response, 'PRIVATE_RESPONSE');
        called = true;
      });
      assert(called);
    } finally { console.log = log; }
  }
  console.log('SMTP log redaction and legacy callback contract (3 variants): PASS');
  console.log('iSite legacy/keyed email API contracts (module/full/no-Mongo): PASS');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{ if(old===undefined) delete String.prototype.like; else String.prototype.like=old; envs.forEach((k,i)=>saved[i]===undefined?delete process.env[k]:process.env[k]=saved[i]);});
