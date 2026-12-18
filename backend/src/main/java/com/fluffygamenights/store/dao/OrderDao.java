package com.fluffygamenights.store.dao;

import com.fluffygamenights.store.model.Order;
import com.fluffygamenights.store.model.Page;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class OrderDao {
    /** Any field may be null, which means "do not filter on this". */
    public record SalesFilter(Long customerId, Long productId, Instant from, Instant before) {}

    private static final String ITEM_COUNT =
            "(SELECT SUM(i.qty) FROM order_items i WHERE i.order_id = o.id) item_count";

    private final JdbcClient db;
    private final AddressDao addresses;

    public OrderDao(JdbcClient db, AddressDao addresses) {
        this.db = db;
        this.addresses = addresses;
    }

    /** Inserts the order and its items; the id and order number of {@code o} are ignored. */
    public long insert(Order o, String idempotencyKey) {
        var key = new GeneratedKeyHolder();
        db.sql("""
                        INSERT INTO orders (user_id, idempotency_key, status, created_at,
                          shipping_address_id, billing_address_id, card_brand, card_last4, transaction_id,
                          subtotal_cents, discount_cents, tax_province, tax_rate_bps, tax_cents, total_cents)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""")
                .params(Arrays.asList(o.userId(), idempotencyKey, o.status(), Sql.utc(o.createdAt()),
                        addresses.insert(o.shippingAddress()), addresses.insert(o.billingAddress()),
                        o.cardBrand(), o.cardLast4(), o.transactionId(), o.subtotalCents(),
                        o.discountCents(), o.taxProvince(), o.taxRateBps(), o.taxCents(), o.totalCents()))
                .update(key, "id");
        long id = key.getKey().longValue();
        for (Order.Item i : o.items()) {
            db.sql("""
                            INSERT INTO order_items
                              (order_id, product_id, sku_snapshot, name_snapshot, unit_price_cents, qty)
                            VALUES (?, ?, ?, ?, ?, ?)""")
                    .param(id).param(i.productId()).param(i.skuSnapshot()).param(i.nameSnapshot())
                    .param(i.unitPriceCents()).param(i.qty()).update();
        }
        return id;
    }

    public Optional<Order> find(long id) {
        List<Order.Item> items = db.sql("SELECT * FROM order_items WHERE order_id = ? ORDER BY id").param(id)
                .query((rs, n) -> new Order.Item(rs.getLong("product_id"), rs.getString("sku_snapshot"),
                        rs.getString("name_snapshot"), rs.getInt("unit_price_cents"), rs.getInt("qty"),
                        0, null))
                .list();
        return db.sql("SELECT o.*, " + AddressDao.columns("s") + ", " + AddressDao.columns("b")
                        + " FROM orders o JOIN addresses s ON s.id = o.shipping_address_id"
                        + " JOIN addresses b ON b.id = o.billing_address_id WHERE o.id = ?")
                .param(id)
                .query((rs, n) -> new Order(id, Order.number(id), rs.getLong("user_id"),
                        rs.getString("status"), Sql.instant(rs, "created_at"), AddressDao.read(rs, "s"),
                        AddressDao.read(rs, "b"), rs.getString("card_brand"), rs.getString("card_last4"),
                        rs.getString("transaction_id"), items, rs.getInt("subtotal_cents"),
                        rs.getInt("discount_cents"), rs.getString("tax_province"),
                        rs.getInt("tax_rate_bps"), rs.getInt("tax_cents"), rs.getInt("total_cents")))
                .optional();
    }

    public Optional<Long> findByKey(long userId, String idempotencyKey) {
        return db.sql("SELECT id FROM orders WHERE user_id = ? AND idempotency_key = ?")
                .param(userId).param(idempotencyKey).query(Long.class).optional();
    }

    public Page<Order.Summary> forUser(long userId, int page, int size) {
        long total = db.sql("SELECT COUNT(*) FROM orders WHERE user_id = ?").param(userId)
                .query(Long.class).single();
        List<Order.Summary> items = db.sql("SELECT o.*, " + ITEM_COUNT + " FROM orders o WHERE o.user_id = ?"
                        + " ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?")
                .param(userId).param(size).param((long) page * size)
                .query((rs, n) -> new Order.Summary(rs.getLong("id"), Order.number(rs.getLong("id")),
                        rs.getString("status"), Sql.instant(rs, "created_at"), rs.getInt("item_count"),
                        rs.getInt("total_cents")))
                .list();
        return Page.of(items, page, size, total);
    }

    public Page<Order.Sale> sales(SalesFilter f, int page, int size) {
        List<String> where = new ArrayList<>(List.of("1 = 1"));
        Map<String, Object> params = new LinkedHashMap<>();
        if (f.customerId() != null) {
            where.add("o.user_id = :customer");
            params.put("customer", f.customerId());
        }
        if (f.productId() != null) {
            where.add("EXISTS (SELECT 1 FROM order_items x WHERE x.order_id = o.id AND x.product_id = :product)");
            params.put("product", f.productId());
        }
        if (f.from() != null) {
            where.add("o.created_at >= :from");
            params.put("from", Sql.utc(f.from()));
        }
        if (f.before() != null) {
            where.add("o.created_at < :before");
            params.put("before", Sql.utc(f.before()));
        }
        String tail = " FROM orders o JOIN users u ON u.id = o.user_id WHERE " + String.join(" AND ", where);
        long total = db.sql("SELECT COUNT(*)" + tail).params(params).query(Long.class).single();
        List<Order.Sale> items = db.sql("SELECT o.*, u.first_name, u.last_name, u.email, " + ITEM_COUNT + tail
                        + " ORDER BY o.created_at DESC, o.id DESC LIMIT :size OFFSET :offset")
                .params(params).param("size", size).param("offset", (long) page * size)
                .query((rs, n) -> new Order.Sale(rs.getLong("id"), Order.number(rs.getLong("id")),
                        rs.getString("status"), Sql.instant(rs, "created_at"), rs.getInt("item_count"),
                        rs.getInt("total_cents"), rs.getLong("user_id"),
                        rs.getString("first_name") + " " + rs.getString("last_name"), rs.getString("email")))
                .list();
        return Page.of(items, page, size, total);
    }
}
