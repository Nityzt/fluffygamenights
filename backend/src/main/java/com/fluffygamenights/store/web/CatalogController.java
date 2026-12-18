package com.fluffygamenights.store.web;

import com.fluffygamenights.store.dao.ProductDao;
import com.fluffygamenights.store.model.Page;
import com.fluffygamenights.store.model.Product;
import com.fluffygamenights.store.service.CatalogService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class CatalogController {
    private final CatalogService catalog;

    public CatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/products")
    Page<Product> list(@RequestParam(required = false) String q, @RequestParam(required = false) String category,
                       @RequestParam(required = false) String brand, @RequestParam(required = false) String mechanic,
                       @RequestParam(defaultValue = "name_asc") String sort,
                       @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        return catalog.search(new ProductDao.Filter(q, category, brand, mechanic, false), sort, page, size);
    }

    @GetMapping("/products/bestsellers")
    List<Product> bestsellers(@RequestParam(defaultValue = "8") int limit) {
        return catalog.bestsellers(limit);
    }

    @GetMapping("/products/{id}")
    Product get(@PathVariable long id) {
        return catalog.get(id);
    }

    @GetMapping("/categories")
    List<CatalogService.Category> categories() {
        return catalog.categories();
    }

    @GetMapping("/brands")
    List<CatalogService.Brand> brands() {
        return catalog.brands();
    }
}
