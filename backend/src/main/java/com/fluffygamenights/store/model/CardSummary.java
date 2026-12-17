package com.fluffygamenights.store.model;

/** The only card data the store keeps, besides the payment token. */
public record CardSummary(String brand, String last4, int expMonth, int expYear) {}
