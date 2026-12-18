package com.fluffygamenights.store.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fluffygamenights.store.dao.OrderDao;
import com.fluffygamenights.store.dao.ProductDao;
import com.fluffygamenights.store.dao.UserDao;
import com.fluffygamenights.store.model.Address;
import com.fluffygamenights.store.model.CardSummary;
import com.fluffygamenights.store.model.Order;
import com.fluffygamenights.store.model.Product;
import com.fluffygamenights.store.model.SavedCard;
import com.fluffygamenights.store.model.User;
import com.fluffygamenights.store.service.Tax;
import java.io.IOException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Fills an empty database: products from seed/products.json, the admin from .env, a demo customer,
 * two more customers and a few past orders so the admin pages have something to show.
 */
@Component
public class DataSeeder implements ApplicationRunner {
    private final ProductDao products;
    private final UserDao users;
    private final OrderDao orders;
    private final PasswordEncoder passwords;
    private final ObjectMapper json;
    private final String adminEmail;
    private final String adminPassword;

    public DataSeeder(ProductDao products, UserDao users, OrderDao orders,
                      PasswordEncoder passwords, ObjectMapper json,
                      @Value("${fgn.admin-email}") String adminEmail,
                      @Value("${fgn.admin-password}") String adminPassword) {
        this.products = products;
        this.users = users;
        this.orders = orders;
        this.passwords = passwords;
        this.json = json;
        this.adminEmail = adminEmail.trim().toLowerCase();
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        if (products.count() == 0) {
            var file = new ClassPathResource("seed/products.json");
            if (!file.exists()) {
                throw new IllegalStateException("seed/products.json is missing. Copy contracts/fixtures/products.json"
                        + " to backend/src/main/resources/seed/ and rebuild.");
            }
            try (var in = file.getInputStream()) {
                for (Product p : json.readValue(in, Product[].class)) products.insert(p, null);
            }
        }
        if (users.findByEmail(adminEmail).isEmpty()) {
            users.insert(new User(0, adminEmail, passwords.encode(adminPassword), "Store", "Admin", "ADMIN",
                    null, null, true, null));
        }
        if (users.findByEmail("demo@fgn.local").isEmpty()) {
            Address demoAddress = new Address("100 Queen St W", "Toronto", "ON", "M5H 2N2", "416-555-0100");
            long demo = users.insert(new User(0, "demo@fgn.local", passwords.encode("password123"), "Demo",
                    "Customer", "CUSTOMER", demoAddress, null, true,
                    new SavedCard("tok_demo_4242", new CardSummary("VISA", "4242", 8, 2028))));
            Address alexAddress = new Address("55 Bank St", "Ottawa", "ON", "K1P 5N2", "613-555-0101");
            long alex = users.insert(new User(0, "alex@fgn.local", passwords.encode("password123"), "Alex",
                    "Martin", "CUSTOMER", alexAddress, null, true, null));
            Address samAddress = new Address("800 Rue Sherbrooke O", "Montreal", "QC", "H3A 0B8", "514-555-0102");
            long sam = users.insert(new User(0, "sam@fgn.local", passwords.encode("password123"), "Sam",
                    "Tremblay", "CUSTOMER", samAddress, null, true, null));

            // Past orders: customer, days ago, then pairs of product id and quantity.
            order(demo, demoAddress, 24, 1, 1, 7, 1);
            order(alex, alexAddress, 20, 5, 1);
            order(sam, samAddress, 16, 9, 1, 18, 1);
            order(demo, demoAddress, 12, 3, 2);
            order(alex, alexAddress, 9, 7, 1, 25, 2);
            order(sam, samAddress, 5, 36, 1, 2, 1);
            order(demo, demoAddress, 3, 12, 1, 20, 1);
            order(alex, alexAddress, 1, 30, 1);
        }
    }

    /** A paid order placed some days ago, taking the games out of stock as a checkout would. */
    private void order(long userId, Address address, int daysAgo, long... productAndQty) {
        List<Order.Item> items = new ArrayList<>();
        int subtotal = 0;
        for (int i = 0; i < productAndQty.length; i += 2) {
            Product p = products.find(productAndQty[i]).orElseThrow();
            int qty = (int) productAndQty[i + 1];
            items.add(new Order.Item(p.id(), p.sku(), p.name(), p.priceCents(), qty, 0, null));
            subtotal += p.priceCents() * qty;
        }
        int tax = Tax.cents(address.province(), subtotal);
        Instant placed = Instant.now().minus(daysAgo, ChronoUnit.DAYS).truncatedTo(ChronoUnit.MILLIS);
        long orderId = orders.insert(new Order(0, null, userId, "PLACED", placed, address, address, "VISA", "4242",
                "seed-" + UUID.randomUUID(), items, subtotal, 0, address.province(), Tax.bps(address.province()),
                tax, subtotal + tax), UUID.randomUUID().toString());
        for (Order.Item item : items) {
            products.changeStock(products.lock(item.productId()).orElseThrow(), -item.qty(), "SALE", userId,
                    orderId);
        }
    }
}
