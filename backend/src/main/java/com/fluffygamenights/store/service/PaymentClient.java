package com.fluffygamenights.store.service;

import com.fluffygamenights.store.model.CardSummary;
import com.fluffygamenights.store.model.SavedCard;
import com.fluffygamenights.store.service.ApiException.Detail;
import java.util.Arrays;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Facade over the payment web service. */
@Component
public class PaymentClient {
    record Token(String token, String brand, String last4, int expMonth, int expYear) {}
    record Problem(String field, String issue) {}
    record Authorization(String status, String transactionId) {}

    private final RestClient http;

    public PaymentClient(@Value("${fgn.payment-url}") String url) {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2000);
        factory.setReadTimeout(5000);
        http = RestClient.builder().baseUrl(url).requestFactory(factory).build();
    }

    /** Swaps a card for a token. Problems with the card are added to {@code checks}; then it returns null. */
    public SavedCard tokenize(Requests.Card card, Checks checks, String prefix) {
        try {
            Token t = http.post().uri("/tokens").contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("number", card.number(), "expMonth", card.expMonth(), "expYear", card.expYear()))
                    .retrieve().body(Token.class);
            return new SavedCard(t.token(), new CardSummary(t.brand(), t.last4(), t.expMonth(), t.expYear()));
        } catch (HttpClientErrorException.UnprocessableEntity e) {
            checks.add(Arrays.stream(e.getResponseBodyAs(Problem[].class))
                    .map(p -> Detail.field(prefix + p.field(), p.issue())).toList());
            return null;
        } catch (RestClientException e) {
            throw unavailable();
        }
    }

    /** Charges the token and returns the transaction id; a declined card throws a 402. */
    public String authorize(String token, int amountCents) {
        Authorization a;
        try {
            a = http.post().uri("/authorizations").contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("token", token, "amountCents", amountCents))
                    .retrieve().body(Authorization.class);
        } catch (RestClientException e) {
            throw unavailable();
        }
        if (!"APPROVED".equals(a.status())) {
            throw new ApiException(402, "PAYMENT_DECLINED", "Credit Card Authorization Failed.");
        }
        return a.transactionId();
    }

    private static ApiException unavailable() {
        return new ApiException(503, "PAYMENT_UNAVAILABLE", "The payment service is unavailable. Please try again.");
    }
}
