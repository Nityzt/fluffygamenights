package com.fluffygamenights.store.service;

import com.fluffygamenights.store.dao.ProductDao;
import com.fluffygamenights.store.dao.UserDao;
import com.fluffygamenights.store.model.Me;
import com.fluffygamenights.store.model.Page;
import com.fluffygamenights.store.model.Product;
import com.fluffygamenights.store.model.User;
import com.fluffygamenights.store.service.ApiException.Detail;
import java.util.List;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What an administrator can change: inventory and customer accounts. */
@Service
@Transactional
public class AdminService {
    /** Only the first group of fields is required; the rest have defaults. */
    public record NewProduct(String sku, String name, String description, String category, String brand,
                             Integer priceCents, Integer stock, String imageUrl, List<String> mechanics,
                             List<String> moods, Integer minPlayers, Integer maxPlayers, Integer playMinutes,
                             Integer minAge, Integer complexity, String rulesSummary) {}

    private static final int MAX_STOCK = 1_000_000;

    private final ProductDao products;
    private final UserDao users;
    private final AccountService accounts;

    public AdminService(ProductDao products, UserDao users, AccountService accounts) {
        this.products = products;
        this.users = users;
        this.accounts = accounts;
    }

    public Product addProduct(User admin, NewProduct n) {
        Checks c = new Checks();
        String sku = c.text(n.sku(), "sku", 40);
        String name = c.text(n.name(), "name", 160);
        String description = c.text(n.description(), "description", 5000);
        String brand = c.text(n.brand(), "brand", 120);
        c.require(CatalogService.CATEGORIES.containsKey(n.category()), "category", "must be an existing category");
        c.require(n.priceCents() != null && n.priceCents() >= 0 && n.priceCents() <= 1_000_000, "priceCents",
                "must be between 0 and 1000000");
        c.require(n.stock() != null && n.stock() >= 0 && n.stock() <= MAX_STOCK, "stock", "must be between 0 and " + MAX_STOCK);
        String image = n.imageUrl() == null || n.imageUrl().isBlank() ? "/img/placeholder.webp" : n.imageUrl().trim();
        c.require(image.matches("/img/[\\w.-]+") && image.length() <= 255, "imageUrl", "must look like /img/name.webp");
        int min = or(n.minPlayers(), 2);
        int max = or(n.maxPlayers(), Math.max(4, min));
        c.require(min >= 1 && min <= max, "minPlayers", "must be at least 1 and at most maxPlayers");
        c.require(or(n.playMinutes(), 30) >= 1, "playMinutes", "must be at least 1");
        c.require(or(n.minAge(), 8) >= 0, "minAge", "must be 0 or more");
        c.require(or(n.complexity(), 2) >= 1 && or(n.complexity(), 2) <= 5, "complexity", "must be between 1 and 5");
        c.done();
        ApiException taken = new ApiException(409, "SKU_TAKEN", "That SKU is already in use", Detail.field("sku", "already in use"));
        if (products.skuExists(sku)) throw taken;
        try {
            long id = products.insert(new Product(null, sku, name, description, n.category(), brand,
                    n.mechanics() == null ? List.of() : n.mechanics(), n.priceCents(), n.stock(), true, image, min, max,
                    or(n.playMinutes(), 30), or(n.minAge(), 8), or(n.complexity(), 2),
                    n.moods() == null ? List.of() : n.moods(), null, n.rulesSummary() == null ? "" : n.rulesSummary(),
                    null, 5, null, 0), admin.id());
            return products.find(id).orElseThrow();
        } catch (DuplicateKeyException e) {
            throw taken;
        }
    }

    /** A positive delta adds stock and a negative one removes it. */
    public Product changeStock(User admin, long productId, Integer delta) {
        new Checks().require(delta != null && delta != 0 && Math.abs((long) delta) <= MAX_STOCK, "delta",
                "must be a non-zero whole number").done();
        Product p = products.lock(productId).orElseThrow(() -> ApiException.notFound("Product"));
        if (p.stock() + delta < 0) {
            throw new ApiException(409, "INSUFFICIENT_STOCK", "Only " + p.stock() + " in stock",
                    Detail.shortage(productId, -delta, p.stock()));
        }
        new Checks().require(p.stock() + delta <= MAX_STOCK, "delta", "stock cannot exceed " + MAX_STOCK).done();
        products.changeStock(p, delta, "ADJUSTMENT", admin.id(), null);
        return products.find(productId).orElseThrow();
    }

    public Page<Me> customers(String q, int page, int size) {
        Page<User> found = users.searchCustomers(q, page, size);
        return new Page<>(found.items().stream().map(Me::of).toList(), page, size, found.totalItems(), found.totalPages());
    }

    public Me customer(long id) {
        return Me.of(find(id));
    }

    public Me updateCustomer(long id, Requests.Profile body) {
        return accounts.update(find(id), body);
    }

    private User find(long id) {
        return users.find(id).filter(u -> !u.isAdmin()).orElseThrow(() -> ApiException.notFound("Customer"));
    }

    private static int or(Integer value, int fallback) {
        return value == null ? fallback : value;
    }
}
