package com.backend.payment.repository;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.backend.payment.Entity.Ledger;

public interface LedgerRepository extends JpaRepository<Ledger, Long> {

    @Query(value = """
            select l from Ledger l
            join fetch l.transaction
            join fetch l.account
            where l.account.id = :accountId
            """,
           countQuery = "select count(l) from Ledger l where l.account.id = :accountId")
    Page<Ledger> findForAccount(@Param("accountId") UUID accountId, Pageable pageable);

    @Query(value = """
            select l from Ledger l
            join fetch l.transaction
            join fetch l.account
            """,
           countQuery = "select count(l) from Ledger l")
    Page<Ledger> findAllWithRefs(Pageable pageable);

    long countByTransaction_Id(Long transactionId);

    /** The invariant, computed in the database instead of by loading every row. */
    @Query("""
            select coalesce(sum(case when l.entryType = com.backend.payment.Entity.EntryType.CREDIT
                                     then l.amount else -l.amount end), 0)
            from Ledger l
            """)
    java.math.BigDecimal netBalance();
}
