package com.fluffygamenights.payment;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.YearMonth;
import org.junit.jupiter.api.Test;

class PaymentControllerTest {
    private String authorize(PaymentController c, String token) {
        var body = c.authorize(new PaymentController.AuthorizationRequest(token, 1000)).getBody();
        return ((PaymentController.AuthorizationResponse) body).status();
    }

    @Test
    void everyThirdAttemptIsDeclined() {
        var c = new PaymentController(3);
        assertThat(authorize(c, "tok_a_4242")).isEqualTo("APPROVED");
        assertThat(authorize(c, "tok_a_4242")).isEqualTo("APPROVED");
        assertThat(authorize(c, "tok_a_4242")).isEqualTo("DECLINED");
        assertThat(authorize(c, "tok_a_4242")).isEqualTo("APPROVED");
    }

    @Test
    void cardEndingIn0002IsAlwaysDeclined() {
        assertThat(authorize(new PaymentController(0), "tok_a_0002")).isEqualTo("DECLINED");
    }

    @Test
    void cardRules() {
        assertThat(CardRules.luhnValid("4242424242424242")).isTrue();
        assertThat(CardRules.luhnValid("4242424242424241")).isFalse();
        assertThat(CardRules.expired(11, 2026, YearMonth.of(2026, 12))).isTrue();
        assertThat(CardRules.expired(12, 2026, YearMonth.of(2026, 12))).isFalse();
    }
}
