'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const variants = [require('../lib/storage'), require('../lib/service-startup-bundle').storage, require('../lib/service-startup-bundle-nomongo').storage];
for (const storage of variants) {
    const events = new Map();
    const host = { options: { mongodb: { enabled: false } }, lib: {}, strings: Array(10).fill('ready'), on(name, fn) { events.set(name, fn); }, onGET() { assert.fail('storage registered a GET route'); }, onPOST() { assert.fail('storage registered a POST route'); } };
    const instance = storage(host);
    events.get('ready')?.();
    instance.fn('qa', 123);
    assert.equal(instance.fn('qa'), 123);
    assert.equal(host.lib.storage, instance);
}
assert.equal(fs.existsSync(path.join(__dirname, '../lib/storage.js.bak')), false);
(async () => {
    const site = require('../index')({ name: 'isite-admin-http-qa', apps: false, stdin: false, help: false, log: false, mongodb: { enabled: false }, security: { enabled: false }, session: { enabled: false, save: false, storage: 'file', timeout: 1, memoryTimeout: 1 }, port: 0 });
    site.call(site.strings[9]);
    site.storage('qa', 123);
    site.get({ name: '/__qa', public: true }, (_req, res) => res.json({ ok: true }));
    const server = http.createServer(site.routing.handleServer);
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const base = 'http://127.0.0.1:' + server.address().port;
    try {
        for (const [method, route] of [['POST', '/x-api/eval'], ['GET', '/x-api/events_list'], ['GET', '/x-api/quee_list'], ['GET', '/x-api/storage'], ['GET', '/x-api/storage/qa'], ['GET', '/x-api/storage/qa/456'], ['GET', '/x-api/storage-clear'], ['POST', '/x-api/sessions'], ['POST', '/x-api/sessions/save'], ['POST', '/x-api/sessions/delete']]) {
            const response = await fetch(base + route, { method, headers: { connection: 'close' } });
            assert.equal(response.status, 404, route);
        }
        assert.equal(site.storage('qa'), 123);
        assert.equal((await (await fetch(base + '/__qa')).json()).ok, true);
        console.log('PASS retired storage/admin HTTP routes absent; server-side APIs and ordinary routing remain');
    } finally {
        server.closeAllConnections?.();
        await new Promise(resolve => server.close(resolve));
        site.ws?.stopHeartbeat?.(); site.scheduler?.clear?.(); site.diagnostics?.close?.();
    }
})().then(() => process.exit(0), error => { console.error(error); process.exit(1); });
