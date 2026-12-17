package com.fluffygamenights.store.web;

import com.fluffygamenights.store.model.Cart;
import com.fluffygamenights.store.model.Order;
import com.fluffygamenights.store.model.User;
import com.fluffygamenights.store.service.CartService;
import com.fluffygamenights.store.service.CheckoutService;
import com.fluffygamenights.store.service.MailService;
import com.fluffygamenights.store.service.Requests;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Carts work for guests (X-Cart-Id header) and signed-in users; checkout needs a signed-in user. */
@RestController
@RequestMapping("/api")
public class CartController {
    private static final String CART = "X-Cart-Id";

    private final CartService carts;
    private final CheckoutService checkout;
    private final MailService mail;

    public CartController(CartService carts, CheckoutService checkout, MailService mail) {
        this.carts = carts;
        this.checkout = checkout;
        this.mail = mail;
    }

    @PostMapping("/cart")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, String> create() {
        return Map.of("cartId", carts.createGuest());
    }

    @GetMapping("/cart")
    Cart get(@CurrentUser(required = false) User user, @RequestHeader(name = CART, required = false) String id) {
        return carts.get(user, id);
    }

    @PostMapping("/cart/items")
    Cart add(@CurrentUser(required = false) User user, @RequestHeader(name = CART, required = false) String id,
             @RequestBody Requests.AddItem body) {
        return carts.add(user, id, body);
    }

    @PatchMapping("/cart/items/{lineId}")
    Cart setQty(@CurrentUser(required = false) User user, @RequestHeader(name = CART, required = false) String id,
                @PathVariable long lineId, @RequestBody Requests.Quantity body) {
        return carts.setQty(user, id, lineId, body);
    }

    @DeleteMapping("/cart/items/{lineId}")
    Cart remove(@CurrentUser(required = false) User user, @RequestHeader(name = CART, required = false) String id,
                @PathVariable long lineId) {
        return carts.remove(user, id, lineId);
    }

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    Order checkout(@CurrentUser User user, @RequestHeader(name = "Idempotency-Key", required = false) String key,
                   @RequestBody Requests.Checkout body) {
        CheckoutService.Result result = checkout.checkout(user.id(), key, body);
        if (result.created()) mail.confirmOrder(user, result.order());
        return result.order();
    }
}
