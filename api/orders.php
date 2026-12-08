<?php
/* GET api/orders.php                  -> the signed-in user's orders with payment and shipment status
   GET api/orders.php?action=addresses -> the user's saved addresses (default first) */
require __DIR__ . '/config.php';

$userId = require_login();
$action = $_GET['action'] ?? 'orders';

if ($action === 'addresses') {
    $st = db()->prepare(
        'SELECT address_id, street, city, state, postal_code, country, is_default
         FROM addresses WHERE user_id = ?
         ORDER BY is_default DESC, address_id DESC'
    );
    $st->execute([$userId]);
    respond(['ok' => true, 'addresses' => $st->fetchAll()]);
}

$st = db()->prepare(
    'SELECT o.order_id, o.order_date, o.status, o.total_amount,
            pay.method, pay.status AS payment_status,
            s.courier, s.tracking_number, s.status AS shipment_status,
            (SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.order_id) AS items
     FROM orders o
     LEFT JOIN payments pay ON pay.order_id = o.order_id
     LEFT JOIN shipments s  ON s.order_id = o.order_id
     WHERE o.user_id = ?
     ORDER BY o.order_date DESC, o.order_id DESC'
);
$st->execute([$userId]);
$rows = $st->fetchAll();
foreach ($rows as &$r) {
    $r['order_id'] = (int) $r['order_id'];
    $r['total_amount'] = (float) $r['total_amount'];
    $r['items'] = (int) $r['items'];
}
respond(['ok' => true, 'orders' => $rows]);
