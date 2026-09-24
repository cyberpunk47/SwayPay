-- Run this ONCE by hand against swaypay_db.
--
-- ddl-auto=update creates and adds columns, but it never alters an existing
-- constraint. These are the things it cannot do for you.
-- (The money-column work from before is already applied to your database; only
--  the treasury setup below is still outstanding.)

-- 1. Hibernate generated CHECK (usertype IN ('INDIVIDUAL','MERCHANT','ADMIN')).
--    Adding SYSTEM to the Java enum does not touch it, so rewrite it here.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_usertype_check;
ALTER TABLE users ADD CONSTRAINT users_usertype_check
    CHECK (usertype IN ('INDIVIDUAL', 'MERCHANT', 'ADMIN', 'SYSTEM'));

-- 2. Only the treasury may go negative. Real users still cannot.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_balance_non_negative;
ALTER TABLE users ADD CONSTRAINT users_balance_non_negative
    CHECK (balance >= 0 OR usertype = 'SYSTEM');

-- 3. Exactly one treasury account. Password is not a valid bcrypt hash, so it can
--    never be logged into. Admin top-ups debit this account and credit the user,
--    which is what keeps SUM(ledger) = 0.
INSERT INTO users (id, name, email, password, usertype, balance, created_at)
SELECT gen_random_uuid(), 'SwayPay Treasury', 'treasury@swaypay.internal',
       'NOT-A-LOGIN', 'SYSTEM', 0, now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE usertype = 'SYSTEM');

-- NOTE: when you add PENDING_RECONCILIATION to TransactionStatus later, the
-- transaction_status column has the same kind of generated CHECK and will need
-- the same DROP/ADD pair.
