package com.fluffygamenights.store.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fluffygamenights.store.dao.ProductDao;
import com.fluffygamenights.store.dao.UserDao;
import com.fluffygamenights.store.model.Address;
import com.fluffygamenights.store.model.CardSummary;
import com.fluffygamenights.store.model.Product;
import com.fluffygamenights.store.model.SavedCard;
import com.fluffygamenights.store.model.User;
import java.io.IOException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Fills an empty database: products from seed/products.json, the admin from .env, a demo customer. */
@Component
public class DataSeeder implements ApplicationRunner {
    private final ProductDao products;
    private final UserDao users;
    private final PasswordEncoder passwords;
    private final ObjectMapper json;
    private final String adminEmail;
    private final String adminPassword;

    public DataSeeder(ProductDao products, UserDao users, PasswordEncoder passwords, ObjectMapper json,
                      @Value("${fgn.admin-email}") String adminEmail,
                      @Value("${fgn.admin-password}") String adminPassword) {
        this.products = products;
        this.users = users;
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
            users.insert(new User(0, "demo@fgn.local", passwords.encode("password123"), "Demo", "Customer",
                    "CUSTOMER", new Address("100 Queen St W", "Toronto", "ON", "M5H 2N2", "416-555-0100"), null, true,
                    new SavedCard("tok_demo_4242", new CardSummary("VISA", "4242", 8, 2028))));
        }
    }
}
