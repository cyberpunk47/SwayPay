package com.backend.payment.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.backend.payment.Entity.Transaction;
import com.backend.payment.dto.AdminSummaryDTO;
import com.backend.payment.dto.UserSummaryDTO;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    Optional<Transaction> findByIdempotencyKey(String idempotencyKey);

    Optional<Transaction> findByTxnId(UUID txnId);

    /**
     * Everything this account was involved in, either side.
     *
     * The join fetch matters: without it, rendering N rows fires 2N extra queries for
     * the from/to users (the N+1 problem), which is exactly what made the list slow
     * once k6 had written a couple of thousand rows.
     */
    @Query(value = """
            select t from Transaction t
            left join fetch t.fromAccount
            left join fetch t.toAccount
            where t.fromAccount.id = :userId or t.toAccount.id = :userId
            """,
           countQuery = """
            select count(t) from Transaction t
            where t.fromAccount.id = :userId or t.toAccount.id = :userId
            """)
    Page<Transaction> findAllForUser(@Param("userId") UUID userId, Pageable pageable);

    @Query(value = """
            select t from Transaction t
            left join fetch t.fromAccount
            left join fetch t.toAccount
            """,
           countQuery = "select count(t) from Transaction t")
    Page<Transaction> findAllWithAccounts(Pageable pageable);

    /**
     * One query, four numbers, all computed in the database.
     * Counting rows is Postgres's job; the browser should only ever see the answer.
     */
    @Query("""
            select new com.backend.payment.dto.UserSummaryDTO(
                coalesce(sum(case when t.fromAccount.id = :uid then t.amount else 0 end), 0),
                coalesce(sum(case when t.toAccount.id   = :uid then t.amount else 0 end), 0),
                count(case when t.fromAccount.id = :uid then 1 else null end),
                count(case when t.toAccount.id   = :uid then 1 else null end))
            from Transaction t
            where t.transactionStatus = com.backend.payment.Entity.TransactionStatus.SUCCESSFUL
              and (t.fromAccount.id = :uid or t.toAccount.id = :uid)
            """)
    UserSummaryDTO summaryForUser(@Param("uid") UUID uid);

    @Query("""
            select count(t) from Transaction t
            where t.transactionStatus = com.backend.payment.Entity.TransactionStatus.FAILED
              and (t.fromAccount.id = :uid or t.toAccount.id = :uid)
            """)
    long countFailedForUser(@Param("uid") UUID uid);

    @Query("""
            select new com.backend.payment.dto.AdminSummaryDTO(
                coalesce(sum(case when t.transactionStatus = com.backend.payment.Entity.TransactionStatus.SUCCESSFUL
                                  then t.amount else 0 end), 0),
                count(t),
                count(case when t.transactionStatus = com.backend.payment.Entity.TransactionStatus.SUCCESSFUL
                           then 1 else null end),
                count(case when t.transactionStatus = com.backend.payment.Entity.TransactionStatus.FAILED
                           then 1 else null end))
            from Transaction t
            """)
    AdminSummaryDTO summaryForPlatform();
}
