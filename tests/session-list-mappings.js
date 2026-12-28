const assert = require('node:assert/strict');
const path = require('node:path');
const routes = {};
const site = { connectCollection: () => ({}), addApp() {}, onPOST() {}, onGET() {}, post(o, fn) { routes[o.name] = fn; } };
require('../lib/app')(site);
const mapping = { user: { path: 'user.id', type: 'number' } };
const app = site.connectApp({ name: 'sample', filterMappings: mapping });
let result;
app.all = ({where}, cb) => { result = where; cb(null, []); };
for (const user of [50, '50', {id: 50, name: 'n'}, {_id: '50'}]) {
    const where = {user, active: true};
    routes['/api/sample/all']({body: {where}}, {json() {}});
    assert.deepEqual(result, {'user.id': 50, active: true});
    assert.equal(where.user, user);
}
for (const user of [{$in: [50]}, {id: 50, $gt: 5}, 'name', [], null, {_id:'abc'}])
    assert.deepEqual(site.mapListFilters({user}, mapping), {user});
assert.deepEqual(site.mapListFilters({user: 50, 'user.id': 1}, mapping), {'user.id': 1});
assert.deepEqual(site.mapListFilters({user: 50}), {user: 50});
assert.deepEqual(site.mapListFilters({user: {id:'001'}}, {user:'user.id'}), {'user.id':'001'});
let db = [], file = '', reads = 0;
const collection = {
    deleteAll() {},
    insert(s, cb) { s.id = db.length+1; db.push({...s}); setImmediate(() => cb(null,s)); },
    update(s, cb) { db[s.id-1] = {...s}; cb(null, {matchedCount:1}); },
    find(q,cb) { cb(null,db.find(s => s.accessToken === q.accessToken)); },
    findAll() { throw Error('Unexpected bulk load'); }
};
function start(storage) {
    return require('../lib/sessions')({options:{session:{storage,save:true,timeout:30,memoryTimeout:10},language:{id:'en'}},
        path,cwd:'.', on(){},onPOST(){},connectCollection:()=>collection,x0md50x:()=> 'fresh',
        readFileSync(){ reads++; return file; }, writeFile(p,data,cb){ file=data;cb(); }});
}
const save = (sessions,s) => new Promise((resolve,reject)=>sessions.persist(s,err=>err?reject(err):resolve()));
const get = (sessions,token) => new Promise(resolve=>sessions.attach({headers:{'access-token':token},query:{}},resolve));
(async () => {
    const mongo=start('mongodb');
    const s = mongo.push({accessToken:'test', user_id:50, createdTime:Date.now(), $time:Date.now()});
    await Promise.all([save(mongo,s),save(mongo,s)]);
    assert.equal(db.length,1);
    const after = start('mongodb');
    const restored = await get(after,'test');
    assert.equal(restored.user_id,50);
    restored.user_id=null;
    restored.accessToken='rotated';
    await save(after,restored);
    assert.ok(!(await get(start('mongodb'),'test')).user_id);
    db[0].createdTime=1;
    db[0].user_id=50;
    assert.ok(!(await get(start('mongodb'),'rotated')).user_id);
    const disk=start('file');
    disk.push(s);
    await save(disk,s);
    const loaded=start('file');
    loaded.loadAll();
    assert.equal(loaded.list.length,1);
    assert.equal(loaded.byToken.get('test').user_id,50);
    const before=reads;
    assert.equal(start('memory').list.length,0);
    assert.equal(reads,before);
    console.log('PASS session restart, concurrent saves, logout, expiry, file, memory and mapped list handler');
})().catch(e=>{console.error(e);process.exitCode=1;});

