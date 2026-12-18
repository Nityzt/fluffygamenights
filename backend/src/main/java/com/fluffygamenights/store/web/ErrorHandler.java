package com.fluffygamenights.store.web;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fluffygamenights.store.model.Cart;
import com.fluffygamenights.store.service.ApiException;
import com.fluffygamenights.store.service.ApiException.Detail;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/** Gives every failure the contract's {code, message, details} shape. */
@RestControllerAdvice
public class ErrorHandler {
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Body(String code, String message, List<Detail> details, Cart cart) {}

    private static final Logger log = LoggerFactory.getLogger(ErrorHandler.class);

    @ExceptionHandler
    ResponseEntity<Body> known(ApiException e) {
        return ResponseEntity.status(e.status()).body(new Body(e.code(), e.getMessage(), e.details(), e.cart()));
    }

    @ExceptionHandler
    ResponseEntity<Body> wrongType(MethodArgumentTypeMismatchException e) {
        return known(ApiException.invalid(e.getName(), "has the wrong type"));
    }

    @ExceptionHandler
    ResponseEntity<Body> missing(MissingServletRequestParameterException e) {
        return known(ApiException.invalid(e.getParameterName(), "is required"));
    }

    @ExceptionHandler
    ResponseEntity<Body> unreadable(HttpMessageNotReadableException e) {
        return known(ApiException.invalid("body", "is missing or is not valid JSON for this request"));
    }

    @ExceptionHandler
    ResponseEntity<Body> noRoute(NoResourceFoundException e) {
        return known(ApiException.notFound("Resource"));
    }

    @ExceptionHandler
    ResponseEntity<Body> unexpected(Exception e) {
        if (e instanceof ErrorResponse r && r.getStatusCode().is4xxClientError()) { // such as a wrong HTTP method
            return ResponseEntity.status(r.getStatusCode())
                    .body(new Body("VALIDATION_ERROR", "Request not supported", List.of(), null));
        }
        log.error("Unexpected error", e);
        return ResponseEntity.internalServerError()
                .body(new Body("INTERNAL_ERROR", "Something went wrong", List.of(), null));
    }
}
