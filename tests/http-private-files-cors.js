'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');

(async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'isite-security-http-'));
    const secret = path.join(dir, '.env');
    const keyFile = path.join(dir, 'temp-mail-keys.local.json');
    const normal = path.join(dir, 'public.txt');
    const alias = path.join(dir, 'alias.txt');
    fs.writeFileSync(secret, 'PRIVATE_FIXTURE=do-not-serve');
    fs.writeFileSync(keyFile, '{"fixture":"do-not-serve"}');
    fs.writeFileSync(normal, 'public fixture');
    fs.symlinkSync(secret, alias);
    const site = require('../index.js')({
        name: 'isite-security-http-fixture', apps: false, stdin: false, help: false, log: false,
        mongodb: { enabled: false }, security: { enabled: false },
        session: { enabled: false, save: false, storage: 'file' }, port: 0,
    });
    site.options.cors = { origins: ['https://trusted.example.test'] };
    let hits = 0;
    site.get({ name: '/private/*', public: true }, (req, res) => { hits++; res.json({ done: true }); });
    for (const [name, file] of [['secret', secret], ['key', keyFile], ['alias', alias], ['normal', normal]]) {
        site.get({ name: '/download-' + name, public: true }, (req, res) => res.download(file));
    }
    site.get({ name: '/render-private', public: true }, (req, res) => res.render(secret));
    site.get({ name: '/json-private', public: true }, (req, res) => res.jsonFile(keyFile));
    site.get({ name: '/static-private', path: secret, public: true });
    site.get({ name: '/cors-check', public: true }, (req, res) => res.json({ done: true }));
    site.onOPTIONS({ name: '/cors-check', public: true }, (req, res) => res.status(204).end());
    const server = http.createServer(site.routing.handleServer);
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    const origin = 'http://127.0.0.1:' + server.address().port;
    const get = (route, headers={}) => fetch(origin + route, { headers: { connection: 'close', ...headers } });
    try {
        for (const route of ['/private/.env', '/private/.ENV.production', '/private/%2eenv', '/private/%252eenv', '/private/temp-mail-keys.local.json', '/download-secret', '/download-key', '/download-alias', '/render-private', '/json-private', '/static-private']) {
            const r = await get(route);
            assert.equal(r.status, 404, route);
            assert(!((await r.text()).includes('do-not-serve')), route);
        }
        assert.equal(hits, 0);
        assert.equal(await (await get('/download-normal')).text(), 'public fixture');
        const query = await get('/private/normal?name=.env');
        assert.equal(query.status, 200);
        assert.equal(hits, 1);
        let r = await get('/cors-check', { origin: 'https://trusted.example.test' });
        assert.equal(r.headers.get('access-control-allow-origin'), 'https://trusted.example.test');
        assert.equal(r.headers.get('access-control-allow-credentials'), 'true');
        assert.match(r.headers.get('vary'), /Origin/i);
        r = await get('/cors-check', { origin: 'https://untrusted.example.test', 'access-control-request-headers': 'X-Application-Key' });
        assert.equal(r.headers.get('access-control-allow-origin'), '*');
        assert.equal(r.headers.get('access-control-allow-credentials'), null);
        assert.equal(r.headers.get('access-control-allow-headers'), 'X-Application-Key');
        r = await get('/cors-check', { referer: 'https://untrusted.example.test/path' });
        assert.equal(r.headers.get('access-control-allow-origin'), '*');
        assert.equal(r.headers.get('access-control-allow-credentials'), null);
        r = await fetch(origin + '/cors-check', { method: 'OPTIONS', headers: { connection: 'close', origin: 'https://trusted.example.test', 'access-control-request-method': 'POST', 'access-control-request-headers': 'X-Application-Key' } });
        assert([200, 204].includes(r.status));
        assert.equal(r.headers.get('access-control-allow-origin'), 'https://trusted.example.test');
        assert.match(r.headers.get('access-control-allow-methods'), /POST/);
        assert.equal(r.headers.get('access-control-allow-headers'), 'X-Application-Key');
        assert(!r.headers.get('access-control-allow-methods').includes('TRACE'));
        site.options.cors.public = false;
        r = await get('/cors-check', { origin: 'https://untrusted.example.test' });
        assert.equal(r.headers.get('access-control-allow-origin'), null);
        r = await get('/cors-check', { origin: 'https://trusted.example.test' });
        assert.equal(r.headers.get('access-control-allow-origin'), 'https://trusted.example.test');
        site.options.cors.credentials = false;
        r = await get('/cors-check', { origin: 'https://trusted.example.test' });
        assert.equal(r.headers.get('access-control-allow-credentials'), null);
        site.options.cors.enabled = false;
        r = await get('/cors-check', { origin: 'https://trusted.example.test' });
        assert.equal(r.headers.get('access-control-allow-origin'), null);
        console.log('PASS HTTP private files, symlink, ordinary download, public/trusted CORS policy');
    } finally {
        server.closeAllConnections?.();
        await new Promise(resolve => server.close(resolve));
        site.ws?.stopHeartbeat?.();
        site.scheduler?.clear?.();
        site.diagnostics?.close?.();
        fs.rmSync(dir, { recursive: true, force: true });
    }
})().catch(err => { console.error(err.stack || err); process.exitCode = 1; });
