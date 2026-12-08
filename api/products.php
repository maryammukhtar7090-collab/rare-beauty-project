<?php
/* GET api/products.php  ->  every active product with its category (products JOIN categories) */
require __DIR__ . '/config.php';

$rows = db()->query(
    'SELECT p.product_id, p.name, p.price, p.stock_quantity, p.sku, p.image_url,
            c.name AS category
     FROM products p
     JOIN categories c ON c.category_id = p.category_id
     WHERE p.is_active = TRUE
     ORDER BY p.product_id'
)->fetchAll();

foreach ($rows as &$r) {
    $r['product_id'] = (int) $r['product_id'];
    $r['price'] = (float) $r['price'];
    $r['stock_quantity'] = (int) $r['stock_quantity'];
    $r['key'] = image_key($r['image_url']);
}

respond(['ok' => true, 'products' => $rows]);
