package com.fluffygamenights.store.web;

import com.fluffygamenights.store.dao.OrderDao;
import com.fluffygamenights.store.dao.ProductDao;
import com.fluffygamenights.store.model.InventoryEvent;
import com.fluffygamenights.store.model.Me;
import com.fluffygamenights.store.model.Order;
import com.fluffygamenights.store.model.Page;
import com.fluffygamenights.store.model.Product;
import com.fluffygamenights.store.model.User;
import com.fluffygamenights.store.service.AdminService;
import com.fluffygamenights.store.service.ApiException;
import com.fluffygamenights.store.service.CatalogService;
import com.fluffygamenights.store.service.Checks;
import com.fluffygamenights.store.service.Requests;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Sales history, customers and inventory. Every method requires an administrator. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private static final ZoneId STORE_ZONE = ZoneId.of("America/Toronto");

    private final AdminService admin;
    private final CatalogService catalog;
    private final ProductDao products;
    private final OrderDao orders;

    public AdminController(AdminService admin, CatalogService catalog, ProductDao products, OrderDao orders) {
        this.admin = admin;
        this.catalog = catalog;
        this.products = products;
        this.orders = orders;
    }

    /** {@code from} and {@code to} are store-local dates (YYYY-MM-DD), both inclusive. */
    @GetMapping("/orders")
    Page<Order.Sale> sales(@CurrentUser(admin = true) User user, @RequestParam(required = false) Long customerId,
                           @RequestParam(required = false) Long productId, @RequestParam(required = false) LocalDate from,
                           @RequestParam(required = false) LocalDate to, @RequestParam(defaultValue = "0") int page,
                           @RequestParam(defaultValue = "20") int size) {
        Checks.page(page, size, 100);
        return orders.sales(new OrderDao.SalesFilter(customerId, productId, startOf(from),
                to == null ? null : startOf(to.plusDays(1))), page, size);
    }

    private static Instant startOf(LocalDate day) {
        return day == null ? null : day.atStartOfDay(STORE_ZONE).toInstant();
    }

    @GetMapping("/orders/{id}")
    Order order(@CurrentUser(admin = true) User user, @PathVariable long id) {
        return orders.find(id).orElseThrow(() -> ApiException.notFound("Order"));
    }

    @GetMapping("/customers")
    Page<Me> customers(@CurrentUser(admin = true) User user, @RequestParam(required = false) String q,
                       @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        Checks.page(page, size, 100);
        return admin.customers(q, page, size);
    }

    @GetMapping("/customers/{id}")
    Me customer(@CurrentUser(admin = true) User user, @PathVariable long id) {
        return admin.customer(id);
    }

    @PutMapping("/customers/{id}")
    Me updateCustomer(@CurrentUser(admin = true) User user, @PathVariable long id, @RequestBody Requests.Profile body) {
        return admin.updateCustomer(id, body);
    }

    /** Includes inactive products. */
    @GetMapping("/products")
    Page<Product> products(@CurrentUser(admin = true) User user, @RequestParam(required = false) String q,
                           @RequestParam(defaultValue = "name_asc") String sort,
                           @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return catalog.search(new ProductDao.Filter(q, null, null, null, true), sort, page, size);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    Product addProduct(@CurrentUser(admin = true) User user, @RequestBody AdminService.NewProduct body) {
        return admin.addProduct(user, body);
    }

    @PatchMapping("/products/{id}/stock")
    Product changeStock(@CurrentUser(admin = true) User user, @PathVariable long id, @RequestBody Requests.StockChange body) {
        return admin.changeStock(user, id, body.delta());
    }

    @GetMapping("/inventory/history")
    Page<InventoryEvent> history(@CurrentUser(admin = true) User user, @RequestParam(required = false) Long productId,
                                 @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        Checks.page(page, size, 100);
        return products.history(productId, page, size);
    }
}
