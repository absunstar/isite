'use strict';
const assert=require('node:assert/strict'), {execFileSync}=require('node:child_process');
const fs=require('node:fs'), path=require('node:path');
const probe=fs.mkdtempSync(path.join(__dirname,'../apps/client-side/qa-pack-'));
let pkg;
try { fs.writeFileSync(path.join(probe,'.env.synthetic'),'synthetic'); fs.writeFileSync(path.join(probe,'synthetic.pem'),'synthetic');
 pkg=JSON.parse(execFileSync('npm',['pack','--dry-run','--ignore-scripts','--json'],{encoding:'utf8',maxBuffer:8*1024*1024}))[0];
} finally { fs.rmSync(probe,{recursive:true,force:true}); }
const files=new Set(pkg.files.map(f=>f.path));
for(const file of ['index.js','proxy.js','lib/routing.js','lib/service-startup-bundle.js','lib/service-startup-bundle-nomongo.js','lib/entitlement.js','lib/signed-update.js','object-options/index.js','LICENSE','README.md','SECURITY.md'])assert.ok(files.has(file),'missing '+file);
for(const f of files)assert.ok(!/(^|\/)(ssl|tests|benchmarks|\.github|node_modules|downloads)(\/|$)|\.(pem|key|pfx|p12|crt|csr|bak|log|db|bat|part)$|(^|\/)temp-mail-keys\.local\.json$|(^|\/)\.env(?:\.|$)/i.test(f)||f==='.env.example','unexpected '+f);
console.log('PASS package contents: '+files.size+' entries, no bundled TLS keys or excluded runtime/build files');
