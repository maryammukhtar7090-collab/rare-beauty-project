-- =====================================================================
-- Rare Beauty Store  |  MySQL Workbench database
-- Matches the class E-Commerce ER Diagram: 11 tables
-- categories, products, users, addresses, cart, cart_items, reviews,
-- orders, order_items, payments, shipments
-- Run in MySQL Workbench: File > Open SQL Script > Execute (lightning icon)
-- ERD: Database > Reverse Engineer > rare_beauty_db
-- =====================================================================

DROP DATABASE IF EXISTS rare_beauty_db;
CREATE DATABASE rare_beauty_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE rare_beauty_db;

-- ---------------------------------------------------------------------
-- 1. categories  (parent_id -> categories = "parent of", self relation)
-- ---------------------------------------------------------------------
CREATE TABLE categories (
  category_id  INT          NOT NULL AUTO_INCREMENT,
  parent_id    INT          NULL,
  name         VARCHAR(100) NOT NULL,
  description  VARCHAR(255) NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (category_id),
  CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id)
    REFERENCES categories (category_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. products  (category "has" many products)
-- ---------------------------------------------------------------------
CREATE TABLE products (
  product_id      INT           NOT NULL AUTO_INCREMENT,
  category_id     INT           NOT NULL,
  name            VARCHAR(150)  NOT NULL,
  description     TEXT          NULL,
  price           DECIMAL(10,2) NOT NULL,
  stock_quantity  INT           NOT NULL DEFAULT 0,
  sku             VARCHAR(50)   NOT NULL,
  image_url       VARCHAR(255)  NULL,
  is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (product_id),
  UNIQUE KEY uq_products_sku (sku),
  CONSTRAINT chk_products_price CHECK (price >= 0),
  CONSTRAINT chk_products_stock CHECK (stock_quantity >= 0),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id)
    REFERENCES categories (category_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=101;

-- ---------------------------------------------------------------------
-- 3. users
-- ---------------------------------------------------------------------
CREATE TABLE users (
  user_id        INT          NOT NULL AUTO_INCREMENT,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  phone          VARCHAR(20)  NULL,
  role           ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. addresses  (user "has" many addresses)
-- ---------------------------------------------------------------------
CREATE TABLE addresses (
  address_id   INT          NOT NULL AUTO_INCREMENT,
  user_id      INT          NOT NULL,
  street       VARCHAR(255) NOT NULL,
  city         VARCHAR(100) NOT NULL,
  state        VARCHAR(100) NOT NULL,
  postal_code  VARCHAR(20)  NOT NULL,
  country      VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
  is_default   BOOLEAN      NOT NULL DEFAULT FALSE,
  PRIMARY KEY (address_id),
  CONSTRAINT fk_addresses_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. cart  (user "owns" zero or one cart -> UNIQUE user_id)
-- ---------------------------------------------------------------------
CREATE TABLE cart (
  cart_id     INT      NOT NULL AUTO_INCREMENT,
  user_id     INT      NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (cart_id),
  UNIQUE KEY uq_cart_user (user_id),
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. cart_items  (cart "contains" items, product "added to" cart)
-- ---------------------------------------------------------------------
CREATE TABLE cart_items (
  cart_item_id  INT      NOT NULL AUTO_INCREMENT,
  cart_id       INT      NOT NULL,
  product_id    INT      NOT NULL,
  quantity      INT      NOT NULL DEFAULT 1,
  added_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (cart_item_id),
  UNIQUE KEY uq_cart_product (cart_id, product_id),
  CONSTRAINT chk_cart_items_qty CHECK (quantity > 0),
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id)
    REFERENCES cart (cart_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id)
    REFERENCES products (product_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. reviews  (product "receives" reviews, user "writes" reviews)
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
  review_id   INT      NOT NULL AUTO_INCREMENT,
  product_id  INT      NOT NULL,
  user_id     INT      NOT NULL,
  rating      TINYINT  NOT NULL,
  comment     TEXT     NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (review_id),
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id)
    REFERENCES products (product_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. orders  (user "places" orders, order "ships to" an address)
-- ---------------------------------------------------------------------
CREATE TABLE orders (
  order_id      INT           NOT NULL AUTO_INCREMENT,
  user_id       INT           NOT NULL,
  address_id    INT           NOT NULL,
  order_date    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status        ENUM('pending','processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
  total_amount  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (order_id),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_orders_address FOREIGN KEY (address_id)
    REFERENCES addresses (address_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1001;

-- ---------------------------------------------------------------------
-- 9. order_items  (order "contains" items, product "ordered in")
-- ---------------------------------------------------------------------
CREATE TABLE order_items (
  order_item_id  INT           NOT NULL AUTO_INCREMENT,
  order_id       INT           NOT NULL,
  product_id     INT           NOT NULL,
  quantity       INT           NOT NULL,
  unit_price     DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (order_item_id),
  CONSTRAINT chk_order_items_qty CHECK (quantity > 0),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id)
    REFERENCES orders (order_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id)
    REFERENCES products (product_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 10. payments  (order "paid by" zero or one payment -> UNIQUE order_id)
-- ---------------------------------------------------------------------
CREATE TABLE payments (
  payment_id      INT           NOT NULL AUTO_INCREMENT,
  order_id        INT           NOT NULL,
  amount          DECIMAL(10,2) NOT NULL,
  method          ENUM('card','cod','easypaisa','jazzcash','bank_transfer') NOT NULL,
  status          ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  transaction_id  VARCHAR(50)   NULL,
  paid_at         DATETIME      NULL,
  PRIMARY KEY (payment_id),
  UNIQUE KEY uq_payments_order (order_id),
  UNIQUE KEY uq_payments_txn (transaction_id),
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id)
    REFERENCES orders (order_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 11. shipments  (order "shipped by" zero or one shipment -> UNIQUE order_id)
-- ---------------------------------------------------------------------
CREATE TABLE shipments (
  shipment_id      INT         NOT NULL AUTO_INCREMENT,
  order_id         INT         NOT NULL,
  courier          VARCHAR(50) NOT NULL,
  tracking_number  VARCHAR(50) NULL,
  status           ENUM('pending','in_transit','delivered','returned') NOT NULL DEFAULT 'pending',
  shipped_at       DATETIME    NULL,
  delivered_at     DATETIME    NULL,
  PRIMARY KEY (shipment_id),
  UNIQUE KEY uq_shipments_order (order_id),
  UNIQUE KEY uq_shipments_tracking (tracking_number),
  CONSTRAINT fk_shipments_order FOREIGN KEY (order_id)
    REFERENCES orders (order_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- SAMPLE DATA
-- =====================================================================

INSERT INTO categories (category_id, parent_id, name, description, created_at) VALUES
  (1, NULL, 'Face', 'Foundation, blush, bronzer and highlight', '2026-01-10 09:00:00'),
  (2, NULL, 'Eye', 'Brows, mascara, liner and eyeshadow', '2026-01-10 09:00:00'),
  (3, NULL, 'Lip', 'Lipstick, liner, lip oil and lip sets', '2026-01-10 09:00:00'),
  (4, NULL, 'Body', 'Body care and makeup bags', '2026-01-10 09:00:00'),
  (5, NULL, 'Fragrance', 'Eau de parfum and layering balms', '2026-01-10 09:00:00'),
  (6, NULL, 'Tools', 'Brushes, sponges and brush care', '2026-01-10 09:00:00'),
  (7, NULL, 'Online Only', 'Accessories and home items sold online', '2026-01-10 09:00:00'),
  (8, 1, 'Foundation', 'Longwear foundation shades', '2026-01-10 09:00:00'),
  (9, 1, 'Blush', 'Liquid and powder blush', '2026-01-10 09:00:00'),
  (10, 1, 'Bronzer & Contour', 'Bronzer sticks, powders and liquid contour', '2026-01-10 09:00:00'),
  (11, 1, 'Highlighter', 'Liquid luminizers', '2026-01-10 09:00:00'),
  (12, 1, 'Face Sets', 'Face gift sets and edits', '2026-01-10 09:00:00'),
  (13, 2, 'Brows', 'Brow gels and pencils', '2026-01-10 09:00:00'),
  (14, 2, 'Mascara & Liner', 'Mascara and liquid liner', '2026-01-10 09:00:00'),
  (15, 2, 'Eyeshadow', 'Eyeshadow sticks, palettes and brighteners', '2026-01-10 09:00:00'),
  (16, 3, 'Lipstick & Liner', 'Matte lipsticks and lip liners', '2026-01-10 09:00:00'),
  (17, 3, 'Lip Oil & Balm', 'Tinted lip oils and lip butters', '2026-01-10 09:00:00'),
  (18, 3, 'Lip Sets', 'Lip gift sets', '2026-01-10 09:00:00'),
  (19, 4, 'Body Care', 'Lotions, mists, oils and hand cream', '2026-01-10 09:00:00'),
  (20, 4, 'Bags & Cases', 'Makeup bags and organizers', '2026-01-10 09:00:00'),
  (21, 5, 'Eau de Parfum', 'Full size and travel size perfume', '2026-01-10 09:00:00'),
  (22, 5, 'Layering Balms', 'Solid fragrance layering balms', '2026-01-10 09:00:00'),
  (23, 5, 'Fragrance Sets', 'Fragrance gift sets', '2026-01-10 09:00:00'),
  (24, 6, 'Brushes', 'Face and complexion brushes', '2026-01-10 09:00:00'),
  (25, 6, 'Sponges & Puffs', 'Blending sponges, puffs and cases', '2026-01-10 09:00:00'),
  (26, 6, 'Brush Care', 'Brush cleaners', '2026-01-10 09:00:00'),
  (27, 7, 'Accessories', 'Bags, clutches and hair accessories', '2026-01-10 09:00:00'),
  (28, 7, 'Home', 'Candles and home items', '2026-01-10 09:00:00');

-- products: the same products, images and prices shown on the website
INSERT INTO products (product_id, category_id, name, description, price, stock_quantity, sku, image_url, is_active, created_at) VALUES
  (101, 8, 'True to Myself Natural Matte Longwear Foundation', 'Natural matte, longwear coverage that still feels like skin.', 38.00, 40, 'RB-FAC-001', 'face/SU26-ECOMM-TTM-MATTE-FOUNDATION-SHADE-9_720x (1).jpg', TRUE, '2026-01-15 09:00:00'),
  (102, 9, 'Soft Pinch Liquid Blush Mini', 'Weightless, long-lasting blush that blends into skin for a natural flush.', 16.00, 20, 'RB-FAC-002', 'face/MINI-SPLB-EXT-INTRIGUE-GALLERYwBOX-1440x1952_720x (1).jpg', TRUE, '2026-01-18 10:00:00'),
  (103, 10, 'Warm Wishes Effortless Powder Bronzer', 'Buildable warmth that melts into skin for a sun-kissed look.', 30.00, 50, 'RB-FAC-003', 'face/ECOMM-WW-POWDER-BRONZER-SUMMER-FEELS_720x.jpg', TRUE, '2026-01-21 11:00:00'),
  (104, 9, 'Soft Pinch Liquid Blush', 'Weightless, long-lasting blush that blends into skin for a natural flush.', 25.00, 12, 'RB-FAC-004', 'face/ECOMM-SP-LIQUID-BLUSH-DEWY-RESILIENCE_720x (1).jpg', TRUE, '2026-01-24 12:00:00'),
  (105, 9, 'Soft Pinch Luminous Powder Blush', 'Weightless, long-lasting blush that blends into skin for a natural flush.', 27.00, 15, 'RB-FAC-005', 'face/ECOMM-SOFT-PINCH-LUMINOUS-POWDER-BLUSH-CHEER_720x.jpg', TRUE, '2026-01-27 13:00:00'),
  (106, 10, 'Soft Pinch Liquid Contour', 'Buildable warmth that melts into skin for a sun-kissed look.', 28.00, 6, 'RB-FAC-006', 'face/ECOMM-SOFT-PINCH-LIQUID-CONTOUR-GENTLE_720x.jpg', TRUE, '2026-01-30 14:00:00'),
  (107, 11, 'Positive Light Liquid Luminizer Highlight', 'Liquid highlight for a lit-from-within glow.', 20.00, 15, 'RB-FAC-007', 'face/ECOMM-PL-LIQUID-LUMINIZER-ENLIGHTEN-1440x1952_720x.jpg', TRUE, '2026-02-02 15:00:00'),
  (108, 12, 'Hope Faves Holiday Set', 'A curated set of our bestselling face favorites.', 65.00, 40, 'RB-FAC-008', 'face/ECOMM-HOL26-HOPE-FAVES-01_720x (1).jpg', TRUE, '2026-02-05 09:00:00'),
  (109, 12, 'Classic Faves Holiday Set', 'A curated set of our bestselling face favorites.', 85.00, 12, 'RB-FAC-009', 'face/ECOMM-HOL26-CLASSIC-FAVES-01_720x (2).jpg', TRUE, '2026-02-08 10:00:00'),
  (110, 15, 'All of the Above Eyeshadow Stick', 'Easy, blendable color for eyes in seconds.', 22.00, 75, 'RB-EYE-001', 'eye/all-of-the-above-eyeshadow-stick-well-being-1440x1952_720x.jpg', TRUE, '2026-02-11 11:00:00'),
  (111, 13, 'Brow Harmony Precision Pencil', 'Shapes, tints and holds brows all day.', 19.00, 25, 'RB-EYE-002', 'eye/brow-harmony-precision-pencil-soft-blonde-1440x1952_720x.jpg', TRUE, '2026-02-14 12:00:00'),
  (112, 13, 'Brow Harmony Flexible Lifting Gel Jumbo', 'Shapes, tints and holds brows all day.', 30.00, 12, 'RB-EYE-003', 'eye/ECOMM-BH-BROW-GEL-JUMBO-CLEAR_720x (1).jpg', TRUE, '2026-02-17 13:00:00'),
  (113, 13, 'Brow Harmony Tinted Flexible Lifting Gel', 'Shapes, tints and holds brows all day.', 25.00, 15, 'RB-EYE-004', 'eye/ECOMM-BH-TINTED-BROW-GEL-SOFT-BLONDE_720x.jpg', TRUE, '2026-02-20 14:00:00'),
  (114, 15, 'Essential Neutrals Eyeshadow Palette', 'Easy, blendable color for eyes in seconds.', 27.00, 50, 'RB-EYE-005', 'eye/ECOMM-ESSENTIAL-NEUTRALS-EYESHADOW-PALETTE_720x.jpg', TRUE, '2026-02-23 15:00:00'),
  (115, 14, 'Perfect Strokes Matte Liquid Liner', 'Defines and lengthens without clumping or flaking.', 18.00, 50, 'RB-EYE-006', 'eye/ECOMM-PS-MATTE-LIQUID-LINER-BROWN_720x.jpg', TRUE, '2026-02-26 09:00:00'),
  (116, 14, 'Perfect Strokes Volumizing Mascara Brown', 'Defines and lengthens without clumping or flaking.', 20.00, 15, 'RB-EYE-007', 'eye/ECOMM-PS-VOLUMIZING-MASCARA-BROWN_73d6ef67-a4f5-4aad-a8b3-c1b27466ae4b_720x.jpg', TRUE, '2026-03-01 10:00:00'),
  (117, 14, 'Perfect Strokes Universal Volumizing Mascara', 'Defines and lengthens without clumping or flaking.', 19.00, 25, 'RB-EYE-008', 'eye/Full-Size-Mascara-Open-SKU_720x.jpg', TRUE, '2026-03-04 11:00:00'),
  (118, 15, 'Positive Light Under Eye Brightener', 'Easy, blendable color for eyes in seconds.', 25.00, 15, 'RB-EYE-009', 'eye/positive-light-under-eye-brightener-light-1440x1952_720x.jpg', TRUE, '2026-03-07 12:00:00'),
  (119, 17, 'Find Comfort Lip Butter', 'Nourishing, tinted care for soft, glossy lips.', 38.00, 75, 'RB-LIP-001', 'lip/ECOMM-FC-LIP-BUTTER-EASYGOING-CLOSED_720x.jpg', TRUE, '2026-03-10 13:00:00'),
  (120, 18, 'Luminous Faves Holiday Set', 'A gift-ready set of lip favorites.', 30.00, 50, 'RB-LIP-002', 'lip/ECOMM-HOL26-LUMINOUS-FAVES-01_720x (1).jpg', TRUE, '2026-03-13 14:00:00'),
  (121, 18, 'Mauve Faves Holiday Set', 'A gift-ready set of lip favorites.', 50.00, 12, 'RB-LIP-003', 'lip/ECOMM-HOL26-MAUVE-FAVES-01_720x.jpg', TRUE, '2026-03-16 15:00:00'),
  (122, 18, 'Violet Faves Holiday Set', 'A gift-ready set of lip favorites.', 62.00, 15, 'RB-LIP-004', 'lip/ECOMM-HOL26-VIOLET-FAVES-01_720x (1).jpg', TRUE, '2026-03-19 09:00:00'),
  (123, 16, 'Kind Words Matte Lip Liner', 'Comfortable matte color with lasting wear.', 28.00, 8, 'RB-LIP-005', 'lip/ECOMM-KW-MATTE-LIP-LINER-SWEET_720x.jpg', TRUE, '2026-03-22 10:00:00'),
  (124, 17, 'Soft Pinch Tinted Lip Oil Stick', 'Nourishing, tinted care for soft, glossy lips.', 20.00, 12, 'RB-LIP-006', 'lip/ECOMM-SP-LIP-OIL-STICK-CAP-OFF-WISH_720x (1).jpg', TRUE, '2026-03-25 11:00:00'),
  (125, 16, 'Kind Words Matte Lipstick', 'Comfortable matte color with lasting wear.', 65.00, 50, 'RB-LIP-007', 'lip/kind-words-matte-lipstick-talented_720x.jpg', TRUE, '2026-03-28 12:00:00'),
  (126, 17, 'Soft Pinch Tinted Lip Oil', 'Nourishing, tinted care for soft, glossy lips.', 85.00, 12, 'RB-LIP-008', 'lip/soft-pinch-tinted-lip-oil-hope-1440x1952_720x.jpg', TRUE, '2026-03-31 13:00:00'),
  (127, 19, 'Feel Seen Body & Hair Mist', 'Calming body care made to help you find comfort.', 28.00, 25, 'RB-BOD-001', 'body/ECOMM-FEEL-SEEN-BODY-HAIR-MIST-CLOSED_720x.jpg', TRUE, '2026-04-03 14:00:00'),
  (128, 19, 'Feel Seen Body Oil', 'Calming body care made to help you find comfort.', 24.00, 12, 'RB-BOD-002', 'body/ECOMM-FEEL-SEEN-BODY-OIL-CLOSED_720x.jpg', TRUE, '2026-04-06 15:00:00'),
  (129, 20, 'Find Comfort Travel Organizer', 'Keeps your makeup organized at home and on the go.', 30.00, 75, 'RB-BOD-003', 'body/ECOMM-FIND-COMFORT-TRAVEL-ORGANIZER-01_720x.jpg', TRUE, '2026-04-09 09:00:00'),
  (130, 19, 'Find Comfort Aromatherapy Pen', 'Calming body care made to help you find comfort.', 25.00, 20, 'RB-BOD-004', 'body/find-comfort-aromatherapy-pen-closed-1440x1952_720x.jpg', TRUE, '2026-04-12 10:00:00'),
  (131, 19, 'Find Comfort Body & Hair Fragrance Mist', 'Calming body care made to help you find comfort.', 27.00, 30, 'RB-BOD-005', 'body/find-comfort-body-hair-fragrance-mist-closed-1440x1952_720x.jpg', TRUE, '2026-04-15 11:00:00'),
  (132, 19, 'Find Comfort Body Lotion', 'Calming body care made to help you find comfort.', 30.00, 50, 'RB-BOD-006', 'body/find-comfort-body-lotion-closed-1440x1952_720x.jpg', TRUE, '2026-04-18 12:00:00'),
  (133, 19, 'Find Comfort Exfoliating Body Wash', 'Calming body care made to help you find comfort.', 20.00, 20, 'RB-BOD-007', 'body/FIND-COMFORT-EXFOLIATING-BODY-WASH-ECOMM_720x.jpg', TRUE, '2026-04-21 13:00:00'),
  (134, 19, 'Find Comfort Hand Cream', 'Calming body care made to help you find comfort.', 19.00, 75, 'RB-BOD-008', 'body/find-comfort-hand-cream-closed-1440x1952_720x.jpg', TRUE, '2026-04-24 14:00:00'),
  (135, 20, 'Puffy Makeup Bag Mauve', 'Keeps your makeup organized at home and on the go.', 25.00, 15, 'RB-BOD-009', 'body/pdp-puffy-makeup-bag-mauve-front_720x.jpg', TRUE, '2026-04-27 15:00:00'),
  (136, 21, 'Rare Eau de Parfum', 'A warm, soft floral scent made for everyday wear.', 78.00, 30, 'RB-FRG-001', 'fragrance/ECOMM-RARE-EAU-DE-PARFUM-01_720x.jpg', TRUE, '2026-04-30 09:00:00'),
  (137, 23, 'Rare Beginnings Mini Eau de Parfum Set', 'A gift-ready collection of fragrance favorites.', 108.00, 75, 'RB-FRG-002', 'fragrance/ECOMM-RARE-BEGINNINGS-MINI-EDP-SET-BOX-PRODUCT_720x.jpg', TRUE, '2026-05-03 10:00:00'),
  (138, 21, 'Rare Beginnings Eau de Parfum 50 mL', 'A warm, soft floral scent made for everyday wear.', 78.00, 20, 'RB-FRG-003', 'fragrance/ECOMM-RARE-BEGINNINGS-EDP-50ML-V1_720x.jpg', TRUE, '2026-05-06 11:00:00'),
  (139, 21, 'Rare Beginnings Eau de Parfum 10 mL', 'A warm, soft floral scent made for everyday wear.', 30.00, 15, 'RB-FRG-004', 'fragrance/ECOMM-RARE-BEGINNINGS-EDP-10ML_720x.jpg', TRUE, '2026-05-09 12:00:00'),
  (140, 23, 'Fragrance Faves Holiday Set', 'A gift-ready collection of fragrance favorites.', 108.00, 25, 'RB-FRG-005', 'fragrance/ECOMM-HOL26-FRAGRANCE-FAVES-01_720x (1).jpg', TRUE, '2026-05-12 13:00:00'),
  (141, 22, 'Fragrance Layering Balm Sweet', 'Solid fragrance balm to layer with your favorite scent.', 20.00, 40, 'RB-FRG-006', 'fragrance/ECOMM-FRAGRANCE-LAYERING-BALM-SWEET_720x.jpg', TRUE, '2026-05-15 14:00:00'),
  (142, 22, 'Fragrance Layering Balm Fruity', 'Solid fragrance balm to layer with your favorite scent.', 20.00, 0, 'RB-FRG-007', 'fragrance/ECOMM-FRAGRANCE-LAYERING-BALM-FRUITY_720x.jpg', TRUE, '2026-05-18 15:00:00'),
  (143, 24, 'Soft Pinch Blush Brush', 'Soft, dense bristles for flawless application.', 28.00, 75, 'RB-TOL-001', 'tool/Blush-Brush-Side-SKU_720x.jpg', TRUE, '2026-05-21 09:00:00'),
  (144, 24, 'Liquid Touch Concealer Brush', 'Soft, dense bristles for flawless application.', 24.00, 15, 'RB-TOL-002', 'tool/CONCEALER-BRUSH-SKU-1_ed7341ff-1a87-45fc-b6e2-1e2ffb08a96f_720x.jpg', TRUE, '2026-05-24 10:00:00'),
  (145, 24, 'Warm Wishes Bronzer Brush', 'Soft, dense bristles for flawless application.', 30.00, 12, 'RB-TOL-003', 'tool/ECOMM-BRONZER-BRUSH-01_720x.jpg', TRUE, '2026-05-27 11:00:00'),
  (146, 26, 'Dry Brush Cleaner Merlot', 'Cleans brushes between uses with no water needed.', 25.00, 25, 'RB-TOL-004', 'tool/ECOMM-DRY-BRUSH-CLEANER-MERLOT-OPEN_720x.jpg', TRUE, '2026-05-30 12:00:00'),
  (147, 25, 'Silicone Sponge Case', 'For seamless blending and soft-focus finish.', 27.00, 60, 'RB-TOL-005', 'tool/ECOMM-SILICONE-SPONGE-CASE-01_720x.jpg', TRUE, '2026-06-02 13:00:00'),
  (148, 25, 'Liquid Touch Blending Sponge', 'For seamless blending and soft-focus finish.', 30.00, 75, 'RB-TOL-006', 'tool/ECOMM-SOFT-TOUCH-BLENDING-SPONGE_720x.jpg', TRUE, '2026-06-05 14:00:00'),
  (149, 25, 'Soft Touch Powder Puff', 'For seamless blending and soft-focus finish.', 20.00, 50, 'RB-TOL-007', 'tool/ECOMM-SOFT-TOUCH-POWDER-PUFF-SINGLE_720x.jpg', TRUE, '2026-06-08 15:00:00'),
  (150, 24, 'Liquid Touch Foundation Brush', 'Soft, dense bristles for flawless application.', 19.00, 40, 'RB-TOL-008', 'tool/FOUNDATION-BRUSH-SKU-1_b4e67510-3fda-4ca6-a72a-e7b955d788a8_720x.jpg', TRUE, '2026-06-11 09:00:00'),
  (151, 24, 'Positive Light Precision Brush', 'Soft, dense bristles for flawless application.', 25.00, 60, 'RB-TOL-009', 'tool/positive-light-precision-brush-1440x1952_720x.jpg', TRUE, '2026-06-14 10:00:00'),
  (152, 27, 'Tinted Clutch', 'Online-only Rare Beauty accessory.', 28.00, 3, 'RB-ONL-001', 'online-product/tinted-clutch-1440x1952_720x.jpg', TRUE, '2026-06-17 11:00:00'),
  (153, 27, 'Puffy Tote Traveler Bag Black', 'Online-only Rare Beauty accessory.', 30.00, 40, 'RB-ONL-002', 'online-product/ECOMM-PUFFY-TOTE-TRAVELER-BAG-BLACK_720x.jpg', TRUE, '2026-06-20 12:00:00'),
  (154, 27, 'Puffy Carryall Tote Dusty Rose', 'Online-only Rare Beauty accessory.', 25.00, 30, 'RB-ONL-003', 'online-product/ECOMM-PUFFY-CARRYALL-TOTE-DUSTY-ROSE-01_720x.jpg', TRUE, '2026-06-23 13:00:00'),
  (155, 27, 'Puffy Belt Bag', 'Online-only Rare Beauty accessory.', 27.00, 0, 'RB-ONL-004', 'online-product/ECOMM-PUFFY-BELT-BAG-FRONT_720x.jpg', TRUE, '2026-06-26 14:00:00'),
  (156, 27, 'Hair Claw Clip', 'Online-only Rare Beauty accessory.', 30.00, 0, 'RB-ONL-005', 'online-product/ECOMM-HAIR-CLAW-CLIP-01_720x.jpg', TRUE, '2026-06-29 15:00:00'),
  (157, 28, 'Find Comfort 3-Wick Candle', 'Online-only home item to set a calm mood.', 20.00, 25, 'RB-ONL-006', 'online-product/ECOMM-FC-CANDLE-AWAKEN-CONFIDENCE-3WICK-01_720x.jpg', TRUE, '2026-07-02 09:00:00'),
  (158, 27, 'Bahay Kubo Gift Box', 'Online-only Rare Beauty accessory.', 25.00, 15, 'RB-ONL-007', 'online-product/ECOMM-BAHAY-KUBO-PRODUCT_720x.jpg', TRUE, '2026-07-05 10:00:00'),
  (159, 12, 'Soft Pinch Lip & Cheek Edit', 'A curated set of our bestselling face favorites.', 78.00, 30, 'RB-FAC-010', 'img/ECOMM-ELLA-BRIGHTS-SOFT-PINCH-EDIT_540x.jpg', TRUE, '2026-07-08 11:00:00'),
  (160, 10, 'Warm Wishes Effortless Bronzer Stick', 'Buildable warmth that melts into skin for a sun-kissed look.', 78.00, 75, 'RB-FAC-011', 'img/Bronzer-Stick-Power-Boost-SKU_540x.jpg', TRUE, '2026-07-11 12:00:00'),
  (161, 12, 'Soft Pinch Must-Haves Set', 'A curated set of our bestselling face favorites.', 25.00, 60, 'RB-FAC-012', 'img/ECOMM-HOL25-SOFT-PINCH-CHEEK-LIP-TRIO-BOX-PRODUCT_540x.jpg', TRUE, '2026-07-14 13:00:00'),
  (162, 23, 'Rare Eau de Parfum Fragrance Gift Set', 'A gift-ready collection of fragrance favorites.', 58.00, 40, 'RB-FRG-008', 'img/ECOMM-MOTHERS-DAY-EDP-SET-BOX-PRODUCT_540x.jpg', TRUE, '2026-07-17 14:00:00');

-- users: every sample password is  password123  (stored only as a bcrypt hash)
INSERT INTO users (user_id, full_name, email, password_hash, phone, role, created_at) VALUES
  (1, 'Admin Rare Beauty', 'admin@rarebeauty.pk', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0300-1112233', 'admin', '2026-01-01 09:00:00'),
  (2, 'Ayesha Malik', 'ayesha.malik@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0321-4567890', 'customer', '2026-01-03 14:20:00'),
  (3, 'Hira Ahmed', 'hira.ahmed@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0333-2223344', 'customer', '2026-01-04 11:05:00'),
  (4, 'Fatima Noor', 'fatima.noor@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0345-9988776', 'customer', '2026-01-05 16:45:00'),
  (5, 'Ali Khan', 'ali@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0311-1234567', 'customer', '2026-01-05 10:00:00'),
  (6, 'Sana Tariq', 'sana.tariq@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0301-5566778', 'customer', '2026-02-10 12:30:00'),
  (7, 'Zainab Raza', 'zainab.raza@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0322-6677889', 'customer', '2026-03-02 09:15:00'),
  (8, 'Usman Sheikh', 'usman.sheikh@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0300-7788990', 'customer', '2026-04-18 18:40:00'),
  (9, 'Maryam Iqbal', 'maryam.iqbal@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0315-3344556', 'customer', '2026-06-21 20:10:00'),
  (10, 'Bilal Hussain', 'bilal.hussain@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0334-1122334', 'customer', '2026-09-07 13:00:00'),
  (11, 'Nimra Shah', 'nimra.shah@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0302-4455667', 'customer', '2026-11-30 22:05:00'),
  (12, 'Hamza Butt', 'hamza.butt@example.com', '$2y$10$3zLa2yDVOozX1jbgVubaguT9Fqje0wJju9OblrrsSBXd/nnm6FeA6', '0346-8899001', 'customer', '2026-12-03 15:35:00');

INSERT INTO addresses (address_id, user_id, street, city, state, postal_code, country, is_default) VALUES
  (1, 2, 'House 45, Street 7, DHA Phase 5', 'Lahore', 'Punjab', '54000', 'Pakistan', TRUE),
  (2, 3, 'Flat 12, Block B, Gulshan-e-Iqbal', 'Karachi', 'Sindh', '75300', 'Pakistan', TRUE),
  (3, 4, 'House 9, Street 22, F-10/2', 'Islamabad', 'Islamabad Capital Territory', '44000', 'Pakistan', TRUE),
  (4, 5, 'House 12, Street 5, Model Town', 'Lahore', 'Punjab', '54000', 'Pakistan', TRUE),
  (5, 5, 'Office 3, Mall Road', 'Lahore', 'Punjab', '54000', 'Pakistan', FALSE),
  (6, 6, 'House 78, Satellite Town', 'Rawalpindi', 'Punjab', '46300', 'Pakistan', TRUE),
  (7, 7, 'House 21, Hayatabad Phase 3', 'Peshawar', 'Khyber Pakhtunkhwa', '25100', 'Pakistan', TRUE),
  (8, 8, 'House 4, Civil Lines', 'Faisalabad', 'Punjab', '38000', 'Pakistan', TRUE),
  (9, 9, 'House 33, Farid Town', 'Sahiwal', 'Punjab', '57000', 'Pakistan', TRUE),
  (10, 10, 'House 17, Cantt', 'Multan', 'Punjab', '60000', 'Pakistan', TRUE);

INSERT INTO cart (cart_id, user_id, created_at, updated_at) VALUES
  (1, 5, '2026-11-19 10:00:00', '2026-11-19 10:30:00'),
  (2, 6, '2026-12-01 18:00:00', '2026-12-01 18:12:00'),
  (3, 9, '2026-12-04 21:15:00', '2026-12-04 21:40:00'),
  (4, 10, '2026-12-06 08:30:00', '2026-12-06 08:30:00');

INSERT INTO cart_items (cart_item_id, cart_id, product_id, quantity, added_at) VALUES
  (1, 1, 104, 2, '2026-11-19 10:05:00'),
  (2, 1, 136, 1, '2026-11-19 10:15:00'),
  (3, 2, 125, 1, '2026-12-01 18:05:00'),
  (4, 3, 132, 1, '2026-12-04 21:20:00'),
  (5, 3, 141, 1, '2026-12-04 21:30:00'),
  (6, 3, 152, 1, '2026-12-04 21:40:00');

INSERT INTO reviews (review_id, product_id, user_id, rating, comment, created_at) VALUES
  (1, 104, 5, 5, 'One dot is enough. Lasts all day.', '2026-11-25 14:00:00'),
  (2, 104, 2, 5, 'My everyday blush, the color is so natural.', '2026-10-20 09:30:00'),
  (3, 104, 3, 4, 'Beautiful shade but a little goes a long way.', '2026-08-11 18:10:00'),
  (4, 101, 2, 4, 'Shade match was perfect, wears well in heat.', '2026-09-12 12:00:00'),
  (5, 136, 3, 5, 'Soft and warm, I get compliments every time.', '2026-09-25 20:45:00'),
  (6, 125, 4, 4, 'Comfortable for a matte lipstick.', '2026-10-08 16:20:00'),
  (7, 123, 4, 5, 'Creamy and stays in place.', '2026-10-08 16:25:00'),
  (8, 107, 2, 5, 'Gorgeous glow without glitter.', '2026-10-20 09:40:00'),
  (9, 160, 6, 4, 'Easy to blend with fingers.', '2026-11-02 11:15:00'),
  (10, 113, 7, 5, 'Holds my brows all day without feeling stiff.', '2026-11-12 13:30:00'),
  (11, 117, 7, 3, 'Good volume but takes time to dry.', '2026-11-12 13:35:00'),
  (12, 148, 2, 4, 'Soft and does not soak up too much product.', '2026-09-14 10:00:00'),
  (13, 143, 5, 5, 'Perfect for liquid blush.', '2026-11-26 10:10:00'),
  (14, 105, 9, 5, 'Smooth powder, very pigmented.', '2026-12-01 19:00:00'),
  (15, 155, 8, 2, 'Smaller than I expected.', '2026-11-29 09:00:00');

INSERT INTO orders (order_id, user_id, address_id, order_date, status, total_amount, updated_at) VALUES
  (1001, 5, 4, '2026-11-19 11:00:00', 'shipped', 78.00, '2026-11-20 13:00:00'),
  (1002, 2, 1, '2026-09-02 15:20:00', 'delivered', 68.00, '2026-09-06 17:20:00'),
  (1003, 3, 2, '2026-09-15 10:45:00', 'delivered', 78.00, '2026-09-19 12:45:00'),
  (1004, 4, 3, '2026-10-01 19:30:00', 'delivered', 93.00, '2026-10-05 21:30:00'),
  (1005, 2, 1, '2026-10-12 13:10:00', 'delivered', 45.00, '2026-10-16 15:10:00'),
  (1006, 6, 6, '2026-10-25 21:05:00', 'delivered', 78.00, '2026-10-29 23:05:00'),
  (1007, 7, 7, '2026-11-03 17:40:00', 'shipped', 69.00, '2026-11-04 19:40:00'),
  (1008, 9, 9, '2026-11-10 12:00:00', 'processing', 105.00, '2026-11-11 14:00:00'),
  (1009, 3, 2, '2026-11-22 09:30:00', 'processing', 68.00, '2026-11-23 11:30:00'),
  (1010, 8, 8, '2026-11-28 16:15:00', 'cancelled', 27.00, '2026-11-29 18:15:00'),
  (1011, 10, 10, '2026-12-02 20:50:00', 'pending', 43.00, '2026-12-02 22:50:00'),
  (1012, 4, 3, '2026-12-05 11:25:00', 'pending', 85.00, '2026-12-05 13:25:00');

INSERT INTO order_items (order_item_id, order_id, product_id, quantity, unit_price) VALUES
  (1, 1001, 104, 2, 25.00),
  (2, 1001, 143, 1, 28.00),
  (3, 1002, 101, 1, 38.00),
  (4, 1002, 148, 1, 30.00),
  (5, 1003, 136, 1, 78.00),
  (6, 1004, 125, 1, 65.00),
  (7, 1004, 123, 1, 28.00),
  (8, 1005, 104, 1, 25.00),
  (9, 1005, 107, 1, 20.00),
  (10, 1006, 160, 1, 78.00),
  (11, 1007, 113, 2, 25.00),
  (12, 1007, 117, 1, 19.00),
  (13, 1008, 108, 1, 65.00),
  (14, 1008, 124, 2, 20.00),
  (15, 1009, 132, 1, 30.00),
  (16, 1009, 134, 2, 19.00),
  (17, 1010, 155, 1, 27.00),
  (18, 1011, 105, 1, 27.00),
  (19, 1011, 102, 1, 16.00),
  (20, 1012, 109, 1, 85.00);

INSERT INTO payments (payment_id, order_id, amount, method, status, transaction_id, paid_at) VALUES
  (1, 1001, 78.00, 'card', 'paid', 'TXN-778100', '2026-11-19 11:05:00'),
  (2, 1002, 68.00, 'cod', 'paid', 'TXN-778137', '2026-09-06 15:20:00'),
  (3, 1003, 78.00, 'card', 'paid', 'TXN-778174', '2026-09-15 10:50:00'),
  (4, 1004, 93.00, 'easypaisa', 'paid', 'TXN-778211', '2026-10-01 19:35:00'),
  (5, 1005, 45.00, 'card', 'paid', 'TXN-778248', '2026-10-12 13:15:00'),
  (6, 1006, 78.00, 'jazzcash', 'paid', 'TXN-778285', '2026-10-25 21:10:00'),
  (7, 1007, 69.00, 'cod', 'pending', NULL, NULL),
  (8, 1008, 105.00, 'card', 'paid', 'TXN-778359', '2026-11-10 12:05:00'),
  (9, 1009, 68.00, 'easypaisa', 'paid', 'TXN-778396', '2026-11-22 09:35:00'),
  (10, 1010, 27.00, 'card', 'refunded', 'TXN-778433', '2026-11-28 16:20:00'),
  (11, 1011, 43.00, 'cod', 'pending', NULL, NULL),
  (12, 1012, 85.00, 'card', 'paid', 'TXN-778507', '2026-12-05 11:30:00');

INSERT INTO shipments (shipment_id, order_id, courier, tracking_number, status, shipped_at, delivered_at) VALUES
  (1, 1001, 'TCS', 'TCS-88451', 'in_transit', '2026-11-20 11:00:00', NULL),
  (2, 1002, 'Leopards', 'LEO-88564', 'delivered', '2026-09-03 15:20:00', '2026-09-06 15:20:00'),
  (3, 1003, 'M&P', 'MNP-88677', 'delivered', '2026-09-16 10:45:00', '2026-09-19 10:45:00'),
  (4, 1004, 'TCS', 'TCS-88790', 'delivered', '2026-10-02 19:30:00', '2026-10-05 19:30:00'),
  (5, 1005, 'PostEx', 'PEX-88903', 'delivered', '2026-10-13 13:10:00', '2026-10-16 13:10:00'),
  (6, 1006, 'TCS', 'TCS-89016', 'delivered', '2026-10-26 21:05:00', '2026-10-29 21:05:00'),
  (7, 1007, 'Leopards', 'LEO-89129', 'in_transit', '2026-11-04 17:40:00', NULL),
  (8, 1008, 'M&P', 'MNP-89242', 'pending', NULL, NULL),
  (9, 1009, 'TCS', 'TCS-89355', 'pending', NULL, NULL);

-- quick check: number of rows in every table
SELECT 'categories' AS table_name, COUNT(*) AS total_rows FROM categories
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'users', COUNT(*) FROM users
UNION ALL SELECT 'addresses', COUNT(*) FROM addresses
UNION ALL SELECT 'cart', COUNT(*) FROM cart
UNION ALL SELECT 'cart_items', COUNT(*) FROM cart_items
UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'shipments', COUNT(*) FROM shipments;
