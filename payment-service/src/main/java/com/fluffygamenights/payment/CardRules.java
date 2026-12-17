package com.fluffygamenights.payment;

import java.time.YearMonth;

/** Card checks: Luhn checksum, brand from the first digit, and expiry. */
final class CardRules {
    private CardRules() {}

    static boolean luhnValid(String digits) {
        if (digits == null || !digits.matches("\\d{13,19}")) return false;
        int sum = 0;
        boolean twice = false;
        for (int i = digits.length() - 1; i >= 0; i--) {
            int d = digits.charAt(i) - '0';
            if (twice) {
                d *= 2;
                if (d > 9) d -= 9;
            }
            sum += d;
            twice = !twice;
        }
        return sum % 10 == 0;
    }

    /** Returns null when the brand is not supported. */
    static String brand(String digits) {
        return switch (digits.charAt(0)) {
            case '4' -> "VISA";
            case '5' -> "MASTERCARD";
            case '3' -> "AMEX";
            default -> null;
        };
    }

    static boolean expired(int month, int year, YearMonth now) {
        return YearMonth.of(year, month).isBefore(now);
    }
}
