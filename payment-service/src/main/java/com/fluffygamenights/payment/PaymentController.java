package com.fluffygamenights.payment;

import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Mock payment web service. A card is exchanged for a token, then the token is charged.
 * Nothing is stored: the token ends with the last four digits, which is all the mock rule needs.
 */
@RestController
public class PaymentController {
    public record CardRequest(String number, int expMonth, int expYear) {}
    public record TokenResponse(String token, String brand, String last4, int expMonth, int expYear) {}
    public record Problem(String field, String issue) {}
    public record AuthorizationRequest(String token, long amountCents) {}
    public record AuthorizationResponse(String status, String transactionId) {}

    private final AtomicLong attempts = new AtomicLong();
    private final long declineEvery;

    public PaymentController(@Value("${payment.decline-every}") long declineEvery) {
        this.declineEvery = declineEvery;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }

    @PostMapping("/tokens")
    public ResponseEntity<?> tokenize(@RequestBody CardRequest card) {
        List<Problem> problems = new ArrayList<>();
        String brand = null;
        if (!CardRules.luhnValid(card.number())) {
            problems.add(new Problem("card.number", "invalid card number"));
        } else {
            brand = CardRules.brand(card.number());
            if (brand == null) problems.add(new Problem("card.number", "unsupported card brand"));
        }
        if (card.expMonth() < 1 || card.expMonth() > 12) {
            problems.add(new Problem("card.expMonth", "must be between 1 and 12"));
        } else if (card.expYear() < 2000 || card.expYear() > 9999
                || CardRules.expired(card.expMonth(), card.expYear(),
                        YearMonth.now(ZoneId.of("America/Toronto")))) {
            problems.add(new Problem("card.expYear", "card has expired"));
        }
        if (!problems.isEmpty()) return ResponseEntity.unprocessableEntity().body(problems);

        String last4 = card.number().substring(card.number().length() - 4);
        String token = "tok_" + UUID.randomUUID().toString().replace("-", "") + "_" + last4;
        return ResponseEntity.ok(
                new TokenResponse(token, brand, last4, card.expMonth(), card.expYear()));
    }

    /** Declines cards ending in 0002 and every Nth attempt overall. */
    @PostMapping("/authorizations")
    public ResponseEntity<?> authorize(@RequestBody AuthorizationRequest request) {
        if (request.token() == null || !request.token().matches("tok_\\w+_\\d{4}")
                || request.amountCents() < 0) {
            return ResponseEntity.badRequest().body(List.of(new Problem("token", "invalid request")));
        }
        long attempt = attempts.incrementAndGet();
        boolean declined = request.token().endsWith("_0002")
                || (declineEvery > 0 && attempt % declineEvery == 0);
        return ResponseEntity.ok(new AuthorizationResponse(
                declined ? "DECLINED" : "APPROVED", "txn_" + UUID.randomUUID()));
    }
}
