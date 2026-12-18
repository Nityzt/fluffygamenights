package com.fluffygamenights.store.service;

import com.fluffygamenights.store.dao.CartDao;
import com.fluffygamenights.store.dao.OrderDao;
import com.fluffygamenights.store.dao.ProductDao;
import com.fluffygamenights.store.dao.UserDao;
import com.fluffygamenights.store.model.Address;
import com.fluffygamenights.store.model.Cart;
import com.fluffygamenights.store.model.Order;
import com.fluffygamenights.store.model.Product;
import com.fluffygamenights.store.model.SavedCard;
import com.fluffygamenights.store.model.User;
import com.fluffygamenights.store.service.ApiException.Detail;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Places an order in one transaction: if any step fails, stock, cart and orders stay as they were.
 * Order of checks: request, empty cart, unavailable items, stock, price, payment.
 */
@Service
public class CheckoutService {
    /** {@code created} is false when a repeated key returned an earlier order. */
    public record Result(Order order, boolean created) {}

    private final UserDao users;
    private final CartDao carts;
    private final ProductDao products;
    private final OrderDao orders;
    private final PaymentClient payments;

    public CheckoutService(UserDao users, CartDao carts, ProductDao products, OrderDao orders, PaymentClient payments) {
        this.users = users;
        this.carts = carts;
        this.products = products;
        this.orders = orders;
        this.payments = payments;
    }

    @Transactional
    public Result checkout(long userId, String key, Requests.Checkout body) {
        Checks keyCheck = new Checks();
        keyCheck.uuid(key, "Idempotency-Key");
        keyCheck.done();

        users.lock(userId);
        Optional<Long> earlier = orders.findByKey(userId, key);
        if (earlier.isPresent()) return new Result(orders.find(earlier.get()).orElseThrow(), false);

        User user = users.find(userId).orElseThrow();
        Checks checks = new Checks();
        checks.require(body.expectedTotalCents() != null && body.expectedTotalCents() >= 0,
                "expectedTotalCents", "must be 0 or more");
        Address shipping = shipping(user, body.shipping(), checks);
        Address billing = billing(user, body.billing(), shipping, checks);
        SavedCard card = card(user, body.payment(), checks);
        checks.done();

        String cartId = carts.forUser(userId);
        List<CartDao.Item> items = carts.items(cartId);
        if (items.isEmpty()) throw new ApiException(409, "CART_EMPTY", "Your cart is empty");

        // Lock in id order so that two checkouts can never wait for each other.
        Map<Long, Product> locked = new TreeMap<>();
        items.stream().map(CartDao.Item::productId).sorted()
                .forEach(id -> locked.put(id, products.lock(id).orElseThrow()));
        checkStock(items, locked);

        Cart cart = CartService.price(cartId, CartService.province(user), items, locked::get);
        if (cart.totalCents() != body.expectedTotalCents()) {
            throw new ApiException(409, "PRICE_CHANGED", "Prices changed since you last looked", List.of(), cart);
        }

        // The order is taxed for the address it ships to, which may differ from the cart estimate.
        int subtotal = cart.subtotalCents();
        int tax = Tax.cents(shipping.province(), subtotal);
        String transactionId = payments.authorize(card.token(), subtotal + tax);

        List<Order.Item> orderItems = items.stream().map(i -> {
            Product p = locked.get(i.productId());
            return new Order.Item(p.id(), p.sku(), p.name(), p.priceCents(), i.qty(), 0, null);
        }).toList();
        long orderId = orders.insert(new Order(0, null, userId, "PLACED", Instant.now().truncatedTo(ChronoUnit.MILLIS),
                shipping, billing, card.summary().brand(), card.summary().last4(), transactionId, orderItems,
                subtotal, 0, shipping.province(), Tax.bps(shipping.province()), tax, subtotal + tax), key);
        for (CartDao.Item i : items) {
            products.changeStock(locked.get(i.productId()), -i.qty(), "SALE", userId, orderId);
        }
        carts.clear(cartId);
        if (Boolean.TRUE.equals(body.saveAsDefault())) saveDefaults(user, body, shipping, billing, card);
        return new Result(orders.find(orderId).orElseThrow(), true);
    }

    private static void checkStock(List<CartDao.Item> items, Map<Long, Product> locked) {
        List<Detail> unavailable = new ArrayList<>();
        List<Detail> shortages = new ArrayList<>();
        for (CartDao.Item i : items) {
            Product p = locked.get(i.productId());
            if (!p.active() || p.stock() == 0) unavailable.add(Detail.unavailable(p.id()));
            else if (i.qty() > p.stock()) shortages.add(Detail.shortage(p.id(), i.qty(), p.stock()));
        }
        if (!unavailable.isEmpty()) {
            throw new ApiException(409, "PRODUCT_UNAVAILABLE", "Some items are no longer available", unavailable, null);
        }
        if (!shortages.isEmpty()) {
            throw new ApiException(409, "INSUFFICIENT_STOCK", "Not enough stock for some items", shortages, null);
        }
    }

    private static Address shipping(User user, Requests.Shipping s, Checks checks) {
        if (s == null || s.useSaved() == null) {
            checks.require(false, "shipping", "is required");
            return null;
        }
        if (!s.useSaved()) return checks.address(s.address(), "shipping.address");
        checks.require(user.shippingAddress() != null, "shipping", "no saved shipping address");
        return user.shippingAddress();
    }

    private static Address billing(User user, Requests.Billing b, Address shipping, Checks checks) {
        if (b != null && Boolean.TRUE.equals(b.sameAsShipping())) return shipping;
        if (b != null && Boolean.TRUE.equals(b.useSaved())) {
            Address saved = user.billingSameAsShipping() ? user.shippingAddress() : user.billingAddress();
            checks.require(saved != null, "billing", "no saved billing address");
            return saved;
        }
        return checks.address(b == null ? null : b.address(), "billing.address");
    }

    private SavedCard card(User user, Requests.Payment p, Checks checks) {
        if (p == null || p.useSaved() == null) {
            checks.require(false, "payment", "is required");
            return null;
        }
        if (p.useSaved()) {
            checks.require(user.card() != null, "payment", "no saved card");
            return user.card();
        }
        if (p.card() == null) {
            checks.require(false, "payment.card", "is required");
            return null;
        }
        checks.text(p.card().holder(), "payment.card.holder", 200);
        return checks.card(p.card(), "payment.card") ? payments.tokenize(p.card(), checks, "payment.") : null;
    }

    private void saveDefaults(User u, Requests.Checkout body, Address shipping, Address billing, SavedCard card) {
        boolean newShipping = !body.shipping().useSaved();
        boolean sameBilling = Boolean.TRUE.equals(body.billing().sameAsShipping());
        boolean newBilling = !sameBilling && !Boolean.TRUE.equals(body.billing().useSaved());
        boolean same = newBilling ? false : (sameBilling && newShipping) || u.billingSameAsShipping();
        Address savedBilling = same ? null : newBilling ? billing : u.billingAddress();
        users.updateProfile(u.id(), new User(u.id(), u.email(), null, u.firstName(), u.lastName(), u.role(),
                newShipping ? shipping : u.shippingAddress(), savedBilling, same,
                body.payment().useSaved() ? u.card() : card));
    }
}
