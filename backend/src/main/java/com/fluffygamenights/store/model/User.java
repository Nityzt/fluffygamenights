package com.fluffygamenights.store.model;

public record User(long id, String email, String passwordHash, String firstName, String lastName,
                   String role, Address shippingAddress, Address billingAddress,
                   boolean billingSameAsShipping, SavedCard card) {
    public boolean isAdmin() {
        return "ADMIN".equals(role);
    }
}
