'use strict';
const assert = require('node:assert/strict');
const variants = [
    ['source', { ws: require('../lib/ws'), wsClient: require('../lib/wsClient'), evalMod: require('../lib/eval') }],
    ['service bundle', require('../lib/service-startup-bundle')],
    ['no-Mongo bundle', require('../lib/service-startup-bundle-nomongo')],
];
(async () => {
    for (const [name, modules] of variants) {
        const fail = () => { throw new Error('Unexpected remote operation'); };
        const scheduled = [];
        const site = {
            strings: Array(20).fill('ready'), servers: [],
            options: { secret: 'synthetic-test-only' },
            fetch: fail, eval: fail, from123: fail, f1: String,
            on() {}, call() {},
            scheduler: { every: key => scheduled.push(key), later: fail, cancel() {} },
        };
        modules.ws(site);
        modules.wsClient(site);
        modules.evalMod(site);
        assert.equal(site.ws.routeList.length, 0, name);
        assert.equal(site.ws.serverURL, "", name);
        assert.equal(site.httpTrustedOnline(), false, name);
        assert.equal(await site.ws.wsSupport(), null, name);
        assert.equal(site.ws.supportHandle({}, { type: 'script', script: 'synthetic' }), false, name);
        assert.deepEqual(scheduled, ['ws:heartbeat'], name);
        const handler = () => {};
        site.onWS('/chat', handler);
        assert.equal(site.ws.getRoute('/chat').callback, handler, name);
        console.log('PASS legacy remote safety: ' + name);
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
