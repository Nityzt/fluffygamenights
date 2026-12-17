package com.fluffygamenights.store.service;

import java.util.Map;

/** Sales tax by province, in basis points (1300 = 13%). The frontend uses the same table. */
public final class Tax {
    public static final String DEFAULT_PROVINCE = "ON";

    private static final Map<String, Integer> BPS = Map.ofEntries(
            Map.entry("AB", 500), Map.entry("BC", 1200), Map.entry("MB", 1200), Map.entry("NB", 1500),
            Map.entry("NL", 1500), Map.entry("NS", 1400), Map.entry("NT", 500), Map.entry("NU", 500),
            Map.entry("ON", 1300), Map.entry("PE", 1500), Map.entry("QC", 1498), Map.entry("SK", 1100),
            Map.entry("YT", 500));

    private Tax() {}

    public static boolean isProvince(String code) {
        return code != null && BPS.containsKey(code);
    }

    public static int bps(String province) {
        return BPS.get(province);
    }

    /** Rounds half up to the nearest cent. */
    public static int cents(String province, int baseCents) {
        return (int) (((long) bps(province) * baseCents + 5000) / 10_000);
    }
}
