package com.fluffygamenights.store.model;

import java.time.Instant;
import java.util.List;

public record Order(long id, String orderNumber, long userId, String status, Instant createdAt,
                    Address shippingAddress, Address billingAddress, String cardBrand,
                    String cardLast4, String transactionId, List<Item> items, int subtotalCents,
                    int discountCents, String taxProvince, int taxRateBps, int taxCents,
                    int totalCents) {
    public record Item(long productId, String skuSnapshot, String nameSnapshot, int unitPriceCents,
                       int qty, int discountCents, String bundleGroupId) {}

    public record Summary(long id, String orderNumber, String status, Instant createdAt,
                          int itemCount, int totalCents) {}

    /** A summary plus the customer, for the administrator's sales history. */
    public record Sale(long id, String orderNumber, String status, Instant createdAt, int itemCount,
                       int totalCents, long userId, String customerName, String customerEmail) {}

    public static String number(long id) {
        return "FGN-" + (100039 + id);
    }
}
