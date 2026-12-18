const express = require('express');
const crypto = require('crypto');
const LoginAutomation = require('./login-automation');
const config = require('./config');

const RESULTS_API_URL = 'https://apibng.mobiezy.in/service2/update_automation_response';   // update later

async function runWithConcurrencyLimit(items, limit, worker) {
    const results = new Array(items.length);
    let next = 0;
    async function runner() {
        while (next < items.length) {
            const i = next++;
            try { results[i] = { status: 'fulfilled', value: await worker(items[i]) }; }
            catch (err) { results[i] = { status: 'rejected', reason: err }; }
        }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, runner));
    return results;
}

const app = express();
app.use(express.json());

const jobs = new Map();
const activeIds = new Set();

function toApiResponse(r) {
    const ok = !!r.success;
    return {
        id: r.id,
        status: ok ? 'Success' : 'Failed',
        response: r.message || (ok ? 'Login successful' : 'Automation failed.'),
        pre_end_date: r.dueDate || null,
        vc_number: r.stb || '',
    };
}

async function runOneAccountAndReport({ id, operatorId, username, password, smartcard, headless = true }) {
    const key = String(id);
    if (activeIds.has(key)) {
        console.log(`[${key}] Duplicate request ignored (already running).`);
        return { id, success: false, message: 'Duplicate request ignored' };
    }
    activeIds.add(key);

    const automation = new LoginAutomation({
        operatorId, username, password, smartcard, id, headless, label: username,
    });

    let raw;
    try {
        await automation.initialize();
        raw = await automation.run(config.maxRetries);
    } catch (err) {
        raw = { success: false, message: String(err.message).split('\n')[0] };
    } finally {
        await automation.close();
        activeIds.delete(key);
    }

    const payload = toApiResponse({ ...raw, id, stb: smartcard });

    if (!RESULTS_API_URL || RESULTS_API_URL.includes('YOUR_RESULTS_API_URL')) {
        console.log(`[${key}] RESULTS_API_URL not set. Result: ${JSON.stringify(payload)}`);
        return payload;
    }

    try {
        const res = await fetch(RESULTS_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const text = await res.text();
        console.log(`[${key}] Payload sent: ${JSON.stringify(payload)}`);
        console.log(`[${key}] Results API replied ${res.status}: ${text.slice(0, 300)}`);
    } catch (err) {
        console.error(`[${key}] Failed to POST result: ${err.message}`);
    }
    return payload;
}

/**
 * POST /automate
 * { "accounts": [ { "id": 1, "operatorId": "OP123", "username": "USER", "password": "PASS", "stb": "optional" } ],
 *   "concurrency": 3, "headless": true }
 */
app.post('/automate', (req, res) => {
    const { accounts, concurrency = 3, headless = true } = req.body || {};
    if (!Array.isArray(accounts) || accounts.length === 0) {
        return res.status(400).json({ error: 'accounts must be a non-empty array' });
    }
    const bad = accounts.find(a => !a.operatorId || !a.username || !a.password || !a.smartcard);
    if (bad) {
        return res.status(400).json({ error: 'each account needs operatorId, username, password and smartcard' });
    }

    const jobId = crypto.randomUUID();
    jobs.set(jobId, { status: 'pending', startedAt: new Date().toISOString() });
    console.log(`📥 /automate received: ids=${accounts.map(a => a.id).join(',')}`);

    res.status(202).json({
        success: true,
        message: 'Automation triggered successfully',
        jobId,
        accountCount: accounts.length,
        statusUrl: `/status/${jobId}`,
    });

    runWithConcurrencyLimit(accounts, concurrency, (a) => runOneAccountAndReport({ ...a, headless }))
        .then((results) => {
            jobs.set(jobId, {
                status: 'completed',
                results: results.map(r => (r.status === 'fulfilled' ? r.value : { success: false, error: String(r.reason) })),
                completedAt: new Date().toISOString(),
            });
        })
        .catch((err) => jobs.set(jobId, { status: 'failed', error: err.message }));
});

app.get('/status/:jobId', (req, res) => {
    const job = jobs.get(req.params.jobId);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ jobId: req.params.jobId, ...job });
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => console.log(`udigital automation API on http://localhost:${PORT}`));