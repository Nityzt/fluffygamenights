package com.fluffygamenights.store.model;

import java.util.List;

/** A fully priced cart. Bundles are always empty: the bundle builder is out of scope. */
public record Cart(String cartId, List<Line> lines, List<Object> bundles, int subtotalCents,
                   int discountCents, int taxEstimateCents, String taxProvince, int totalCents) {
    public record Line(long lineId, long productId, String name, String imageUrl, int unitPriceCents,
                       int qty, int lineTotalCents, String bundleGroupId, int stockAvailable,
                       boolean available) {}

    public record Adjustment(long productId, String name, String issue, int fromQty, int toQty) {}
}
