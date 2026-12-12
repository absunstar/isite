'use strict';
// Offline data-only entitlement verification. No network, file I/O, or execution.
const { createPublicKey, verify, KeyObject } = require('node:crypto');
const PREFIX = 'isite-entitlement-v1';
const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const FIELDS = ['application', 'entitlementId', 'expiresAt', 'features', 'installation', 'issuedAt'];
const invalid = reason => ({ ok: false, reason });
function decode(value, max) {
    if (typeof value !== 'string' || value.length > max || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
    const bytes = Buffer.from(value, 'base64url');
    return bytes.toString('base64url') === value ? bytes : null;
}
function validId(value) { return typeof value === 'string' && ID.test(value); }
function verifyEntitlement(token, options = {}) {
    // All options, especially the trust anchor and clock, must come from trusted application code.
    if (!options || !validId(options.application) || !validId(options.installation)) return invalid('INVALID_POLICY');
    const now = options.now === undefined ? Math.floor(Date.now() / 1000) : options.now;
    if (!Number.isSafeInteger(now) || now < 0) return invalid('INVALID_POLICY');
    if (typeof token !== 'string' || token.length > 12000) return invalid('INVALID_TOKEN');
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== PREFIX) return invalid('INVALID_TOKEN');
    const payload = decode(parts[1], 11000), signature = decode(parts[2], 86);
    if (!payload || !signature || signature.length !== 64) return invalid('INVALID_TOKEN');
    try {
        const supplied = options.publicKey;
        // Do not accept a private key, arbitrary key objects, or an algorithm supplied by the token.
        if (!(supplied instanceof KeyObject) && (typeof supplied !== 'string' || !supplied.startsWith('-----BEGIN PUBLIC KEY-----') || supplied.length > 4096)) return invalid('INVALID_KEY');
        const key = supplied instanceof KeyObject ? supplied : createPublicKey(supplied);
        if (key.type !== 'public' || key.asymmetricKeyType !== 'ed25519') return invalid('INVALID_KEY');
        if (!verify(null, Buffer.from(PREFIX + '.' + parts[1], 'ascii'), key, signature)) return invalid('INVALID_SIGNATURE');
    } catch (_) { return invalid('INVALID_KEY_OR_SIGNATURE'); }
    let data;
    try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(payload);
        data = JSON.parse(text);
        // Require the exact canonical representation, rejecting duplicate keys and ambiguous encodings.
        if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).sort().join(',') !== FIELDS.join(',')) return invalid('INVALID_CLAIMS');
        const canonical = JSON.stringify(Object.fromEntries(FIELDS.map(field => [field, data[field]])));
        if (!payload.equals(Buffer.from(canonical, 'utf8'))) return invalid('INVALID_CLAIMS');
    } catch (_) { return invalid('INVALID_CLAIMS'); }
    if (!validId(data.entitlementId) || !validId(data.application) || !validId(data.installation) || !Number.isSafeInteger(data.issuedAt) || !Number.isSafeInteger(data.expiresAt) || data.issuedAt < 0 || data.expiresAt <= data.issuedAt || !Array.isArray(data.features) || data.features.length > 64 || !data.features.every(validId) || new Set(data.features).size !== data.features.length) return invalid('INVALID_CLAIMS');
    if (data.application !== options.application || data.installation !== options.installation) return invalid('WRONG_AUDIENCE');
    if (now < data.issuedAt) return invalid('NOT_YET_VALID');
    if (now >= data.expiresAt) return invalid('EXPIRED');
    Object.freeze(data.features);
    return Object.freeze({ ok: true, claims: Object.freeze(data) });
}
module.exports = { verifyEntitlement };
