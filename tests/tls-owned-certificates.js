'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), os=require('node:os'), path=require('node:path'), https=require('node:https');
const {execFileSync}=require('node:child_process');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'isite-tls-test-'));
 const key=path.join(dir,'key.pem'), cert=path.join(dir,'cert.pem');
 const site=require('../index')({name:'tls-qa',apps:false,stdin:false,help:false,log:false,mongodb:{enabled:false},security:{enabled:false},session:{enabled:false,save:false,storage:'file',timeout:1,memoryTimeout:1},https:{enabled:true,port:0},port:0});
 const agentOptions=https.globalAgent.options;
 try {
  assert.throws(()=>site.start(),/HTTPS requires explicit/);assert.equal(site.servers.length,0);
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
  site.options.https.key=key;site.options.https.cert=cert;site.options.https.ports=[0];site.options.https.port=0;
  site.get({name:'/tls-qa',public:true},(_req,res)=>res.json({ok:true}));
  site.start();
  let server;
  for(let i=0;i<100&&!server;i++){server=site.servers.find(s=>s instanceof https.Server && s.listening);if(!server)await new Promise(r=>setTimeout(r,20));}
  assert.ok(server,'HTTPS server listening');
  const result=await new Promise((resolve,reject)=>{https.get({hostname:'127.0.0.1',port:server.address().port,path:'/tls-qa',ca:fs.readFileSync(cert),agent:false},res=>{let data='';res.on('data',c=>data+=c);res.on('end',()=>resolve({status:res.statusCode,data:JSON.parse(data)}));}).on('error',reject);});
  assert.deepEqual(result,{status:200,data:{ok:true}});assert.equal(https.globalAgent.options,agentOptions);assert.equal(https.globalAgent.options.key,undefined);
  console.log('PASS explicit TLS key/cert, verified HTTPS handshake, unchanged outbound agent and missing credentials rejection');
 } finally {for(const s of site.servers){s.closeAllConnections?.();s.close();}site.ws?.stopHeartbeat?.();site.scheduler?.clear?.();site.diagnostics?.close?.();fs.rmSync(dir,{recursive:true,force:true});}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
