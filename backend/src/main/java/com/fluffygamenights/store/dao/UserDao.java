package com.fluffygamenights.store.dao;

import com.fluffygamenights.store.model.CardSummary;
import com.fluffygamenights.store.model.Page;
import com.fluffygamenights.store.model.SavedCard;
import com.fluffygamenights.store.model.User;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class UserDao {
    private static final String SELECT = "SELECT u.*, " + AddressDao.columns("s") + ", "
            + AddressDao.columns("b") + " FROM users u LEFT JOIN addresses s ON s.id = u.shipping_address_id"
            + " LEFT JOIN addresses b ON b.id = u.billing_address_id ";

    private final JdbcClient db;
    private final AddressDao addresses;

    public UserDao(JdbcClient db, AddressDao addresses) {
        this.db = db;
        this.addresses = addresses;
    }

    public Optional<User> find(long id) {
        return db.sql(SELECT + "WHERE u.id = ?").param(id).query(this::map).optional();
    }

    public Optional<User> findByEmail(String email) {
        return db.sql(SELECT + "WHERE u.email = ?").param(email).query(this::map).optional();
    }

    /** Locks the user's row, so one user's checkouts run one at a time. */
    public void lock(long id) {
        db.sql("SELECT id FROM users WHERE id = ? FOR UPDATE").param(id).query(Long.class).single();
    }

    /** The id of {@code u} is ignored. */
    public long insert(User u) {
        var key = new GeneratedKeyHolder();
        db.sql("INSERT INTO users (email, password_hash, first_name, last_name, role) VALUES (?, ?, ?, ?, ?)")
                .param(u.email()).param(u.passwordHash()).param(u.firstName()).param(u.lastName())
                .param(u.role()).update(key, "id");
        long id = key.getKey().longValue();
        updateProfile(id, u);
        return id;
    }

    /** Saves name, addresses and card (not email, password or role). */
    public void updateProfile(long id, User u) {
        SavedCard card = u.card();
        CardSummary c = card == null ? null : card.summary();
        db.sql("""
                        UPDATE users SET first_name = ?, last_name = ?, shipping_address_id = ?,
                          billing_address_id = ?, billing_same_as_shipping = ?, card_token = ?,
                          card_brand = ?, card_last4 = ?, card_exp_month = ?, card_exp_year = ?
                        WHERE id = ?""")
                .params(Arrays.asList(u.firstName(), u.lastName(), addresses.insert(u.shippingAddress()),
                        addresses.insert(u.billingAddress()), u.billingSameAsShipping(),
                        card == null ? null : card.token(), c == null ? null : c.brand(),
                        c == null ? null : c.last4(), c == null ? null : c.expMonth(),
                        c == null ? null : c.expYear(), id))
                .update();
    }

    public void updatePassword(long id, String hash) {
        db.sql("UPDATE users SET password_hash = ? WHERE id = ?").param(hash).param(id).update();
    }

    public Page<User> searchCustomers(String q, int page, int size) {
        String pattern = Sql.contains(q == null ? "" : q.trim());
        String where = "WHERE u.role = 'CUSTOMER' AND (u.email LIKE :q"
                + " OR CONCAT(u.first_name, ' ', u.last_name) LIKE :q)";
        long total = db.sql("SELECT COUNT(*) FROM users u " + where).param("q", pattern)
                .query(Long.class).single();
        List<User> items = db.sql(SELECT + where
                        + " ORDER BY u.last_name, u.first_name, u.id LIMIT :size OFFSET :offset")
                .param("q", pattern).param("size", size).param("offset", (long) page * size)
                .query(this::map).list();
        return Page.of(items, page, size, total);
    }

    private User map(ResultSet rs, int n) throws SQLException {
        String token = rs.getString("card_token");
        SavedCard card = token == null ? null : new SavedCard(token, new CardSummary(
                rs.getString("card_brand"), rs.getString("card_last4"), rs.getInt("card_exp_month"),
                rs.getInt("card_exp_year")));
        return new User(rs.getLong("id"), rs.getString("email"), rs.getString("password_hash"),
                rs.getString("first_name"), rs.getString("last_name"), rs.getString("role"),
                AddressDao.read(rs, "s"), AddressDao.read(rs, "b"),
                rs.getBoolean("billing_same_as_shipping"), card);
    }
}
