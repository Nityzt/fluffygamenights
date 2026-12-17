package com.fluffygamenights.store.dao;

import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Stores product ids and quantities only; CartService works out every price. */
@Repository
public class CartDao {
    public record Item(long id, long productId, int qty) {}

    private final JdbcClient db;

    public CartDao(JdbcClient db) {
        this.db = db;
    }

    public String createGuest() {
        String id = UUID.randomUUID().toString();
        db.sql("INSERT INTO carts (id) VALUES (?)").param(id).update();
        return id;
    }

    /** True only for a guest cart: a user's cart cannot be reached by its id. */
    public boolean guestExists(String id) {
        return db.sql("SELECT COUNT(*) FROM carts WHERE id = ? AND user_id IS NULL").param(id)
                .query(Long.class).single() > 0;
    }

    /** The user's cart id; the cart is created on first use. */
    public String forUser(long userId) {
        var existing = db.sql("SELECT id FROM carts WHERE user_id = ?").param(userId)
                .query(String.class).optional();
        if (existing.isPresent()) return existing.get();
        db.sql("INSERT IGNORE INTO carts (id, user_id) VALUES (?, ?)")
                .param(UUID.randomUUID().toString()).param(userId).update();
        return db.sql("SELECT id FROM carts WHERE user_id = ?").param(userId).query(String.class).single();
    }

    public List<Item> items(String cartId) {
        return db.sql("SELECT id, product_id, qty FROM cart_items WHERE cart_id = ? ORDER BY id")
                .param(cartId)
                .query((rs, n) -> new Item(rs.getLong("id"), rs.getLong("product_id"), rs.getInt("qty")))
                .list();
    }

    /** Sets the quantity, adding the line if needed. */
    public void put(String cartId, long productId, int qty) {
        int updated = db.sql("UPDATE cart_items SET qty = ? WHERE cart_id = ? AND product_id = ?")
                .param(qty).param(cartId).param(productId).update();
        if (updated == 0) {
            db.sql("""
                            INSERT INTO cart_items (cart_id, product_id, qty) VALUES (?, ?, ?)
                            ON DUPLICATE KEY UPDATE qty = VALUES(qty)""")
                    .param(cartId).param(productId).param(qty).update();
        }
    }

    public boolean removeLine(String cartId, long lineId) {
        return db.sql("DELETE FROM cart_items WHERE cart_id = ? AND id = ?")
                .param(cartId).param(lineId).update() > 0;
    }

    public void clear(String cartId) {
        db.sql("DELETE FROM cart_items WHERE cart_id = ?").param(cartId).update();
    }

    public void delete(String cartId) {
        db.sql("DELETE FROM carts WHERE id = ?").param(cartId).update();
    }
}
