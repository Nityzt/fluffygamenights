package com.fluffygamenights.store.dao;

import com.fluffygamenights.store.model.Address;
import java.sql.ResultSet;
import java.sql.SQLException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class AddressDao {
    private final JdbcClient db;

    public AddressDao(JdbcClient db) {
        this.db = db;
    }

    /** Inserts a new row and returns its id; null in, null out. */
    public Long insert(Address a) {
        if (a == null) return null;
        var key = new GeneratedKeyHolder();
        db.sql("INSERT INTO addresses (street, city, province, postal, phone) VALUES (?, ?, ?, ?, ?)")
                .param(a.street()).param(a.city()).param(a.province()).param(a.postal()).param(a.phone())
                .update(key, "id");
        return key.getKey().longValue();
    }

    /** Columns of a joined address, for example {@code columns("s")} gives s_street, s_city, ... */
    static String columns(String alias) {
        return "%1$s.street %1$s_street, %1$s.city %1$s_city, %1$s.province %1$s_province, "
                .formatted(alias) + "%1$s.postal %1$s_postal, %1$s.phone %1$s_phone".formatted(alias);
    }

    static Address read(ResultSet rs, String alias) throws SQLException {
        String street = rs.getString(alias + "_street");
        return street == null ? null : new Address(street, rs.getString(alias + "_city"),
                rs.getString(alias + "_province"), rs.getString(alias + "_postal"),
                rs.getString(alias + "_phone"));
    }
}
