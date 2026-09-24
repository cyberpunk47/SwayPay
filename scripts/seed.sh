#!/usr/bin/env bash
# Creates the accounts the curl / k6 scripts need, and funds Ali from the treasury.
#
#   ./seed.sh
#
# Prereqs: backend running on 8033, Redis up, and db/setup.sql already applied
# (the treasury row must exist or the top-up will fail).
set -u
BASE=${BASE:-http://localhost:8033/api/v1}
PASS=${PASS:-pass1234}

j() { python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('$1',''))"; }

register() { # name email type
  curl -s -X POST "$BASE/auth/register" -H 'Content-Type: application/json' \
    -d "{\"name\":\"$1\",\"email\":\"$2\",\"password\":\"$PASS\",\"userType\":\"$3\"}" > /dev/null
}

login() { # email  -> token
  curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$PASS\"}"
}

echo "1. registering (already-exists errors are fine)"
register "Boss" "admin@test.com"  "ADMIN"
register "Ali"  "ali@test.com"    "INDIVIDUAL"
register "Zara" "zara@test.com"   "MERCHANT"

echo "2. logging in"
ADMIN_TOKEN=$(login admin@test.com | j token)
ALI_TOKEN=$(login ali@test.com     | j token)
ALI_ID=$(login ali@test.com        | j id)
ZARA_ID=$(login zara@test.com      | j id)

if [ -z "$ADMIN_TOKEN" ] || [ -z "$ALI_ID" ] || [ -z "$ZARA_ID" ]; then
  echo "   FAILED to log in. Is the backend up on $BASE ?"; exit 1
fi

echo "3. funding Ali with 100000 from the treasury"
HTTP=$(curl -s -o /tmp/topup.json -w '%{http_code}' -X POST "$BASE/admin/topup" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d "{\"accountId\":\"$ALI_ID\",\"amount\":100000.00}")
echo "   http $HTTP"
[ "$HTTP" != "200" ] && cat /tmp/topup.json && echo

cat <<EOF

=========================================================
  ALI_ID   = $ALI_ID
  ZARA_ID  = $ZARA_ID
  password = $PASS
=========================================================

  curl race:
    ./race-curl.sh ali@test.com $PASS $ZARA_ID

  k6:
    k6 run -e EMAIL=ali@test.com -e PASSWORD=$PASS -e PAYEE=$ZARA_ID k6-payments.js

EOF
