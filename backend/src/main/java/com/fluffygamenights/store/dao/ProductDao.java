package com.fluffygamenights.store.dao;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fluffygamenights.store.model.InventoryEvent;
import com.fluffygamenights.store.model.Order;
import com.fluffygamenights.store.model.Page;
import com.fluffygamenights.store.model.Product;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class ProductDao {
    public record Filter(String q, String category, String brand, String mechanic,
                         boolean includeInactive) {}

    private static final Map<String, String> ORDER_BY = Map.of(
            "name_asc", "name ASC, id ASC", "name_desc", "name DESC, id ASC",
            "price_asc", "price_cents ASC, id ASC", "price_desc", "price_cents DESC, id ASC");

    private final JdbcClient db;
    private final ObjectMapper json;

    public ProductDao(JdbcClient db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    public static boolean isSort(String sort) {
        return ORDER_BY.containsKey(sort);
    }

    public Page<Product> search(Filter f, String sort, int page, int size) {
        List<String> where = new ArrayList<>(List.of("1 = 1"));
        Map<String, Object> params = new LinkedHashMap<>();
        if (!f.includeInactive()) where.add("active = TRUE");
        if (f.q() != null && !f.q().isBlank()) {
            where.add("(name LIKE :q OR description LIKE :q OR brand LIKE :q OR mechanics LIKE :q"
                    + (f.includeInactive() ? " OR sku LIKE :q)" : ")"));
            params.put("q", Sql.contains(f.q().trim()));
        }
        if (present(f.category())) {
            where.add("category = :category");
            params.put("category", f.category());
        }
        if (present(f.brand())) {
            where.add("brand = :brand");
            params.put("brand", f.brand());
        }
        if (present(f.mechanic())) {
            where.add("mechanics LIKE :mechanic"); // quoted, so "Trading" does not match "Card Trading"
            params.put("mechanic", Sql.contains('"' + f.mechanic() + '"'));
        }
        String filter = " FROM products WHERE " + String.join(" AND ", where);
        long total = db.sql("SELECT COUNT(*)" + filter).params(params).query(Long.class).single();
        List<Product> items = db.sql("SELECT *" + filter + " ORDER BY " + ORDER_BY.get(sort)
                        + " LIMIT :size OFFSET :offset")
                .params(params).param("size", size).param("offset", (long) page * size)
                .query(this::map).list();
        return Page.of(items, page, size, total);
    }

    private static boolean present(String s) {
        return s != null && !s.isBlank();
    }

    public List<Product> bestsellers(int limit) {
        return db.sql("""
                        SELECT p.* FROM products p
                        LEFT JOIN (SELECT product_id, SUM(qty) sold FROM order_items GROUP BY product_id) s
                          ON s.product_id = p.id
                        WHERE p.active = TRUE
                        ORDER BY COALESCE(s.sold, 0) DESC, p.review_count DESC, p.name ASC LIMIT ?""")
                .param(limit).query(this::map).list();
    }

    public Optional<Product> find(long id) {
        return db.sql("SELECT * FROM products WHERE id = ?").param(id).query(this::map).optional();
    }

    /** Locks the row until the transaction ends, so two checkouts cannot sell the same unit. */
    public Optional<Product> lock(long id) {
        return db.sql("SELECT * FROM products WHERE id = ? FOR UPDATE")
                .param(id).query(this::map).optional();
    }

    public Map<String, Integer> countBy(String column) {
        if (!List.of("category", "brand").contains(column)) throw new IllegalArgumentException(column);
        Map<String, Integer> counts = new LinkedHashMap<>();
        db.sql("SELECT " + column + " k, COUNT(*) n FROM products WHERE active = TRUE GROUP BY "
                        + column + " ORDER BY " + column)
                .query(rs -> {
                    counts.put(rs.getString("k"), rs.getInt("n"));
                });
        return counts;
    }

    public long count() {
        return db.sql("SELECT COUNT(*) FROM products").query(Long.class).single();
    }

    public boolean skuExists(String sku) {
        return db.sql("SELECT COUNT(*) FROM products WHERE sku = ?").param(sku)
                .query(Long.class).single() > 0;
    }

    /** Inserts the product (id may be null) and records its opening stock. */
    public long insert(Product p, Long actorId) {
        var key = new GeneratedKeyHolder();
        db.sql("""
                        INSERT INTO products (id, sku, name, description, category, brand, mechanics,
                          price_cents, stock, active, image_url, min_players, max_players, play_minutes,
                          min_age, complexity, moods, bundle_role, rules_summary, rules_url,
                          low_stock_threshold, avg_rating, review_count)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""")
                .params(java.util.Arrays.asList(p.id(), p.sku(), p.name(), p.description(), p.category(),
                        p.brand(), write(p.mechanics()), p.priceCents(), p.stock(), p.active(),
                        p.imageUrl(), p.minPlayers(), p.maxPlayers(), p.playMinutes(), p.minAge(),
                        p.complexity(), write(p.moods()), p.bundleRole(), p.rulesSummary(), p.rulesUrl(),
                        p.lowStockThreshold(), p.avgRating(), p.reviewCount()))
                .update(key, "id");
        long id = p.id() != null ? p.id() : key.getKey().longValue();
        record(id, p.stock(), p.stock(), "INITIAL", actorId, null);
        return id;
    }

    /** Call inside a transaction, after {@link #lock}. */
    public void changeStock(Product locked, int delta, String reason, Long actorId, Long orderId) {
        int after = locked.stock() + delta;
        db.sql("UPDATE products SET stock = ? WHERE id = ?").param(after).param(locked.id()).update();
        record(locked.id(), delta, after, reason, actorId, orderId);
    }

    private void record(long productId, int delta, int after, String reason, Long actor, Long order) {
        db.sql("""
                        INSERT INTO inventory_events
                          (product_id, delta, stock_after, reason, user_id, order_id, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?)""")
                .params(java.util.Arrays.asList(productId, delta, after, reason, actor, order,
                        Sql.utc(Instant.now())))
                .update();
    }

    public Page<InventoryEvent> history(Long productId, int page, int size) {
        String where = productId == null ? "" : " WHERE e.product_id = " + productId;
        long total = db.sql("SELECT COUNT(*) FROM inventory_events e" + where)
                .query(Long.class).single();
        List<InventoryEvent> items = db.sql("SELECT e.*, p.sku, p.name, u.email FROM inventory_events e "
                        + "JOIN products p ON p.id = e.product_id LEFT JOIN users u ON u.id = e.user_id"
                        + where + " ORDER BY e.id DESC LIMIT ? OFFSET ?")
                .param(size).param((long) page * size)
                .query((rs, n) -> {
                    long orderId = rs.getLong("order_id");
                    String order = rs.wasNull() ? null : Order.number(orderId);
                    return new InventoryEvent(rs.getLong("id"), rs.getLong("product_id"),
                            rs.getString("sku"), rs.getString("name"), rs.getInt("delta"),
                            rs.getInt("stock_after"), rs.getString("reason"), rs.getString("email"),
                            order, Sql.instant(rs, "created_at"));
                }).list();
        return Page.of(items, page, size, total);
    }

    private Product map(ResultSet rs, int n) throws SQLException {
        return new Product(rs.getLong("id"), rs.getString("sku"), rs.getString("name"),
                rs.getString("description"), rs.getString("category"), rs.getString("brand"),
                read(rs.getString("mechanics")), rs.getInt("price_cents"), rs.getInt("stock"),
                rs.getBoolean("active"), rs.getString("image_url"), rs.getInt("min_players"),
                rs.getInt("max_players"), rs.getInt("play_minutes"), rs.getInt("min_age"),
                rs.getInt("complexity"), read(rs.getString("moods")), rs.getString("bundle_role"),
                rs.getString("rules_summary"), rs.getString("rules_url"),
                rs.getInt("low_stock_threshold"), rs.getBigDecimal("avg_rating"),
                rs.getInt("review_count"));
    }

    private String write(List<String> values) {
        try {
            return json.writeValueAsString(values);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    private List<String> read(String value) {
        try {
            return json.readValue(value, new TypeReference<>() {});
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }
}
