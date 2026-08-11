package com.backend.payment.repository;


import org.springframework.data.jpa.repository.JpaRepository;

import com.backend.payment.Entity.Ledger;

public interface LedgerRepository extends JpaRepository<Ledger, Long>{
    
}
