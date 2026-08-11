package com.backend.payment.repository;


import org.springframework.data.jpa.repository.JpaRepository;

import com.backend.payment.Entity.Transaction;

public interface TransactionRepository extends JpaRepository<Transaction, Long>{
    
    
}
