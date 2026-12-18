package com.fluffygamenights.store.service;

import com.fluffygamenights.store.dao.CartDao;
import com.fluffygamenights.store.dao.ProductDao;
import com.fluffygamenights.store.model.Cart;
import com.fluffygamenights.store.model.Product;
import com.fluffygamenights.store.model.User;
import com.fluffygamenights.store.service.ApiException.Detail;
import java.util.ArrayList;
import java.util.List;
import java.util.function.LongFunction;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Cart rules. Every cart returned is priced from the current product data. */
@Service
@Transactional
public class CartService {
    private static final int MAX_QTY = 999;

    private final CartDao carts;
    private final ProductDao products;

    public CartService(CartDao carts, ProductDao products) {
        this.carts = carts;
        this.products = products;
    }

    public String createGuest() {
        return carts.createGuest();
    }

    /** The signed-in user's cart, or else the guest cart named by the X-Cart-Id header. */
    private String resolve(User user, String guestId) {
        if (user != null) return carts.forUser(user.id());
        if (!Checks.isUuid(guestId) || !carts.guestExists(guestId)) throw ApiException.notFound("Cart");
        return guestId;
    }

    static String province(User user) {
        return user == null || user.shippingAddress() == null
                ? Tax.DEFAULT_PROVINCE : user.shippingAddress().province();
    }

    public Cart get(User user, String guestId) {
        return price(resolve(user, guestId), province(user));
    }

    public Cart add(User user, String guestId, Requests.AddItem body) {
        new Checks().require(body.productId() != null, "productId", "is required")
                .require(validQty(body.qty()), "qty", "must be between 1 and " + MAX_QTY).done();
        String cart = resolve(user, guestId);
        int have = carts.items(cart).stream().filter(i -> i.productId() == body.productId())
                .mapToInt(CartDao.Item::qty).sum();
        checkStock(body.productId(), have + body.qty());
        carts.put(cart, body.productId(), have + body.qty());
        return price(cart, province(user));
    }

    public Cart setQty(User user, String guestId, long lineId, Requests.Quantity body) {
        new Checks().require(validQty(body.qty()), "qty", "must be between 1 and " + MAX_QTY).done();
        String cart = resolve(user, guestId);
        CartDao.Item line = carts.items(cart).stream().filter(i -> i.id() == lineId).findFirst()
                .orElseThrow(() -> ApiException.notFound("Cart line"));
        checkStock(line.productId(), body.qty());
        carts.put(cart, line.productId(), body.qty());
        return price(cart, province(user));
    }

    public Cart remove(User user, String guestId, long lineId) {
        String cart = resolve(user, guestId);
        if (!carts.removeLine(cart, lineId)) throw ApiException.notFound("Cart line");
        return price(cart, province(user));
    }

    private static boolean validQty(Integer qty) {
        return qty != null && qty >= 1 && qty <= MAX_QTY;
    }

    private void checkStock(long productId, int requested) {
        Product p = products.find(productId).orElseThrow(() -> ApiException.notFound("Product"));
        if (!p.active()) {
            throw new ApiException(409, "PRODUCT_UNAVAILABLE", p.name() + " is no longer available",
                    Detail.unavailable(productId));
        }
        if (requested > p.stock()) {
            throw new ApiException(409, "INSUFFICIENT_STOCK", "Only " + p.stock() + " left",
                    Detail.shortage(productId, requested, p.stock()));
        }
    }

    Cart price(String cartId, String province) {
        return price(cartId, province, carts.items(cartId), id -> products.find(id).orElseThrow());
    }

    /** Unavailable lines are listed but left out of the totals. */
    static Cart price(String cartId, String province, List<CartDao.Item> items, LongFunction<Product> product) {
        List<Cart.Line> lines = new ArrayList<>();
        int subtotal = 0;
        for (CartDao.Item i : items) {
            Product p = product.apply(i.productId());
            boolean available = p.active() && p.stock() > 0;
            int total = p.priceCents() * i.qty();
            if (available) subtotal += total;
            lines.add(new Cart.Line(i.id(), p.id(), p.name(), p.imageUrl(), p.priceCents(), i.qty(), total,
                    null, p.active() ? p.stock() : 0, available));
        }
        int tax = Tax.cents(province, subtotal);
        return new Cart(cartId, lines, List.of(), subtotal, 0, tax, province, subtotal + tax);
    }

    /** Moves a guest cart into the user's cart, limits it to the stock, and reports what changed. */
    public List<Cart.Adjustment> merge(User user, String guestId) {
        List<Cart.Adjustment> changes = new ArrayList<>();
        if (!Checks.isUuid(guestId) || !carts.guestExists(guestId)) return changes;
        String target = carts.forUser(user.id());
        List<CartDao.Item> existing = carts.items(target);
        for (CartDao.Item line : carts.items(guestId)) {
            Product p = products.find(line.productId()).orElseThrow();
            if (!p.active() || p.stock() == 0) {
                changes.add(new Cart.Adjustment(p.id(), p.name(), "REMOVED_UNAVAILABLE", line.qty(), 0));
                continue;
            }
            int have = existing.stream().filter(i -> i.productId() == p.id()).mapToInt(CartDao.Item::qty).sum();
            int wanted = have + line.qty();
            int qty = Math.max(have, Math.min(wanted, p.stock()));
            if (qty > have) carts.put(target, p.id(), qty);
            if (qty < wanted) {
                changes.add(new Cart.Adjustment(p.id(), p.name(), "QTY_REDUCED", wanted, qty));
            } else if (have > 0) {
                changes.add(new Cart.Adjustment(p.id(), p.name(), "MERGED", have, qty));
            }
        }
        carts.delete(guestId);
        return changes;
    }
}
