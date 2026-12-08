<?php
/* Shopping bag (cart + cart_items tables)
   GET  api/cart.php                      -> items in the signed-in user's cart
   POST api/cart.php?action=add           {product_id, quantity}
   POST api/cart.php?action=update        {cart_item_id, quantity}   (0 removes)
   POST api/cart.php?action=remove        {cart_item_id}
   POST api/cart.php?action=merge         {items: [{product_id, quantity}]}  (guest bag after sign in) */
require __DIR__ . '/config.php';

$userId = require_login();
$action = $_GET['action'] ?? 'list';

/* the user's cart_id; creates the cart the first time (one cart per user) */
function cart_id(int $userId, bool $create = true): ?int
{
    $st = db()->prepare('SELECT cart_id FROM cart WHERE user_id = ?');
    $st->execute([$userId]);
    $id = $st->fetchColumn();
    if ($id) return (int) $id;
    if (!$create) return null;
    db()->prepare('INSERT INTO cart (user_id, created_at, updated_at) VALUES (?, ?, ?)')
        ->execute([$userId, now(), now()]);
    return (int) db()->lastInsertId();
}

function cart_items(int $userId): array
{
    $st = db()->prepare(
        'SELECT ci.cart_item_id, ci.quantity, p.product_id, p.name, p.price, p.image_url, p.stock_quantity
         FROM cart c
         JOIN cart_items ci ON ci.cart_id = c.cart_id
         JOIN products p    ON p.product_id = ci.product_id
         WHERE c.user_id = ?
         ORDER BY ci.added_at, ci.cart_item_id'
    );
    $st->execute([$userId]);
    $rows = $st->fetchAll();
    foreach ($rows as &$r) {
        foreach (['cart_item_id', 'quantity', 'product_id', 'stock_quantity'] as $k) $r[$k] = (int) $r[$k];
        $r['price'] = (float) $r['price'];
    }
    return $rows;
}

function add_product(int $cartId, int $productId, int $qty): void
{
    $st = db()->prepare('SELECT stock_quantity, is_active, name FROM products WHERE product_id = ?');
    $st->execute([$productId]);
    $p = $st->fetch();
    if (!$p || !$p['is_active']) respond(['ok' => false, 'error' => 'This product is not available.'], 404);
    $stock = (int) $p['stock_quantity'];
    if ($stock < 1) respond(['ok' => false, 'error' => $p['name'] . ' is sold out.'], 409);

    $st = db()->prepare('SELECT cart_item_id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?');
    $st->execute([$cartId, $productId]);
    $item = $st->fetch();
    if ($item) {
        $newQty = min($stock, (int) $item['quantity'] + $qty);
        db()->prepare('UPDATE cart_items SET quantity = ? WHERE cart_item_id = ?')
            ->execute([$newQty, $item['cart_item_id']]);
    } else {
        db()->prepare('INSERT INTO cart_items (cart_id, product_id, quantity, added_at) VALUES (?, ?, ?, ?)')
            ->execute([$cartId, $productId, min($stock, $qty), now()]);
    }
}

function touch_cart(int $cartId): void
{
    db()->prepare('UPDATE cart SET updated_at = ? WHERE cart_id = ?')->execute([now(), $cartId]);
}

/* the item must belong to this user's cart */
function own_item(int $userId, int $itemId): array
{
    $st = db()->prepare(
        'SELECT ci.cart_item_id, ci.cart_id, p.stock_quantity
         FROM cart_items ci
         JOIN cart c     ON c.cart_id = ci.cart_id
         JOIN products p ON p.product_id = ci.product_id
         WHERE ci.cart_item_id = ? AND c.user_id = ?'
    );
    $st->execute([$itemId, $userId]);
    $row = $st->fetch();
    if (!$row) respond(['ok' => false, 'error' => 'Item not found in your bag.'], 404);
    return $row;
}

if ($action === 'list') {
    respond(['ok' => true, 'items' => cart_items($userId)]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['ok' => false, 'error' => 'Use POST.'], 405);
}
$in = body();

if ($action === 'add') {
    $cartId = cart_id($userId);
    add_product($cartId, (int) ($in['product_id'] ?? 0), max(1, (int) ($in['quantity'] ?? 1)));
    touch_cart($cartId);
    respond(['ok' => true, 'items' => cart_items($userId)]);
}

if ($action === 'merge') {
    $cartId = cart_id($userId);
    foreach (($in['items'] ?? []) as $it) {
        $pid = (int) ($it['product_id'] ?? 0);
        if ($pid > 0) {
            $st = db()->prepare('SELECT stock_quantity FROM products WHERE product_id = ? AND is_active = TRUE');
            $st->execute([$pid]);
            if ((int) $st->fetchColumn() > 0) add_product($cartId, $pid, max(1, (int) ($it['quantity'] ?? 1)));
        }
    }
    touch_cart($cartId);
    respond(['ok' => true, 'items' => cart_items($userId)]);
}

if ($action === 'update' || $action === 'remove') {
    $item = own_item($userId, (int) ($in['cart_item_id'] ?? 0));
    $qty = $action === 'remove' ? 0 : (int) ($in['quantity'] ?? 0);
    if ($qty <= 0) {
        db()->prepare('DELETE FROM cart_items WHERE cart_item_id = ?')->execute([$item['cart_item_id']]);
    } else {
        db()->prepare('UPDATE cart_items SET quantity = ? WHERE cart_item_id = ?')
            ->execute([min($qty, (int) $item['stock_quantity']), $item['cart_item_id']]);
    }
    touch_cart((int) $item['cart_id']);
    respond(['ok' => true, 'items' => cart_items($userId)]);
}

respond(['ok' => false, 'error' => 'Unknown action.'], 400);
