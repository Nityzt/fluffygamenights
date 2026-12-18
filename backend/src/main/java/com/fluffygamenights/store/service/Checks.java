package com.fluffygamenights.store.service;

import com.fluffygamenights.store.model.Address;
import com.fluffygamenights.store.service.ApiException.Detail;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** Collects every problem in a request, so the user sees them all at once. */
public final class Checks {
    private final List<Detail> problems = new ArrayList<>();

    public Checks require(boolean ok, String field, String issue) {
        if (!ok) problems.add(Detail.field(field, issue));
        return this;
    }

    public void add(List<Detail> more) {
        problems.addAll(more);
    }

    public void done() {
        if (!problems.isEmpty()) throw ApiException.validation(List.copyOf(problems));
    }

    /** Returns the trimmed text; a missing or too long value is recorded as a problem. */
    public String text(String value, String field, int max) {
        String v = value == null ? "" : value.trim();
        require(!v.isEmpty(), field, "is required");
        require(v.length() <= max, field, "must be at most " + max + " characters");
        return v;
    }

    /** Checks the address and returns it trimmed, with the postal code written as A1A 1A1. */
    public Address address(Address a, String field) {
        if (a == null) {
            require(false, field, "is required");
            return null;
        }
        String street = text(a.street(), field + ".street", 200);
        String city = text(a.city(), field + ".city", 100);
        require(Tax.isProvince(a.province()), field + ".province", "must be a Canadian province code");
        String postal = a.postal() == null ? "" : a.postal();
        if (!postal.matches("[A-Za-z]\\d[A-Za-z][ -]?\\d[A-Za-z]\\d")) {
            require(false, field + ".postal", "must be a Canadian postal code");
        } else {
            String c = postal.replaceAll("[ -]", "").toUpperCase();
            postal = c.substring(0, 3) + " " + c.substring(3);
        }
        String phone = a.phone() == null || a.phone().isBlank() ? null : a.phone().trim();
        require(phone == null || phone.length() <= 40, field + ".phone", "must be at most 40 characters");
        return new Address(street, city, a.province(), postal, phone);
    }

    /** Format only; the payment service checks the number, brand and expiry. */
    public boolean card(Requests.Card c, String field) {
        int before = problems.size();
        require(c.number() != null && c.number().matches("\\d{13,19}"), field + ".number", "must be 13 to 19 digits");
        require(c.expMonth() != null && c.expMonth() >= 1 && c.expMonth() <= 12, field + ".expMonth", "must be between 1 and 12");
        require(c.expYear() != null, field + ".expYear", "is required");
        require(c.cvv() != null && c.cvv().matches("\\d{3,4}"), field + ".cvv", "must be 3 or 4 digits");
        return problems.size() == before;
    }

    public void uuid(String value, String field) {
        require(isUuid(value), field, "must be a UUID");
    }

    public static boolean isUuid(String value) {
        if (value == null || value.length() != 36) return false;
        try {
            UUID.fromString(value);
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    public static void page(int page, int size, int maxSize) {
        Checks c = new Checks();
        c.require(page >= 0, "page", "must be 0 or more");
        c.require(size >= 1 && size <= maxSize, "size", "must be between 1 and " + maxSize);
        c.done();
    }
}
