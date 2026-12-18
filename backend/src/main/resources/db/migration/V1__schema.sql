CREATE TABLE products (
  id                  BIGINT PRIMARY KEY AUTO_INCREMENT,
  sku                 VARCHAR(40)  NOT NULL UNIQUE,
  name                VARCHAR(160) NOT NULL,
  description         TEXT         NOT NULL,
  category            VARCHAR(40)  NOT NULL,
  brand               VARCHAR(120) NOT NULL,
  mechanics           TEXT         NOT NULL, -- JSON array of strings
  price_cents         INT          NOT NULL,
  stock               INT          NOT NULL,
  active              BOOLEAN      NOT NULL DEFAULT TRUE,
  image_url           VARCHAR(255) NOT NULL,
  min_players         INT          NOT NULL,
  max_players         INT          NOT NULL,
  play_minutes        INT          NOT NULL,
  min_age             INT          NOT NULL,
  complexity          INT          NOT NULL,
  moods               TEXT         NOT NULL, -- JSON array of strings
  bundle_role         VARCHAR(20)  NULL,
  rules_summary       TEXT         NOT NULL,
  rules_url           VARCHAR(255) NULL,
  low_stock_threshold INT          NOT NULL DEFAULT 5,
  avg_rating          DECIMAL(2,1) NULL,
  review_count        INT          NOT NULL DEFAULT 0,
  INDEX idx_products_category (category),
  INDEX idx_products_brand (brand),
  CONSTRAINT chk_products_stock CHECK (stock >= 0),
  CONSTRAINT chk_products_price CHECK (price_cents >= 0)
);

-- Address rows are never updated: a change inserts a new row, so old orders keep their address.
CREATE TABLE addresses (
  id       BIGINT PRIMARY KEY AUTO_INCREMENT,
  street   VARCHAR(200) NOT NULL,
  city     VARCHAR(100) NOT NULL,
  province CHAR(2)      NOT NULL,
  postal   CHAR(7)      NOT NULL,
  phone    VARCHAR(40)  NULL
);

CREATE TABLE users (
  id                       BIGINT PRIMARY KEY AUTO_INCREMENT,
  email                    VARCHAR(254) NOT NULL UNIQUE,
  password_hash            VARCHAR(100) NOT NULL,
  first_name               VARCHAR(100) NOT NULL,
  last_name                VARCHAR(100) NOT NULL,
  role                     VARCHAR(10)  NOT NULL,
  shipping_address_id      BIGINT       NULL,
  billing_address_id       BIGINT       NULL,
  billing_same_as_shipping BOOLEAN      NOT NULL DEFAULT TRUE,
  card_token               VARCHAR(80)  NULL, -- never the card number or CVV
  card_brand               VARCHAR(20)  NULL,
  card_last4               CHAR(4)      NULL,
  card_exp_month           INT          NULL,
  card_exp_year            INT          NULL,
  FOREIGN KEY (shipping_address_id) REFERENCES addresses (id),
  FOREIGN KEY (billing_address_id) REFERENCES addresses (id)
);

-- user_id is NULL for guest carts. Prices are never stored in a cart.
CREATE TABLE carts (
  id      CHAR(36) PRIMARY KEY,
  user_id BIGINT NULL UNIQUE,
  FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE cart_items (
  id         BIGINT PRIMARY KEY AUTO_INCREMENT,
  cart_id    CHAR(36) NOT NULL,
  product_id BIGINT   NOT NULL,
  qty        INT      NOT NULL,
  UNIQUE (cart_id, product_id),
  FOREIGN KEY (cart_id) REFERENCES carts (id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products (id)
);

CREATE TABLE orders (
  id                  BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id             BIGINT      NOT NULL,
  idempotency_key     CHAR(36)    NOT NULL,
  status              VARCHAR(12) NOT NULL,
  created_at          DATETIME(3) NOT NULL, -- UTC
  shipping_address_id BIGINT      NOT NULL,
  billing_address_id  BIGINT      NOT NULL,
  card_brand          VARCHAR(20) NOT NULL,
  card_last4          CHAR(4)     NOT NULL,
  transaction_id      VARCHAR(80) NOT NULL,
  subtotal_cents      INT         NOT NULL,
  discount_cents      INT         NOT NULL,
  tax_province        CHAR(2)     NOT NULL,
  tax_rate_bps        INT         NOT NULL,
  tax_cents           INT         NOT NULL,
  total_cents         INT         NOT NULL,
  UNIQUE (user_id, idempotency_key),
  INDEX idx_orders_created (created_at),
  FOREIGN KEY (user_id) REFERENCES users (id),
  FOREIGN KEY (shipping_address_id) REFERENCES addresses (id),
  FOREIGN KEY (billing_address_id) REFERENCES addresses (id)
);

-- SKU, name and price are copied so later product edits do not change past orders.
CREATE TABLE order_items (
  id               BIGINT PRIMARY KEY AUTO_INCREMENT,
  order_id         BIGINT       NOT NULL,
  product_id       BIGINT       NOT NULL,
  sku_snapshot     VARCHAR(40)  NOT NULL,
  name_snapshot    VARCHAR(160) NOT NULL,
  unit_price_cents INT          NOT NULL,
  qty              INT          NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders (id),
  FOREIGN KEY (product_id) REFERENCES products (id)
);

CREATE TABLE inventory_events (
  id          BIGINT PRIMARY KEY AUTO_INCREMENT,
  product_id  BIGINT      NOT NULL,
  delta       INT         NOT NULL,
  stock_after INT         NOT NULL,
  reason      VARCHAR(20) NOT NULL, -- INITIAL, SALE or ADJUSTMENT
  user_id     BIGINT      NULL,
  order_id    BIGINT      NULL,
  created_at  DATETIME(3) NOT NULL, -- UTC
  INDEX idx_inventory_product (product_id, id),
  FOREIGN KEY (product_id) REFERENCES products (id),
  FOREIGN KEY (user_id) REFERENCES users (id),
  FOREIGN KEY (order_id) REFERENCES orders (id)
);
