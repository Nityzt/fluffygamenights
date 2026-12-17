package com.fluffygamenights.store.service;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fluffygamenights.store.model.Cart;
import java.util.List;

/** A failure with a known HTTP status and error code. It also rolls back the transaction. */
public class ApiException extends RuntimeException {
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Detail(String field, Long productId, String issue, Integer requested, Integer available) {
        public static Detail field(String field, String issue) {
            return new Detail(field, null, issue, null, null);
        }

        static Detail unavailable(long productId) {
            return new Detail(null, productId, "product unavailable", null, null);
        }

        static Detail shortage(long productId, int requested, int available) {
            return new Detail(null, productId, "insufficient stock", requested, available);
        }
    }

    private final int status;
    private final String code;
    private final transient List<Detail> details;
    private final transient Cart cart;

    public ApiException(int status, String code, String message, List<Detail> details, Cart cart) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
        this.cart = cart;
    }

    public ApiException(int status, String code, String message, Detail... details) {
        this(status, code, message, List.of(details), null);
    }

    public static ApiException validation(List<Detail> details) {
        return new ApiException(400, "VALIDATION_ERROR", "Validation failed", details, null);
    }

    public static ApiException invalid(String field, String issue) {
        return validation(List.of(Detail.field(field, issue)));
    }

    public static ApiException notFound(String what) {
        return new ApiException(404, "NOT_FOUND", what + " not found");
    }

    public static ApiException unauthenticated() {
        return new ApiException(401, "UNAUTHENTICATED", "Sign in required");
    }

    public int status() { return status; }
    public String code() { return code; }
    public List<Detail> details() { return details; }
    public Cart cart() { return cart; }
}
