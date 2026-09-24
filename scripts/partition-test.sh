#!/usr/bin/env bash
# Network-partition drills.
#
#   ./partition-test.sh <email> <password> <payee-uuid>
#
# The script REFUSES to measure until it has confirmed the dependency is actually
# unreachable. A chaos test that does not verify the chaos always "passes", which
# is worse than having no test at all.
set -u
BASE=${BASE:-http://localhost:8033/api/v1}
EMAIL=${1:?usage: ./partition-test.sh <email> <password> <payee-uuid>}
PASS=${2:?}
PAYEE=${3:?}
AMOUNT=${AMOUNT:-50.00}

export PGPASSWORD=${PGPASSWORD:-admin123}
export PGCONNECT_TIMEOUT=3
PSQL="psql -qtAX -h localhost -U postgres -d swaypay_db"
CURL="curl -s --max-time 10"

TOKEN=$($CURL -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin).get("token",""))' 2>/dev/null)
[ -z "$TOKEN" ] && { echo "could not log in - is the backend up on $BASE ?"; exit 1; }

q() { $PSQL -c "$1" 2>/dev/null | tr -d '[:space:]' || echo "db-unreachable"; }
pay() {
  $CURL -o /dev/null -w '%{http_code}' -X POST "$BASE/payments" \
    -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: $1" \
    -H 'Content-Type: application/json' \
    -d "{\"accountId\":\"$PAYEE\",\"amount\":$AMOUNT}" 2>/dev/null || echo "timeout"
}

redis_up()    { redis-cli -t 2 ping >/dev/null 2>&1; }
postgres_up() { $PSQL -c 'select 1' >/dev/null 2>&1; }

# Blocks until the probe reports the service is in the wanted state.
wait_for() { # $1 = up|down   $2 = redis|postgres   $3 = what to tell the user
  local want=$1 svc=$2 msg=$3
  while true; do
    if [ "$svc" = redis ]; then redis_up && state=up || state=down
    else postgres_up && state=up || state=down; fi
    [ "$state" = "$want" ] && { echo "   [confirmed $svc is $want]"; return; }
    echo
    echo "   >>> $msg"
    echo "       (still $state - the drill is meaningless until it is $want)"
    read -rp "       press Enter once done: " _
  done
}

echo "=============================================================="
echo " DRILL 1 - REDIS DOWN     the gate is gone, only UNIQUE() is left"
echo "=============================================================="
wait_for down redis "Stop Redis:  redis-cli shutdown nosave    (or: pkill redis-server)"
KEY="part-$(uuidgen)"
echo "   first  request : $(pay "$KEY")"
echo "   replay request : $(pay "$KEY")"
wait_for up redis "Start Redis again:  redis-server --daemonize yes"
echo "   rows for key   : $(q "SELECT count(*) FROM transaction WHERE idempotency_key='$KEY';")   want 0 or 1, never 2"
echo "   503 = failed closed, refused because it could not deduplicate. Safe."
echo "   two 200s AND two rows = the real failure."

echo
echo "=============================================================="
echo " DRILL 2 - POSTGRES DOWN   nothing can commit, so nothing may be claimed"
echo "=============================================================="
wait_for down postgres "Stop Postgres:  sudo systemctl stop postgresql"
KEY2="part-$(uuidgen)"
echo "   request during outage : $(pay "$KEY2")"
echo "   -> want 5xx. A 200 here would be a lie."
wait_for up postgres "Start Postgres again:  sudo systemctl start postgresql"
echo "   rows for key : $(q "SELECT count(*) FROM transaction WHERE idempotency_key='$KEY2';")   want 0"
echo "   retry SAME key after recovery : $(pay "$KEY2")"
echo "   rows for key : $(q "SELECT count(*) FROM transaction WHERE idempotency_key='$KEY2';")   want 1"
echo "   -> a dead database must not brick that key forever"

echo
echo "=============================================================="
echo " DRILL 3 - CLIENT VANISHES MID-FLIGHT    (nothing to stop)"
echo "=============================================================="
KEY3="part-$(uuidgen)"
timeout 0.05 curl -s -X POST "$BASE/payments" \
  -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: $KEY3" \
  -H 'Content-Type: application/json' \
  -d "{\"accountId\":\"$PAYEE\",\"amount\":$AMOUNT}" >/dev/null 2>&1 || true
sleep 3
echo "   rows after the client aborted : $(q "SELECT count(*) FROM transaction WHERE idempotency_key='$KEY3';")"
echo "   client retries the SAME key   : $(pay "$KEY3")"
echo "   rows after retry              : $(q "SELECT count(*) FROM transaction WHERE idempotency_key='$KEY3';")   want 1"
echo "   -> the server finished the work; the retry must replay, not re-charge"

echo
echo "=============================================================="
echo " INVARIANTS AFTER ALL THREE DRILLS"
echo "=============================================================="
echo "   keys charged more than once : $(q "SELECT count(*) FROM (SELECT idempotency_key FROM transaction GROUP BY 1 HAVING count(*)>1) x;")   want 0"
echo "   credits minus debits        : $(q "SELECT coalesce(sum(CASE WHEN entry_type='CREDIT' THEN amount ELSE -amount END),0) FROM ledger;")   want 0.0000"
echo "   overdrawn users             : $(q "SELECT count(*) FROM users WHERE balance<0 AND usertype<>'SYSTEM';")   want 0"
