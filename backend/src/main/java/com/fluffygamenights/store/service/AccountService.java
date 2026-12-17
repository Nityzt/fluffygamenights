package com.fluffygamenights.store.service;

import com.fluffygamenights.store.dao.UserDao;
import com.fluffygamenights.store.model.Address;
import com.fluffygamenights.store.model.Cart;
import com.fluffygamenights.store.model.Me;
import com.fluffygamenights.store.model.SavedCard;
import com.fluffygamenights.store.model.User;
import com.fluffygamenights.store.service.ApiException.Detail;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Registration, sign-in and profile changes. */
@Service
@Transactional
public class AccountService {
    public record Session(String token, Me user, Cart cart, List<Cart.Adjustment> adjustments) {}

    private final UserDao users;
    private final CartService carts;
    private final PaymentClient payments;
    private final TokenService tokens;
    private final PasswordEncoder passwords;

    public AccountService(UserDao users, CartService carts, PaymentClient payments, TokenService tokens,
                          PasswordEncoder passwords) {
        this.users = users;
        this.carts = carts;
        this.payments = payments;
        this.tokens = tokens;
        this.passwords = passwords;
    }

    public Session register(Requests.Register body, String headerCartId) {
        Checks checks = new Checks();
        String email = normalize(body.email());
        checks.require(email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+") && email.length() <= 254, "email",
                "must be a valid email address");
        checkPassword(checks, body.password(), "password");
        User profile = profile(body.profile(), null, checks);
        ApiException taken = new ApiException(409, "EMAIL_TAKEN", "Email already registered",
                Detail.field("email", "already registered"));
        if (users.findByEmail(email).isPresent()) throw taken;
        long id;
        try {
            id = users.insert(new User(0, email, passwords.encode(body.password()), profile.firstName(),
                    profile.lastName(), "CUSTOMER", profile.shippingAddress(), profile.billingAddress(),
                    profile.billingSameAsShipping(), profile.card()));
        } catch (DuplicateKeyException e) { // someone registered the same email at the same moment
            throw taken;
        }
        return session(users.find(id).orElseThrow(), body.guestCartId(), headerCartId);
    }

    public Session login(Requests.Login body, String headerCartId) {
        new Checks().require(body.email() != null && !body.email().isBlank(), "email", "is required")
                .require(body.password() != null && !body.password().isEmpty(), "password", "is required").done();
        User user = users.findByEmail(normalize(body.email()))
                .filter(u -> passwords.matches(body.password(), u.passwordHash()))
                .orElseThrow(() -> new ApiException(401, "INVALID_CREDENTIALS", "Invalid email or password"));
        return session(user, body.guestCartId(), headerCartId);
    }

    private Session session(User user, String bodyCartId, String headerCartId) {
        List<Cart.Adjustment> changes = carts.merge(user, bodyCartId != null ? bodyCartId : headerCartId);
        return new Session(tokens.issue(user.id()), Me.of(user), carts.get(user, null), changes);
    }

    /** Also used by administrators to edit a customer. A missing card keeps the saved one. */
    public Me update(User user, Requests.Profile body) {
        users.updateProfile(user.id(), profile(body, user.card(), new Checks()));
        return Me.of(users.find(user.id()).orElseThrow());
    }

    public void changePassword(User user, Requests.Password body) {
        Checks checks = new Checks();
        checks.require(body.currentPassword() != null
                && passwords.matches(body.currentPassword(), user.passwordHash()), "currentPassword", "incorrect password");
        checkPassword(checks, body.newPassword(), "newPassword");
        checks.done();
        users.updatePassword(user.id(), passwords.encode(body.newPassword()));
    }

    /** Validates the profile and returns it as a user with only the profile fields filled in. */
    private User profile(Requests.Profile b, SavedCard current, Checks checks) {
        String first = checks.text(b.firstName(), "firstName", 100);
        String last = checks.text(b.lastName(), "lastName", 100);
        Address shipping = checks.address(b.shippingAddress(), "shippingAddress");
        checks.require(b.billingSameAsShipping() != null, "billingSameAsShipping", "is required");
        boolean same = !Boolean.FALSE.equals(b.billingSameAsShipping());
        Address billing = same ? null : checks.address(b.billingAddress(), "billingAddress");
        SavedCard card = current;
        if (b.card() != null && checks.card(b.card(), "card")) card = payments.tokenize(b.card(), checks, "");
        checks.done();
        return new User(0, null, null, first, last, null, shipping, billing, same, card);
    }

    private static void checkPassword(Checks checks, String password, String field) {
        checks.require(password != null && password.length() >= 8, field, "must be at least 8 characters");
        checks.require(password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72, field,
                "must be at most 72 bytes"); // BCrypt's limit
    }

    private static String normalize(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
