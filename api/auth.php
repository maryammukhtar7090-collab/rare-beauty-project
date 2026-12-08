<?php
/* Accounts (users table)
   GET  api/auth.php?action=me
   POST api/auth.php?action=register  {full_name, email, password, phone}
   POST api/auth.php?action=login     {email, password}
   POST api/auth.php?action=logout */
require __DIR__ . '/config.php';

$action = $_GET['action'] ?? 'me';

if ($action === 'me') {
    respond(['ok' => true, 'user' => current_user()]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['ok' => false, 'error' => 'Use POST.'], 405);
}
$in = body();

if ($action === 'register') {
    $name  = trim($in['full_name'] ?? '');
    $email = strtolower(trim($in['email'] ?? ''));
    $pass  = (string) ($in['password'] ?? '');
    $phone = trim($in['phone'] ?? '');

    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(['ok' => false, 'error' => 'Please enter your name and a valid email.'], 422);
    }
    if (strlen($pass) < 6) {
        respond(['ok' => false, 'error' => 'Password must be at least 6 characters.'], 422);
    }
    $st = db()->prepare('SELECT user_id FROM users WHERE email = ?');
    $st->execute([$email]);
    if ($st->fetch()) {
        respond(['ok' => false, 'error' => 'An account with this email already exists.'], 409);
    }
    $st = db()->prepare(
        "INSERT INTO users (full_name, email, password_hash, phone, role, created_at)
         VALUES (?, ?, ?, ?, 'customer', ?)"
    );
    $st->execute([$name, $email, password_hash($pass, PASSWORD_DEFAULT), $phone ?: null, now()]);
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) db()->lastInsertId();
    respond(['ok' => true, 'user' => current_user()]);
}

if ($action === 'login') {
    $email = strtolower(trim($in['email'] ?? ''));
    $pass  = (string) ($in['password'] ?? '');
    $st = db()->prepare('SELECT user_id, password_hash FROM users WHERE email = ?');
    $st->execute([$email]);
    $row = $st->fetch();
    if (!$row || !password_verify($pass, $row['password_hash'])) {
        respond(['ok' => false, 'error' => 'Wrong email or password.'], 401);
    }
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $row['user_id'];
    respond(['ok' => true, 'user' => current_user()]);
}

if ($action === 'logout') {
    $_SESSION = [];
    session_destroy();
    respond(['ok' => true, 'user' => null]);
}

respond(['ok' => false, 'error' => 'Unknown action.'], 400);
