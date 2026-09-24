-- Run after ANY load test. These four answers are the whole project.

\echo '=== 1. Did any idempotency key charge more than once? (want: 0 rows) ==='
SELECT idempotency_key, count(*)
FROM transaction
GROUP BY idempotency_key
HAVING count(*) > 1;

\echo '=== 2. Does the ledger balance? (want: exactly 0) ==='
SELECT sum(CASE WHEN entry_type = 'CREDIT' THEN amount ELSE -amount END) AS credits_minus_debits
FROM ledger;

\echo '=== 3. Does every SUCCESSFUL transaction have exactly 2 legs? (want: 0 rows) ==='
SELECT t.txn_id, count(l.id) AS legs
FROM transaction t
LEFT JOIN ledger l ON l.transaction_id = t.id
WHERE t.transaction_status = 'SUCCESSFUL'
GROUP BY t.txn_id
HAVING count(l.id) <> 2;

\echo '=== 4. Did a FAILED transaction move money? (want: 0 rows) ==='
SELECT t.txn_id, count(l.id) AS legs
FROM transaction t
JOIN ledger l ON l.transaction_id = t.id
WHERE t.transaction_status = 'FAILED'
GROUP BY t.txn_id;

\echo '=== 5. Any real user overdrawn? (want: 0 rows) ==='
SELECT name, usertype, balance FROM users
WHERE balance < 0 AND usertype <> 'SYSTEM';

\echo '=== balances ==='
SELECT name, usertype, balance FROM users ORDER BY usertype, name;
