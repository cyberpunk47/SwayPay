package com.backend.payment.service;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import com.fasterxml.jackson.databind.ObjectMapper;


import com.backend.payment.Entity.Transaction;
import com.backend.payment.dto.IdempotencyCheckResult;
import com.backend.payment.dto.IdempotencyRecord;
import com.backend.payment.dto.IdempotencyStatus;
import com.backend.payment.dto.TransactionDTO;
import com.backend.payment.repository.TransactionRepository;

@Service
public class IdempotencyServiceImpl implements IdempotencyService {
    private static final String KEY_PREFIX = "idemp:";
    private static final Duration TTL = Duration.ofHours(12);
    private static final long STALE_THRESHOLD_SECONDS = 10;

    private final StringRedisTemplate stringRedisTemplate;
    private final ObjectMapper objectMapper;
    private final TransactionRepository transactionRepository;

    public IdempotencyServiceImpl(StringRedisTemplate stringRedisTemplate, ObjectMapper objectMapper,
            TransactionRepository transactionRepository) {
        this.stringRedisTemplate = stringRedisTemplate;
        this.objectMapper = objectMapper;
        this.transactionRepository = transactionRepository;
    }

    @Override
    public IdempotencyCheckResult checkAndLock(String idempotencyKey) {
        String redisKey = KEY_PREFIX + idempotencyKey;
        IdempotencyRecord idempotencyRecord = new IdempotencyRecord(IdempotencyStatus.IN_FLIGHT, null, null,
                Instant.now());

        Boolean wasSet = stringRedisTemplate.opsForValue().setIfAbsent(redisKey, toJson(idempotencyRecord), TTL);

        if (Boolean.TRUE.equals(wasSet)) {
            return new IdempotencyCheckResult(IdempotencyStatus.CLAIMED, null);
        }

        // If key already exis ted
        String existingjson = stringRedisTemplate.opsForValue().get(redisKey);
        IdempotencyRecord existingRecord = fromJson(existingjson, IdempotencyRecord.class);
        if (existingRecord.getStatus() == IdempotencyStatus.IN_FLIGHT) {
            if (isStale(existingRecord.getCreatedAt())) {
                // Delete stale record
                return checkDbFallback(idempotencyKey, redisKey);
            } else {
                return new IdempotencyCheckResult(IdempotencyStatus.IN_FLIGHT, null);
            }
        }

        TransactionDTO cacheDto = fromJson(existingRecord.getResponseBody(), TransactionDTO.class);
        return new IdempotencyCheckResult(existingRecord.getStatus(), cacheDto);
    }

    private IdempotencyCheckResult checkDbFallback(String idempotencyKey, String redisKey) {

        Optional<Transaction> dbRecord = transactionRepository.findByIdempotencyKey(idempotencyKey);
        if (dbRecord.isPresent()) {
            TransactionDTO dto = dbRecord.get().toDTO();
            markCompleted(idempotencyKey, dto);
            return new IdempotencyCheckResult(IdempotencyStatus.SUCCESSFUL, dto);
        }
        stringRedisTemplate.delete(redisKey);
        Boolean reclaimed = stringRedisTemplate.opsForValue()
                .setIfAbsent(redisKey,
                        toJson(new IdempotencyRecord(IdempotencyStatus.IN_FLIGHT, null, null, Instant.now())), TTL);
        return new IdempotencyCheckResult(
                Boolean.TRUE.equals(reclaimed) ? IdempotencyStatus.CLAIMED : IdempotencyStatus.IN_FLIGHT, null);
    }

    @Override
    public void markCompleted(String idempotencyKey, TransactionDTO response) {
        var record = new IdempotencyRecord(IdempotencyStatus.SUCCESSFUL, response.getTxnId().toString(),
                toJson(response), Instant.now());
        stringRedisTemplate.opsForValue().set(KEY_PREFIX + idempotencyKey, toJson(record), TTL);
    }

    @Override
    public void markFailed(String idempotencyKey, TransactionDTO response) {
        var rec = new IdempotencyRecord(IdempotencyStatus.FAILED, response.getTxnId().toString(), toJson(response), Instant.now());
        stringRedisTemplate.opsForValue().set(KEY_PREFIX + idempotencyKey, toJson(rec), TTL);
    }

    @Override
    public boolean isStale(Instant createdAt) {
        return createdAt.isBefore(Instant.now().minusSeconds(STALE_THRESHOLD_SECONDS));
    }

    // Technically Redis Saves STring but since we have a Object/ json we want to
    // store the JSON as a string same formatting but in string format so we use
    // java's library Jackson to serealize it into a string which is what redis is
    // going to save
    private String toJson(Object object) {
        try {
            return objectMapper.writeValueAsString(object);
        } catch (Exception e) {
            throw new RuntimeException("Error converting object to JSON", e);
        }
    }

    private <T> T fromJson(String json, Class<T> clazz) {
        try {
            return objectMapper.readValue(json, clazz);
        } catch (Exception e) {
            throw new RuntimeException("Failed to deserialize", e);
        }
    }
}
