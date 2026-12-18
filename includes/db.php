<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

/**
 * Returns a shared PDO MySQL connection with Asia/Dhaka session timezone
 * and safely bootstraps the default bcrypt admin ONLY if `admins` is empty.
 */
function get_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        DB_HOST,
        DB_PORT,
        DB_NAME
    );

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    $pdo->exec("SET time_zone = '+06:00'");

    ensure_default_admin($pdo);

    return $pdo;
}

/**
 * Ensures at least one backend-provisioned admin exists when `admins` table is empty.
 * Never exposes public sign-up. Uses native PHP PASSWORD_BCRYPT.
 */
function ensure_default_admin(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    try {
        $count = (int) $pdo->query('SELECT COUNT(*) FROM admins')->fetchColumn();
        if ($count === 0) {
            $stmt = $pdo->prepare(
                'INSERT INTO admins (full_name, email, phone, password_hash, role, is_active)
                 VALUES (:name, :email, :phone, :hash, :role, 1)'
            );
            $stmt->execute([
                ':name'  => DEFAULT_ADMIN_NAME,
                ':email' => DEFAULT_ADMIN_EMAIL,
                ':phone' => DEFAULT_ADMIN_PHONE,
                ':hash'  => password_hash(DEFAULT_ADMIN_PASSWORD, PASSWORD_BCRYPT),
                ':role'  => 'super_admin',
            ]);
        }
    } catch (Throwable $e) {
        // Table may not be imported yet; caller handles gracefully
    }
}
