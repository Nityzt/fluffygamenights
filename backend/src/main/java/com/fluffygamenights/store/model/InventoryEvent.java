package com.fluffygamenights.store.model;

import java.time.Instant;

public record InventoryEvent(long id, long productId, String sku, String name, int delta,
                             int stockAfter, String reason, String actorEmail, String orderNumber,
                             Instant createdAt) {}
