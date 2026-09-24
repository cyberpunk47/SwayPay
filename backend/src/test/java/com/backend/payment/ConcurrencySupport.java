package com.backend.payment;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

/**
 * Fires N tasks at the SAME INSTANT.
 *
 * A plain loop of executor.submit() does not create a race: thread 1 is usually
 * finished before thread 20 is even scheduled. The starting gate below makes every
 * thread block on one latch, so releasing it puts them all into the service at once
 * - which is the only way the lock ordering and the idempotency claim get tested at
 * all.
 */
public final class ConcurrencySupport {

    public record Outcome<T>(T value, Throwable error) {
        public boolean ok() { return error == null; }
    }

    private ConcurrencySupport() {}

    public static <T> List<Outcome<T>> stampede(int threads, Callable<T> task) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<Outcome<T>>> futures = new ArrayList<>();

        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> {
                ready.countDown();
                go.await();                       // everyone waits here
                try {
                    return new Outcome<>(task.call(), null);
                } catch (Throwable t) {
                    return new Outcome<T>(null, t);
                }
            }));
        }

        ready.await(10, TimeUnit.SECONDS);
        go.countDown();                            // starting gun

        List<Outcome<T>> results = new ArrayList<>();
        for (Future<Outcome<T>> f : futures) results.add(f.get(60, TimeUnit.SECONDS));

        pool.shutdown();
        pool.awaitTermination(10, TimeUnit.SECONDS);
        return results;
    }

    public static BigDecimal rupees(String amount) {
        return new BigDecimal(amount);            // ALWAYS from a string, never a double
    }

    public static String newKey() {
        return "test-" + UUID.randomUUID();
    }
}
