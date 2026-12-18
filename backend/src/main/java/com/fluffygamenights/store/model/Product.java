package com.fluffygamenights.store.model;

import java.math.BigDecimal;
import java.util.List;

public record Product(Long id, String sku, String name, String description, String category,
                      String brand, List<String> mechanics, int priceCents, int stock, boolean active,
                      String imageUrl, int minPlayers, int maxPlayers, int playMinutes, int minAge,
                      int complexity, List<String> moods, String bundleRole, String rulesSummary,
                      String rulesUrl, int lowStockThreshold, BigDecimal avgRating, int reviewCount) {}
