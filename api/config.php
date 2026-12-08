<?php
/* =====================================================================
   Rare Beauty Store - database connection
   XAMPP default: user "root" with no password.
   Change these 4 lines if your MySQL settings are different.
   ===================================================================== */
const DB_HOST = 'localhost';
const DB_NAME = 'rare_beauty_db';
const DB_USER = 'root';
const DB_PASS = '';

session_start();
header('Content-Type: application/json; charset=utf-8');

function respond(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data);
    exit;
}

set_exception_handler(function (Throwable $e) {
    respond(['ok' => false, 'error' => 'Server error: ' . $e->getMessage()], 500);
});

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $dsn = getenv('RB_TEST_DSN') ?: 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        if (strpos($dsn, 'sqlite') === 0) $pdo->exec('PRAGMA foreign_keys = ON');
    } catch (PDOException $e) {
        respond(['ok' => false, 'error' => 'Database connection failed. Start MySQL in XAMPP and run rare_beauty_db.sql.'], 500);
    }
    return $pdo;
}

/* JSON body of a POST request */
function body(): array
{
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : $_POST;
}

function now(): string
{
    return date('Y-m-d H:i:s');
}

function current_user(): ?array
{
    if (empty($_SESSION['user_id'])) return null;
    $st = db()->prepare('SELECT user_id, full_name, email, phone, role FROM users WHERE user_id = ?');
    $st->execute([$_SESSION['user_id']]);
    return $st->fetch() ?: null;
}

function require_login(): int
{
    if (empty($_SESSION['user_id'])) {
        respond(['ok' => false, 'error' => 'Please sign in first.', 'login' => true], 401);
    }
    return (int) $_SESSION['user_id'];
}

/* Same rule as script.js: turns an image path into a short key to find the product */
function image_key(?string $path): string
{
    $b = basename(str_replace('\\', '/', (string) $path));
    $b = preg_replace('/\.[a-z0-9]+$/i', '', $b);
    $b = preg_replace('/\s*\(\d+\)\s*/', '', $b);
    $b = preg_replace('/_\d+x$/i', '', $b);
    return strtoupper($b);
}
