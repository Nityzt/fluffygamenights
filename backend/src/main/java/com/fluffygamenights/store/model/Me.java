package com.fluffygamenights.store.model;

/** The user as the API shows it: no password hash, no card token. */
public record Me(long id, String email, String firstName, String lastName, String role,
                 Address shippingAddress, Address billingAddress, boolean billingSameAsShipping,
                 CardSummary card) {
    public static Me of(User u) {
        return new Me(u.id(), u.email(), u.firstName(), u.lastName(), u.role(), u.shippingAddress(),
                u.billingAddress(), u.billingSameAsShipping(),
                u.card() == null ? null : u.card().summary());
    }
}
