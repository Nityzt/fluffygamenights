package com.fluffygamenights.store;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fluffygamenights.store.model.Address;
import com.fluffygamenights.store.service.ApiException;
import com.fluffygamenights.store.service.Checks;
import com.fluffygamenights.store.service.Tax;
import org.junit.jupiter.api.Test;

class RulesTest {
    @Test
    void taxRoundsHalfUp() {
        assertThat(Tax.cents("ON", 5499)).isEqualTo(715); // 714.87
        assertThat(Tax.cents("AB", 10)).isEqualTo(1);     // 0.5
        assertThat(Tax.cents("QC", 0)).isZero();
    }

    @Test
    void postalCodeIsNormalized() {
        Address a = new Checks().address(new Address(" 1 Main St ", "Toronto", "ON", "m5h-2n2", ""), "a");
        assertThat(a).isEqualTo(new Address("1 Main St", "Toronto", "ON", "M5H 2N2", null));
    }

    @Test
    void everyProblemIsReported() {
        Checks checks = new Checks();
        checks.address(new Address("", "Toronto", "XX", "12345", null), "a");
        assertThatThrownBy(checks::done).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.details()).extracting("field").containsExactly("a.street", "a.province", "a.postal"));
    }
}
