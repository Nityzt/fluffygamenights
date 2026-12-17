package com.fluffygamenights.store.web;

import com.fluffygamenights.store.dao.OrderDao;
import com.fluffygamenights.store.model.Me;
import com.fluffygamenights.store.model.Order;
import com.fluffygamenights.store.model.Page;
import com.fluffygamenights.store.model.User;
import com.fluffygamenights.store.service.AccountService;
import com.fluffygamenights.store.service.ApiException;
import com.fluffygamenights.store.service.Checks;
import com.fluffygamenights.store.service.Requests;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class AccountController {
    private final AccountService accounts;
    private final OrderDao orders;

    public AccountController(AccountService accounts, OrderDao orders) {
        this.accounts = accounts;
        this.orders = orders;
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    AccountService.Session register(@RequestBody Requests.Register body,
                                    @RequestHeader(name = "X-Cart-Id", required = false) String cartId) {
        return accounts.register(body, cartId);
    }

    @PostMapping("/auth/login")
    AccountService.Session login(@RequestBody Requests.Login body,
                                 @RequestHeader(name = "X-Cart-Id", required = false) String cartId) {
        return accounts.login(body, cartId);
    }

    @GetMapping("/me")
    Me me(@CurrentUser User user) {
        return Me.of(user);
    }

    @PutMapping("/me")
    Me update(@CurrentUser User user, @RequestBody Requests.Profile body) {
        return accounts.update(user, body);
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void password(@CurrentUser User user, @RequestBody Requests.Password body) {
        accounts.changePassword(user, body);
    }

    @GetMapping("/me/orders")
    Page<Order.Summary> orders(@CurrentUser User user, @RequestParam(defaultValue = "0") int page,
                               @RequestParam(defaultValue = "10") int size) {
        Checks.page(page, size, 50);
        return orders.forUser(user.id(), page, size);
    }

    @GetMapping("/me/orders/{id}")
    Order order(@CurrentUser User user, @PathVariable long id) {
        return orders.find(id).filter(o -> o.userId() == user.id())
                .orElseThrow(() -> ApiException.notFound("Order"));
    }
}
