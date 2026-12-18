package com.fluffygamenights.store.service;

import com.fluffygamenights.store.model.Address;

/** Request bodies. Fields may be missing, so numbers and booleans are nullable until checked. */
public final class Requests {
    private Requests() {}

    public record Card(String number, String holder, Integer expMonth, Integer expYear, String cvv) {}

    public record Register(String email, String password, String firstName, String lastName,
                           Address shippingAddress, Boolean billingSameAsShipping, Address billingAddress,
                           Card card, String guestCartId) {
        Profile profile() {
            return new Profile(firstName, lastName, shippingAddress, billingSameAsShipping, billingAddress, card);
        }
    }

    public record Login(String email, String password, String guestCartId) {}

    public record Profile(String firstName, String lastName, Address shippingAddress,
                          Boolean billingSameAsShipping, Address billingAddress, Card card) {}

    public record Password(String currentPassword, String newPassword) {}

    public record AddItem(Long productId, Integer qty) {}

    public record Quantity(Integer qty) {}

    public record Shipping(Boolean useSaved, Address address) {}

    public record Billing(Boolean sameAsShipping, Boolean useSaved, Address address) {}

    public record Payment(Boolean useSaved, Card card) {}

    public record Checkout(Integer expectedTotalCents, Shipping shipping, Billing billing, Payment payment,
                           Boolean saveAsDefault) {}

    public record StockChange(Integer delta) {}
}
