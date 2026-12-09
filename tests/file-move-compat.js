'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const mv = require('../lib/move.js');
const call = (src, dst, options) => new Promise((resolve, reject) => {
    const done = err => err ? reject(err) : resolve();
    if (options === undefined) mv(src, dst, done);
    else mv(src, dst, options, done);
});
(async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'isite-move-test-'));
    let other;
    try {
        const file = name => path.join(root, name);
        fs.writeFileSync(file('a.txt'), 'fixture');
        await call(file('a.txt'), file('b.txt'));
        assert.equal(fs.readFileSync(file('b.txt'), 'utf8'), 'fixture');
        assert(!fs.existsSync(file('a.txt')));
        fs.writeFileSync(file('a.txt'), 'replacement');
        await assert.rejects(call(file('a.txt'), file('b.txt'), { clobber: false }), { code: 'EEXIST' });
        assert.equal(fs.readFileSync(file('b.txt'), 'utf8'), 'fixture');
        await call(file('a.txt'), file('b.txt'));
        assert.equal(fs.readFileSync(file('b.txt'), 'utf8'), 'replacement');
        fs.writeFileSync(file('a.txt'), 'nested');
        await assert.rejects(call(file('a.txt'), file('missing/x.txt')), { code: 'ENOENT' });
        assert(fs.existsSync(file('a.txt')));
        await call(file('a.txt'), file('missing/x.txt'), { mkdirp: true, limit: 2 });
        assert.equal(fs.readFileSync(file('missing/x.txt'), 'utf8'), 'nested');
        fs.mkdirSync(file('source-dir'));
        fs.writeFileSync(file('source-dir/child.txt'), 'directory');
        await call(file('source-dir'), file('dest-dir'), { clobber: false });
        assert.equal(fs.readFileSync(file('dest-dir/child.txt'), 'utf8'), 'directory');
        assert(!fs.existsSync(file('source-dir')));
        console.log('PASS same-device move, callback, clobber, mkdirp and directory');
        const alternateRoot = process.env.ISITE_MOVE_TEST_SECOND_FS || '/dev/shm';
        if (fs.existsSync(alternateRoot) && fs.statSync(alternateRoot).dev !== fs.statSync(root).dev) {
            other = fs.mkdtempSync(path.join(alternateRoot, 'isite-move-test-'));
            fs.writeFileSync(file('cross.txt'), 'cross-device');
            const dst = path.join(other, 'cross.txt');
            await call(file('cross.txt'), dst, { clobber: false });
            assert.equal(fs.readFileSync(dst, 'utf8'), 'cross-device');
            assert(!fs.existsSync(file('cross.txt')));
            fs.writeFileSync(file('cross.txt'), 'collision');
            await assert.rejects(call(file('cross.txt'), dst, { clobber: false }), { code: 'EEXIST' });
            assert.equal(fs.readFileSync(dst, 'utf8'), 'cross-device');
            assert(fs.existsSync(file('cross.txt')));
            fs.mkdirSync(file('cross-dir/nested'), { recursive: true });
            fs.writeFileSync(file('cross-dir/nested/file.txt'), 'cross-directory');
            const dir = path.join(other, 'literal[dir]');
            fs.mkdirSync(dir);
            fs.writeFileSync(path.join(dir, 'old.txt'), 'old');
            const neighbor = path.join(other, 'literald');
            fs.writeFileSync(neighbor, 'must survive');
            await call(file('cross-dir'), dir, { clobber: true, limit: 2 });
            assert.equal(fs.readFileSync(path.join(dir, 'nested/file.txt'), 'utf8'), 'cross-directory');
            assert(!fs.existsSync(path.join(dir, 'old.txt')));
            assert(!fs.existsSync(file('cross-dir')));
            assert.equal(fs.readFileSync(neighbor, 'utf8'), 'must survive');
            console.log('PASS cross-device files and directories, collision handling, literal-path removal');
        } else {
            console.log('SKIP cross-device fixture: no second filesystem');
        }
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
        if (other) fs.rmSync(other, { recursive: true, force: true });
    }
})().catch(err => { console.error(err.stack || err); process.exitCode = 1; });
