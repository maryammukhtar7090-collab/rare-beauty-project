<?php
/* Place an order from the bag.
   POST api/checkout.php {phone, street, city, state, postal_code, country, method}
   In one transaction it writes:
     addresses (if new) -> orders -> order_items -> payments -> shipments,
   lowers products.stock_quantity and empties cart_items. */
require __DIR__ . '/config.php';

$userId = require_login();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(['ok' => false, 'error' => 'Use POST.'], 405);
$in = body();

$street  = trim($in['street'] ?? '');
$city    = trim($in['city'] ?? '');
$state   = trim($in['state'] ?? '');
$postal  = trim($in['postal_code'] ?? '');
$country = trim($in['country'] ?? '') ?: 'Pakistan';
$phone   = trim($in['phone'] ?? '');
$method  = $in['method'] ?? 'cod';

if ($street === '' || $city === '' || $state === '' || $postal === '') {
    respond(['ok' => false, 'error' => 'Please fill in your full shipping address.'], 422);
}
if (!in_array($method, ['card', 'cod', 'easypaisa', 'jazzcash', 'bank_transfer'], true)) {
    respond(['ok' => false, 'error' => 'Please choose a payment method.'], 422);
}

$pdo = db();
$pdo->beginTransaction();
try {
    /* bag items with current price and stock */
    $st = $pdo->prepare(
        'SELECT ci.cart_id, ci.product_id, ci.quantity, p.name, p.price, p.stock_quantity
         FROM cart c
         JOIN cart_items ci ON ci.cart_id = c.cart_id
         JOIN products p    ON p.product_id = ci.product_id
         WHERE c.user_id = ?'
    );
    $st->execute([$userId]);
    $items = $st->fetchAll();
    if (!$items) {
        $pdo->rollBack();
        respond(['ok' => false, 'error' => 'Your bag is empty.'], 409);
    }
    $total = 0;
    foreach ($items as $it) {
        if ((int) $it['quantity'] > (int) $it['stock_quantity']) {
            $pdo->rollBack();
            respond(['ok' => false, 'error' => 'Only ' . $it['stock_quantity'] . ' left of ' . $it['name'] . '. Please update your bag.'], 409);
        }
        $total += (float) $it['price'] * (int) $it['quantity'];
    }

    /* address: use the same saved address or save a new one */
    $st = $pdo->prepare('SELECT address_id FROM addresses WHERE user_id = ? AND street = ? AND city = ? AND postal_code = ?');
    $st->execute([$userId, $street, $city, $postal]);
    $addressId = $st->fetchColumn();
    if (!$addressId) {
        $st = $pdo->prepare('SELECT COUNT(*) FROM addresses WHERE user_id = ?');
        $st->execute([$userId]);
        $isFirst = (int) $st->fetchColumn() === 0;
        $pdo->prepare(
            'INSERT INTO addresses (user_id, street, city, state, postal_code, country, is_default)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        )->execute([$userId, $street, $city, $state, $postal, $country, $isFirst ? 1 : 0]);
        $addressId = (int) $pdo->lastInsertId();
    }

    if ($phone !== '') {
        $pdo->prepare('UPDATE users SET phone = ? WHERE user_id = ?')->execute([$phone, $userId]);
    }

    /* order */
    $pdo->prepare(
        "INSERT INTO orders (user_id, address_id, order_date, status, total_amount, updated_at)
         VALUES (?, ?, ?, 'pending', ?, ?)"
    )->execute([$userId, $addressId, now(), $total, now()]);
    $orderId = (int) $pdo->lastInsertId();

    /* order items + stock */
    $addItem = $pdo->prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)');
    $lower   = $pdo->prepare('UPDATE products SET stock_quantity = stock_quantity - ? WHERE product_id = ?');
    foreach ($items as $it) {
        $addItem->execute([$orderId, $it['product_id'], $it['quantity'], $it['price']]);
        $lower->execute([$it['quantity'], $it['product_id']]);
    }

    /* payment: no real gateway in this project, so every payment starts as pending */
    $pdo->prepare(
        "INSERT INTO payments (order_id, amount, method, status, transaction_id, paid_at)
         VALUES (?, ?, ?, 'pending', NULL, NULL)"
    )->execute([$orderId, $total, $method]);

    /* shipment is created as pending, the store adds the tracking number when it ships */
    $pdo->prepare(
        "INSERT INTO shipments (order_id, courier, tracking_number, status, shipped_at, delivered_at)
         VALUES (?, 'TCS', NULL, 'pending', NULL, NULL)"
    )->execute([$orderId]);

    /* empty the bag */
    $pdo->prepare('DELETE FROM cart_items WHERE cart_id = ?')->execute([$items[0]['cart_id']]);
    $pdo->prepare('UPDATE cart SET updated_at = ? WHERE cart_id = ?')->execute([now(), $items[0]['cart_id']]);

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    throw $e;
}

respond(['ok' => true, 'order_id' => $orderId, 'total' => round($total, 2), 'method' => $method]);
