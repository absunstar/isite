'use strict';
// Verify data and bytes only. Never download, extract, install or execute an artifact.
const { createPublicKey, verify, createHash, KeyObject, timingSafeEqual } = require('node:crypto');
const PREFIX = 'isite-update-v1';
const FIELDS = ['application','artifactSha256','artifactSize','channel','expiresAt','issuedAt','platform','sequence','version'];
const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const validId = x => typeof x === 'string' && ID.test(x);
const uint = x => Number.isSafeInteger(x) && x >= 0;
const fail = reason => ({ok:false,reason});
function decode(s,max) {
    if (typeof s !== 'string' || s.length > max || !/^[A-Za-z0-9_-]+$/.test(s)) return null;
    const b = Buffer.from(s,'base64url');
    return b.toString('base64url') === s ? b : null;
}
// The policy (key, audience, monotonic floor, clock and size ceiling) is application-owned.
function verifyUpdate(token, artifact, policy) {
    if (!policy || !validId(policy.application) || !validId(policy.channel) || !validId(policy.platform) || !uint(policy.currentSequence) || !uint(policy.maxArtifactBytes) || policy.maxArtifactBytes === 0) return fail('INVALID_POLICY');
    const now = policy.now === undefined ? Math.floor(Date.now()/1000) : policy.now;
    if (!uint(now)) return fail('INVALID_POLICY');
    if (typeof token !== 'string' || token.length > 4096) return fail('INVALID_TOKEN');
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== PREFIX) return fail('INVALID_TOKEN');
    const payload = decode(parts[1],3900), signature = decode(parts[2],86);
    if (!payload || !signature || signature.length !== 64) return fail('INVALID_TOKEN');
    try {
        const supplied = policy.publicKey;
        if (!(supplied instanceof KeyObject) && (typeof supplied !== 'string' || supplied.length > 4096 || !supplied.startsWith('-----BEGIN PUBLIC KEY-----'))) return fail('INVALID_KEY');
        const key = supplied instanceof KeyObject ? supplied : createPublicKey(supplied);
        if (key.type !== 'public' || key.asymmetricKeyType !== 'ed25519') return fail('INVALID_KEY');
        if (!verify(null,Buffer.from(PREFIX+'.'+parts[1],'ascii'),key,signature)) return fail('INVALID_SIGNATURE');
    } catch (_) { return fail('INVALID_KEY_OR_SIGNATURE'); }
    let data;
    try {
        data = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(payload));
        if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).sort().join(',') !== FIELDS.join(',')) return fail('INVALID_MANIFEST');
        if (!payload.equals(Buffer.from(JSON.stringify(Object.fromEntries(FIELDS.map(k=>[k,data[k]]))),'utf8'))) return fail('INVALID_MANIFEST');
    } catch (_) { return fail('INVALID_MANIFEST'); }
    if (!validId(data.application) || !validId(data.channel) || !validId(data.platform) || !validId(data.version) || !uint(data.sequence) || !uint(data.artifactSize) || data.artifactSize === 0 || !uint(data.issuedAt) || !uint(data.expiresAt) || data.expiresAt <= data.issuedAt || typeof data.artifactSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(data.artifactSha256)) return fail('INVALID_MANIFEST');
    if (data.application !== policy.application || data.channel !== policy.channel || data.platform !== policy.platform) return fail('WRONG_AUDIENCE');
    if (now < data.issuedAt) return fail('NOT_YET_VALID');
    if (now >= data.expiresAt) return fail('EXPIRED');
    if (data.sequence <= policy.currentSequence) return fail('ROLLBACK_OR_REPLAY');
    if (data.artifactSize > policy.maxArtifactBytes) return fail('ARTIFACT_TOO_LARGE');
    // Accept only a non-shared Buffer and verify its exact length and digest.
    if (!Buffer.isBuffer(artifact) || !(artifact.buffer instanceof ArrayBuffer) || artifact.length !== data.artifactSize) return fail('ARTIFACT_SIZE_OR_TYPE');
    if (!timingSafeEqual(createHash('sha256').update(artifact).digest(),Buffer.from(data.artifactSha256,'hex'))) return fail('ARTIFACT_DIGEST');
    return Object.freeze({ok:true,manifest:Object.freeze(data)});
}
module.exports = { verifyUpdate };
