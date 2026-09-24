/*
 * k6 load test for SwayPay.
 *
 *   k6 run -e EMAIL=ali@test.com -e PASSWORD=pass123 -e PAYEE=<uuid> k6-payments.js
 *
 * Three scenarios, each answering a different question:
 *
 *   idempotency_storm  - can the same key ever charge twice under load?
 *   unique_payments    - does throughput hold when every request is a real payment?
 *   hot_account        - what happens when everyone pays the SAME merchant?
 *                        (this is the row-lock ceiling we talked about)
 */
import http from 'k6/http'
import { check, sleep } from 'k6'
import { Counter, Trend } from 'k6/metrics'
import exec from 'k6/execution'

const BASE = __ENV.BASE || 'http://localhost:8033/api/v1'
const EMAIL = __ENV.EMAIL
const PASSWORD = __ENV.PASSWORD
const PAYEE = __ENV.PAYEE
const AMOUNT = Number(__ENV.AMOUNT || 1)

const charged = new Counter('payments_charged')      // 200
const inFlight = new Counter('payments_409_conflict') // duplicate rejected
const rejected = new Counter('payments_422_rejected') // business rule said no
const serverErr = new Counter('payments_5xx')          // should stay at ZERO
const payLatency = new Trend('payment_latency_ms', true)

export const options = {
    scenarios: {
        idempotency_storm: {
            executor: 'per-vu-iterations',
            vus: 50, iterations: 1, maxDuration: '1m',
            exec: 'sameKey', startTime: '0s',
        },
        unique_payments: {
            executor: 'constant-arrival-rate',
            rate: 30, timeUnit: '1s', duration: '30s',
            preAllocatedVUs: 40, maxVUs: 100,
            exec: 'uniqueKey', startTime: '10s',
        },
        hot_account: {
            executor: 'constant-vus',
            vus: 40, duration: '20s',
            exec: 'uniqueKey', startTime: '45s',
        },
    },
    thresholds: {
        // A 5xx means an unhandled exception got out. Zero tolerance.
        payments_5xx: ['count==0'],
        // 409s are correct behaviour, so they must NOT count as failures.
        'http_req_failed{scenario:unique_payments}': ['rate<0.60'],
        payment_latency_ms: ['p(95)<2000'],
    },
}

/* one shared key for the whole storm scenario */
const STORM_KEY = `storm-${Date.now()}`

export function setup() {
    const res = http.post(`${BASE}/auth/login`,
        JSON.stringify({ email: EMAIL, password: PASSWORD }),
        { headers: { 'Content-Type': 'application/json' } })

    check(res, { 'login ok': (r) => r.status === 200 })
    return { token: res.json('token') }
}

function pay(token, key) {
    const res = http.post(`${BASE}/payments`,
        JSON.stringify({ accountId: PAYEE, amount: AMOUNT }),
        {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'Idempotency-Key': key,
            },
            tags: { name: 'POST /payments' },
        })

    payLatency.add(res.timings.duration)

    if (res.status === 200) charged.add(1)
    else if (res.status === 409) inFlight.add(1)
    else if (res.status === 422) rejected.add(1)
    else if (res.status >= 500) serverErr.add(1)

    check(res, {
        'no server error': (r) => r.status < 500,
        'known status': (r) => [200, 409, 422].includes(r.status),
    })
    return res
}

/** 50 VUs, ONE key. At most one of these may be a 200. */
export function sameKey(data) {
    pay(data.token, STORM_KEY)
}

/** Every request is its own intent. */
export function uniqueKey(data) {
    pay(data.token, `k6-${exec.vu.idInTest}-${exec.vu.iterationInInstance}-${Date.now()}`)
    sleep(0.1)
}

export function handleSummary(data) {
    const c = (n) => (data.metrics[n] ? data.metrics[n].values.count : 0)
    const lines = [
        '',
        '================= SwayPay load summary =================',
        `  charged (200)          : ${c('payments_charged')}`,
        `  already in flight (409): ${c('payments_409_conflict')}`,
        `  rejected (422)         : ${c('payments_422_rejected')}`,
        `  SERVER ERRORS (5xx)    : ${c('payments_5xx')}   <-- must be 0`,
        '',
        '  Now check the database:',
        "    SELECT count(*) FROM transaction WHERE idempotency_key LIKE 'storm-%';",
        '      -> must be exactly 1',
        '    SELECT sum(CASE WHEN entry_type=\'CREDIT\' THEN amount ELSE -amount END) FROM ledger;',
        '      -> must be exactly 0',
        '========================================================',
        '',
    ]
    return { stdout: lines.join('\n') }
}
