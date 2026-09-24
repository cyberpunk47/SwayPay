Problem Statement :- 
Design and implement a payment processing backend where a user transfers money to a merchant account. The system must guarantee that a single logical transaction — spanning request validation, balance deduction, and ledger recording — remains financially consistent even under network retries (duplicate requests) and concurrent access (multiple simultaneous transactions on the same account). Money must never be created, lost, or duplicated. Every balance change must be traceable through an immutable, append-only ledger rather than a mutable balance field. The system must expose this consistency to an admin through a reconciliation check that mathematically proves the ledger is balanced.


In short user pays merchant → money moves correctly even when things go wrong → admin can prove it.

Example :- 
1.
User - Aman | AMount = 100000 | Account_ID = 001
Merchant :- Amazon | Amount =  5000 | Account_Id = 002

Suppose Our User Wants to Pay Rupees 1000 to Merchant

2. 
Transactions
─────────────────────────────
id: txn_abc123
from_account_id: 001
to_account_id: 002
amount: 1000
status: SUCCESS

3. Now Two Ledger Rows are created In the DB 

LedgerEntries
─────────────────────────────────────────────────
id: 1 | transaction_id: txn_abc123 | account_id: acc_user_1     | entry_type: DEBIT  | amount: 1000
id: 2 | transaction_id: txn_abc123 | account_id: acc_merchant_1 | entry_type: CREDIT | amount: 1000

****** This Type of Check is not consistent Check 
As Our Whole Transaction Was Consistent . We will Check it with Calculations 
Prev Balance Of User + Prev Balance of Merchant == After TXN balance of User + After TXN Balance of Merchant
100000 + 5000 == 99000 + 6000
105000 == 105000
*******

// Granular Check We have to DO 
For Transaction ID --- txn_abc123 
The CREDIT Amount - DEBIT amount Must Be = 0 




1. This Whole Design Prevents the Transactional Inconsistency Across the whole Payment System where we are ,
    taking every cent or paise in consideration . 
2. To avoid Network Prone Error which is DOuble transaction we will use Idempotency Key.
3. To avoid the double debit or double credit or dirty read problem we will use DB Locks which basically  going to lock same account for concurrent 
    transactions.

4. Simultaneous Transaction will be handled same goes for concurrent Transaction But not parallel Transaction from same account 
5. Every Cent Will be traceable by the Admin .
6. As soon as transaction will Start we will use Redis as intermediatery to check whether the Idempotecy Keys Exist or not ,
    Based on the status of the Redis We are going to send the response accordingly .
    Redis States :-
    idempotency:uuid-xyz can be:
  1. NOT FOUND     -> naya request, process karo
  2. IN_FLIGHT      -> original request abhi bhi process ho raha hai (commit nahi hua abhi)
  3. COMPLETED      -> original request khatam ho chuka (SUCCESS ya FAILED, dono cases)
                       + cached final response JSON isi ke saath stored


*   Note :- 
    Locks Are provided At DB level in PostgresSQL 
    Suppose 3-4 person paid same merchant . ------
    Request Goes to Queue and one by One take the lock and Start Committing on the Table 
* 
7. Important Scenario And Drawbacks on why I changed my Check 
    Error Answer Here 
    ****** This Type of Check is not consistent Check 
    As Our Whole Transaction Was Consistent . We will Check it with Calculations 
    Prev Balance Of User + Prev Balance of Merchant == After TXN balance of User + After TXN Balance of Merchant
    100000 + 5000 == 99000 + 6000
    105000 == 105000
    *******


Example 1: Normal Transaction (Correct)

Before:

User = ₹100,000
Merchant = ₹5,000

User sends ₹1,000.

After:

User = ₹99,000
Merchant = ₹6,000

Your check:
100000 + 5000 = 99000 + 6000
105000 = 105000 ✅

This is correct.

Example 2: Wrong Amount Transferred

User intended to send ₹1,000.

Due to a bug, ₹2,000 is transferred.

Before:

User = ₹100,000
Merchant = ₹5,000

After:

User = ₹98,000
Merchant = ₹7,000

Your check:
100000 + 5000 = 98000 + 7000
105000 = 105000 ✅

The check passes, but the transaction is wrong because ₹2,000 was transferred instead of ₹1,000.

Example 3: Wrong Merchant Credited

User wants to pay Merchant A.

Bug credits Merchant B instead.

Before:

User = ₹100,000
Merchant A = ₹5,000
Merchant B = ₹8,000

After:

User = ₹99,000
Merchant A = ₹5,000
Merchant B = ₹9,000

Your check:
100000 + 5000 + 8000 = 99000 + 5000 + 9000
113000 = 113000 ✅

Money is conserved, but the payment went to the wrong merchant.





Flow of the Application 
1. Client sends POST /payments
   Header: Idempotency-Key = uuid-xyz
   Body: from_account, to_account, amount

2. Backend checks Redis: does idempotency:uuid-xyz exist?
   -> YES: return cached response immediately, STOP (no DB touch, no reprocessing)
   -> NO: continue to step 3

3. Backend sets Redis key: idempotency:uuid-xyz = "IN_FLIGHT" (with NX, TTL 24h)
   This is the ONLY thing Redis "resolves" -- just marks that this request has been seen.
   It does NOT touch balance or transaction logic at all.

4. Backend opens a database transaction (@Transactional)

5. Backend attempts row lock:
   SELECT balance FROM accounts WHERE id IN (from_account, to_account) FOR UPDATE

   -- If another request is already holding a lock on either account (same merchant,
      different customer, simultaneous), THIS request queues automatically at the
      Postgres level. It waits here. No manual queue needed.

   -- If the database itself is unreachable (network partition to DB):
      the query throws a connection exception. Backend catches this, marks
      Transaction status = FAILED, updates Redis idempotency key to reflect
      failure, and returns a clear error to the client (e.g. "try again").
      Nothing is silently "resolved" anywhere else. The client can safely
      retry with the SAME idempotency key later once DB is back.

6. Lock acquired successfully. Validate balance >= amount.
   -- Insufficient: rollback, mark FAILED, update Redis, return error, STOP.
   -- Sufficient: continue.

7. Insert 1 row into Transactions (status will finalize as SUCCESS)
   Insert 2 rows into LedgerEntries (DEBIT on from_account, CREDIT on to_account)
   Update cached balance on both Accounts rows

8. Commit the database transaction.
   -- If commit fails for any reason, Postgres rolls back everything above.
      Ledger stays clean (nothing partial gets written).

9. Update Redis: idempotency:uuid-xyz = final response JSON (status: SUCCESS, txn_id, etc.)

10. Return 200 OK to client with transaction details.

