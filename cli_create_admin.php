<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Forbidden: CLI execution only.');
}

require_once __DIR__ . '/includes/db.php';

echo "=== CU History 60 — Secure Admin Provisioning (CLI Only) ===\n";
$name  = trim((string) readline("Admin Full Name: "));
$email = trim((string) readline("Admin Email: "));
$phone = trim((string) readline("Admin Phone (01XXXXXXXXX): "));
$pass  = trim((string) readline("Admin Password (min 8 chars): "));

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pass) < 8) {
    fwrite(STDERR, "Error: Invalid input. Password must be at least 8 characters.\n");
    exit(1);
}

$pdo = get_db();
$hash = password_hash($pass, PASSWORD_BCRYPT);

$stmt = $pdo->prepare(
    'INSERT INTO admins (full_name, email, phone, password_hash, role, is_active)
     VALUES (:name, :email, :phone, :hash, "super_admin", 1)
     ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), password_hash = VALUES(password_hash), is_active = 1'
);
$stmt->execute([
    ':name'  => $name,
    ':email' => $email,
    ':phone' => preg_replace('/\D+/', '', $phone),
    ':hash'  => $hash,
]);

echo "Success! Admin account created/updated for {$email} ({$phone}).\n";
