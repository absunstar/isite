// Run only against a disposable MongoDB in an isolated Linux network namespace.
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { randomUUID } = require('node:crypto');
const [root, appPath] = process.argv.slice(2);
const approved = new Set(['apps/areas', 'apps_cms/areas', 'appsAccounting/currencies', 'apps_core/goves', 'appsInventories/stores', 'apps_core/nationalities', 'appsHmis/patients', 'appsAccounting/accountsGuide', 'appsInventories/salesInvoices', 'apps_erp/accounting-guide-accounts', 'apps_order/order-invoice', 'apps_medical/doctors']);
assert.ok(root && path.isAbsolute(root) && approved.has(appPath), 'Specify an absolute consumer checkout and a supported application path');
assert.ok(typeof process.getuid === 'function' && process.getuid() !== 0, 'Run QA as an unprivileged Linux user');
assert.ok(Object.values(os.networkInterfaces()).flat().every(address => address.internal), 'QA requires a loopback-only network namespace');
assert.equal(process.env.ISITE_CONSUMER_QA, 'disposable', 'Explicit disposable database acknowledgement required');
const db = 'isite_qa_' + randomUUID().replaceAll('-', '');
const site = require('../index.js')({
    name: 'isite-integration-qa', port: 0, apps: false, stdin: false, help: false, log: false,
    mongodb: { enabled: true, url: 'mongodb://127.0.0.1:27927', db },
    security: { enabled: true, users: [] }, session: { enabled: false, save: false, storage: 'file' }, dir: process.env.HOME,
});
const call = (fn, ...args) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('callback timeout')), 6000);
    fn(...args, (err, result) => { clearTimeout(timer); if (err) reject(err); else resolve(result); });
});
async function run() {
    const target = path.join(root, appPath);
    const name = path.basename(target);
    site.importApp(target);
    assert.ok(site.apps.some(a => a.path === target), 'app imported');
    const app = site.getApp(name);
    const col = app ? app.$collection : site.connectCollection(({'accounting-guide-accounts':'accounting_guide_accounts','order-invoice':'order_invoice',doctors:'hr_employee_list'})[name] || name);
    assert.ok(col);
    const find = id => call(col.find.bind(col), { id });
    const list = id => call(col.findMany.bind(col), { where: { id } });
    const add = (id, name) => call(col.add.bind(col), { id, name, active: true });
    const remove = id => call(col.delete.bind(col), { id });
    assert.ok(await add(970001, 'QA synthetic'));
    assert.equal((await find(970001)).name, 'QA synthetic');
    await call(col.edit.bind(col), { where: { id: 970001 }, set: { name: 'QA updated' } });
    assert.equal((await find(970001)).name, 'QA updated');
    assert.equal((await list(970001)).length, 1);
    await remove(970001);
    assert.equal((await list(970001)).length, 0);
    console.log('PASS app import and Mongo CRUD: ' + appPath);
    if (app) {
        await call(app.add.bind(app), { id: 970002, name: 'QA application', active: true });
        assert.equal((await call(app.view.bind(app), { id: 970002 })).name, 'QA application');
        await call(app.update.bind(app), { id: 970002, name: 'QA app updated', active: true });
        assert.equal((await find(970002)).name, 'QA app updated');
        await call(app.delete.bind(app), { id: 970002 });
        assert.equal((await list(970002)).length, 0);
        console.log('PASS application callbacks: ' + appPath);
    }
    if (['accounting-guide-accounts','order-invoice','doctors'].includes(name)) { console.log('PASS isolated collection check; application-specific workflows not exercised: '+appPath); return; }
    const server = http.createServer(site.routing.handleServer);
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    try {
        const base = 'http://127.0.0.1:' + server.address().port;
        const post = (action, body) => fetch(base + '/api/' + name + '/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json', connection: 'close' }, body: JSON.stringify(body) });
        if (app) {
            if (['patients','accountsGuide','salesInvoices'].includes(name)) { const response = await post('add', {id:970004,name:'QA unauthorized'}); assert.equal((await response.json()).done,false); assert.equal((await list(970004)).length,0); console.log('PASS HTTP unauthenticated add rejected: '+appPath); return; }
            await call(app.add.bind(app), { id: 970003, name: 'QA http', active: true });
            const response = await post('view', { id: 970003 });
            assert.equal(response.status, 200);
            const data = await response.json();
            assert.equal(data.done, true);
            assert.equal(data.doc.name, 'QA http');
            await call(app.delete.bind(app), { id: 970003 });
            console.log('PASS real HTTP view: ' + appPath);
        } else {
            const response = await post('add', { id: 970004, name: 'QA unauthorized' });
            const data = await response.json();
            assert.equal(data.done, false);
            assert.equal((await list(970004)).length, 0);
            console.log('PASS HTTP unauthenticated write rejected: ' + appPath);
        }
    } finally {
        server.closeAllConnections?.();
        await new Promise(resolve => server.close(resolve));
    }
}
run().then(() => { site.diagnostics?.close?.(); site.ws?.stopHeartbeat?.(); process.exit(0); }, error => { console.error('FAIL ' + appPath, error.message); process.exit(1); });
