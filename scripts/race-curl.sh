#!/usr/bin/env bash
# Race the API from outside, with curl.
#
#   ./race-curl.sh <email> <password> <payee-uuid>
#
# Counts charges from the DATABASE, not from a balance delta. A balance delta
# counts every other payment the account is making at the same time (k6, another
# terminal, a previous run still draining), which makes it useless as a measure.
set -u
BASE=${BASE:-http://localhost:8033/api/v1}
EMAIL=${1:?usage: ./race-curl.sh <email> <password> <payee-uuid>}
PASS=${2:?}
PAYEE=${3:?}
AMOUNT=${AMOUNT:-100.00}
# password comes from application.properties; override with PGPASSWORD=... if yours differs
export PGPASSWORD=${PGPASSWORD:-admin123}
PSQL=${PSQL:-psql -qtAX -h localhost -U postgres -d swaypay_db}

TOKEN=$(curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["token"])')

q() { $PSQL -c "$1" | tr -d '[:space:]'; }

pay() { # $1 = idempotency key
  curl -s -o /dev/null -w "%{http_code}\n" -X POST "$BASE/payments" \
    -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: $1" \
    -H 'Content-Type: application/json' \
    -d "{\"accountId\":\"$PAYEE\",\"amount\":$AMOUNT}"
}

echo "=============================================================="
echo " A. SAME KEY x50   (one intent, fifty simultaneous requests)"
echo "=============================================================="
KEY="race-$(uuidgen)"
for i in $(seq 1 50); do pay "$KEY" & done > /tmp/swaypay_a.txt
wait
echo " http codes:"; sort /tmp/swaypay_a.txt | uniq -c | sed 's/^/   /'

ROWS=$(q "SELECT count(*) FROM transaction WHERE idempotency_key = '$KEY';")
LEGS=$(q "SELECT count(*) FROM ledger l JOIN transaction t ON l.transaction_id = t.id
          WHERE t.idempotency_key = '$KEY';")
echo " transaction rows for this key : $ROWS   (want 1)"
echo " ledger legs for this key      : $LEGS   (want 2)"
[ "$ROWS" = "1" ] && [ "$LEGS" = "2" ] \
  && echo " RESULT: PASS - charged exactly once" \
  || echo " RESULT: FAIL - charged $ROWS times"

echo
echo "=============================================================="
echo " B. DIFFERENT KEYS x20   (twenty real intents, one balance)"
echo "=============================================================="
for i in $(seq 1 20); do pay "race-$(uuidgen)" & done > /tmp/swaypay_b.txt
wait
echo " http codes:"; sort /tmp/swaypay_b.txt | uniq -c | sed 's/^/   /'
NEG=$(q "SELECT count(*) FROM users WHERE balance < 0 AND usertype <> 'SYSTEM';")
echo " overdrawn users: $NEG   (want 0)"
[ "$NEG" = "0" ] && echo " RESULT: PASS - never negative" || echo " RESULT: FAIL - $NEG overdrawn"

echo
echo "=============================================================="
echo " C. GLOBAL INVARIANTS"
echo "=============================================================="
DUP=$(q "SELECT count(*) FROM (SELECT idempotency_key FROM transaction
         GROUP BY 1 HAVING count(*) > 1) x;")
NET=$(q "SELECT coalesce(sum(CASE WHEN entry_type='CREDIT' THEN amount ELSE -amount END),0) FROM ledger;")
BAD=$(q "SELECT count(*) FROM (SELECT t.id FROM transaction t
         LEFT JOIN ledger l ON l.transaction_id = t.id
         WHERE t.transaction_status='SUCCESSFUL' GROUP BY t.id HAVING count(l.id) <> 2) x;")
echo " keys charged more than once     : $DUP    (want 0)"
echo " credits minus debits, whole db  : $NET    (want 0.0000)"
echo " successful txns without 2 legs  : $BAD    (want 0)"
