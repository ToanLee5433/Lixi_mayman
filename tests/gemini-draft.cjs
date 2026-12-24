// Offline contract tests. Both the cloud lookup and the HTTP transport are fakes.
const assert = require('node:assert/strict');
const { draft, jobs } = require('../tools/gemini-free.cjs');

const secret = 'dummy-credential-long-enough-for-tests';
const billing = { projectId: 'lixi-may-man', billingEnabled: false, billingAccountName: '' };
const key = {
    name: 'projects/912090490369/locations/global/keys/aaaaaaaa-1111-2222-3333-444444444444',
    displayName: 'Default Gemini Key',
    restrictions: { apiTargets: [{ service: 'generativelanguage.googleapis.com' }] }
};
const wish = 'Chúc cả nhà mình đón Tết sum vầy, bên mâm cơm ấm cùng nhau cười vui!';
const valid = { id: 1, text: wish };
const candidate = (text, finishReason = 'STOP') => Response.json({
    candidates: [{ finishReason, content: { parts: [{ text }] } }]
});

async function test(label, { overrides = {}, reply, accepted = false, timeout = false, changedBilling = false } = {}) {
    const actions = [], calls = [], logs = [];
    const fixture = { billing, list: [key], key: { keyString: secret }, ...overrides };
    const cloud = async (action, name) => {
        actions.push([action, name]);
        if (changedBilling && action === 'billing' && actions.length > 1) {
            return { ...billing, billingEnabled: true };
        }
        if (fixture[action] instanceof Error) throw fixture[action];
        return structuredClone(fixture[action]);
    };
    const request = async (url, options) => {
        calls.push({ url, options });
        if (!timeout) return reply();
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => resolve(Response.json({})), 1200);
            options.signal.addEventListener('abort', () => {
                clearTimeout(timer);
                reject(new DOMException('Aborted ' + secret, 'AbortError'));
            }, { once: true });
        });
    };
    const original = { log: console.log, info: console.info, warn: console.warn, error: console.error };
    let result;
    try {
        for (const level of Object.keys(original)) console[level] = (...args) => logs.push(...args.map(String), JSON.stringify(args));
        result = await draft({ cloud, request, timeoutMs: 100 });
    } finally { Object.assign(console, original); }

    // Check calls after draft returns. A caught assertion in a fake could mask a regression.
    assert.equal(calls.length, reply || timeout ? 1 : 0, label + ' request count');
    assert.equal(actions.filter(([action]) => action === 'key').length, changedBilling ? 1 : calls.length, label + ' key access');
    if (calls.length || changedBilling) assert.deepEqual(actions.map(([action]) => action), ['billing','list','key','billing']);
    assert.ok(!JSON.stringify([result, logs, actions]).includes(secret), label + ' leaked credentials');
    for (const { url, options } of calls) {
        assert.equal(String(url), 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
        assert.equal(options.method, 'POST');
        assert.equal(options.redirect, 'error');
        assert.equal(options.credentials, 'omit');
        assert.equal(new Headers(options.headers).get('x-goog-api-key'), secret);
        assert.ok(!String(options.body).includes(secret));
        assert.ok(options.signal instanceof AbortSignal);
        if (timeout) assert.equal(options.signal.aborted, true, 'timeout must abort the request');
    }
    assert.equal(typeof result.status, 'string');
    assert.deepEqual(result.items.map(item => item.id), jobs.map(job => job.id), label);
    for (const item of result.items) {
        const useGemini = accepted && item.id === 1;
        assert.equal(item.source, useGemini ? 'gemini' : 'local', label + ' job ' + item.id);
        assert.ok(typeof item.text === 'string' && item.text.trim(), label + ' empty text');
        if (useGemini) assert.equal(item.text, wish);
    }
}

(async () => {
    assert.ok(jobs.length > 1);
    for (const [label, overrides] of Object.entries({
        billed: { billing: { ...billing, billingEnabled: true, billingAccountName: 'billingAccounts/demo' } },
        linkedAccount: { billing: { ...billing, billingAccountName: 'billingAccounts/demo' } },
        project: { billing: { ...billing, projectId: 'wrong-project' } },
        unauthenticated: { billing: new Error('Cloud auth failed ' + secret) },
        unrestricted: { list: [{ ...key, restrictions: {} }] },
        wrongService: { list: [{ ...key, restrictions: { apiTargets: [{ service: 'example.invalid' }] } }] },
        extraService: { list: [{ ...key, restrictions: { apiTargets: [...key.restrictions.apiTargets, { service: 'example.invalid' }] } }] },
        foreignKey: { list: [{ ...key, name: key.name.replace('912090490369', '100000000000') }] }
    })) await test(label, { overrides });
    await test('billing enabled during key lookup', { changedBilling: true });

    for (const status of [429, 403, 503]) {
        await test('HTTP ' + status, { reply: () => Response.json({ error: { message: secret } }, { status }) });
    }
    await test('timeout', { timeout: true });
    await test('network exception', { reply: () => { throw new Error('Unavailable ' + secret); } });
    await test('malformed JSON', { reply: () => candidate('{invalid') });
    await test('blocked candidate', { reply: () => candidate(JSON.stringify([valid]), 'SAFETY') });
    await test('unsafe text', { reply: () => candidate(JSON.stringify([{ id: 1, text: wish + '<script>alert(1)</script>' }])) });
    await test('repeated ID', { reply: () => candidate(JSON.stringify([valid,valid])) });
    await test('key echoed back by service', { reply: () => candidate(JSON.stringify([{ id:1, text: wish + secret }])) });
    await test('safety block', { reply: () => Response.json({promptFeedback:{blockReason:'SAFETY'}, candidates:[
        {finishReason:'STOP', content:{parts:[{text:JSON.stringify([valid])}]}}
    ]}) });
    await test('partial success', {
        accepted: true,
        reply: () => candidate(JSON.stringify([valid, { id: 2, text: '' }, { id: 999999, text: wish }]))
    });
    console.log('Gemini draft tests passed offline.');
})().catch(error => { console.error(error); process.exitCode = 1; });
