package com.fluffygamenights.store.service;

import com.fluffygamenights.store.dao.ProductDao;
import com.fluffygamenights.store.model.Page;
import com.fluffygamenights.store.model.Product;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

/** Read-only product browsing. */
@Service
public class CatalogService {
    public record Category(String slug, String name, int count) {}
    public record Brand(String name, int count) {}

    /** Slug to display name, in the order the shop lists them. */
    public static final Map<String, String> CATEGORIES = new LinkedHashMap<>();

    static {
        CATEGORIES.put("classics", "Classics");
        CATEGORIES.put("strategy", "Strategy");
        CATEGORIES.put("party", "Party");
        CATEGORIES.put("family", "Family");
        CATEGORIES.put("cooperative", "Cooperative");
        CATEGORIES.put("two-player", "Two-Player");
        CATEGORIES.put("card-games", "Card Games");
    }

    private final ProductDao products;

    public CatalogService(ProductDao products) {
        this.products = products;
    }

    public Page<Product> search(ProductDao.Filter filter, String sort, int page, int size) {
        if (!ProductDao.isSort(sort)) {
            throw ApiException.invalid("sort", "must be price_asc, price_desc, name_asc or name_desc");
        }
        Checks.page(page, size, 48);
        return products.search(filter, sort, page, size);
    }

    public Product get(long id) {
        return products.find(id).filter(Product::active).orElseThrow(() -> ApiException.notFound("Product"));
    }

    public List<Product> bestsellers(int limit) {
        if (limit < 1 || limit > 20) throw ApiException.invalid("limit", "must be between 1 and 20");
        return products.bestsellers(limit);
    }

    public List<Category> categories() {
        Map<String, Integer> counts = products.countBy("category");
        return CATEGORIES.entrySet().stream().filter(e -> counts.containsKey(e.getKey()))
                .map(e -> new Category(e.getKey(), e.getValue(), counts.get(e.getKey()))).toList();
    }

    public List<Brand> brands() {
        return products.countBy("brand").entrySet().stream().map(e -> new Brand(e.getKey(), e.getValue())).toList();
    }
}
