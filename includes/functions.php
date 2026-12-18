<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

function start_secure_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int) $_SERVER['SERVER_PORT'] === 443);

    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'domain'   => '',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.use_strict_mode', '1');
    session_start();
}

function csrf_token(): string
{
    start_secure_session();
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf_token(?string $token): bool
{
    start_secure_session();
    if (empty($_SESSION['csrf_token']) || empty($token)) {
        return false;
    }
    return hash_equals($_SESSION['csrf_token'], $token);
}

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function json_response(array $payload, int $statusCode = 200): never
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function get_client_ip(): string
{
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
}

function normalize_bd_phone(string $phone): string
{
    $digits = preg_replace('/\D+/', '', $phone) ?? '';
    if (strlen($digits) === 13 && str_starts_with($digits, '880')) {
        $digits = substr($digits, 2);
    }
    return $digits;
}

function is_valid_bd_phone(string $phone): bool
{
    return (bool) preg_match('/^01[3-9]\d{8}$/', $phone);
}

function to_bn_digits(string|int $input): string
{
    return strtr((string) $input, [
        '0' => '০', '1' => '১', '2' => '২', '3' => '৩', '4' => '৪',
        '5' => '৫', '6' => '৬', '7' => '৭', '8' => '৮', '9' => '৯',
    ]);
}

function get_bn_batch_label(int $n): string
{
    $bn = to_bn_digits($n);
    if ($n === 1) return $bn . 'ম ব্যাচ';
    if ($n === 2 || $n === 3) return $bn . 'য় ব্যাচ';
    if ($n === 4) return $bn . 'র্থ ব্যাচ';
    if ($n === 5 || ($n >= 7 && $n <= 10)) return $bn . 'ম ব্যাচ';
    if ($n === 6) return $bn . 'ষ্ঠ ব্যাচ';
    return $bn . 'তম ব্যাচ';
}

/**
 * Authoritative Asia/Dhaka server time & registration auto-close status.
 */
function get_event_timing(): array
{
    $tz = new DateTimeZone(EVENT_TIMEZONE);
    $now = new DateTimeImmutable('now', $tz);
    $deadline = new DateTimeImmutable(REG_DEADLINE_STR, $tz);
    $eventDate = new DateTimeImmutable(EVENT_DATE_STR, $tz);

    $isOpen = $now <= $deadline;

    return [
        'is_open'            => $isOpen,
        'timezone'           => EVENT_TIMEZONE,
        'server_time_dhaka'  => $now->format('Y-m-d H:i:s'),
        'server_now_ms'      => $now->getTimestamp() * 1000,
        'deadline_ms'        => $deadline->getTimestamp() * 1000,
        'event_ms'           => $eventDate->getTimestamp() * 1000,
        'deadline_str'       => REG_DEADLINE_STR,
        'deadline_bn'        => REG_DEADLINE_BN,
        'event_date_bn'      => EVENT_DATE_BN,
    ];
}

function is_registration_open(): bool
{
    return get_event_timing()['is_open'];
}

function calculate_server_fees(string $category, bool $hasSpouse, int $childrenCount): array
{
    if (!isset(FEE_CONFIG[$category])) {
        $category = 'alumni';
    }
    $childrenCount = max(0, min((int) FEE_CONFIG['max_children'], $childrenCount));
    $baseFee = (int) FEE_CONFIG[$category]['amount'];
    $spouseFee = $hasSpouse ? (int) FEE_CONFIG['spouse_fee'] : 0;
    $childrenFee = $childrenCount * (int) FEE_CONFIG['child_fee'];
    $total = $baseFee + $spouseFee + $childrenFee;

    return [
        'category'       => $category,
        'category_label' => (string) FEE_CONFIG[$category]['label_bn'],
        'base_fee'       => $baseFee,
        'spouse_fee'     => $spouseFee,
        'children_fee'   => $childrenFee,
        'children_count' => $childrenCount,
        'total_amount'   => $total,
    ];
}

/**
 * Secure file upload validator & mover.
 * Returns relative path like 'uploads/receipts/rcpt_xxxx.jpg'
 */
function handle_secure_upload(
    array $file,
    string $subDir,
    string $prefix,
    array $allowedMimeToExt,
    int $maxBytes = MAX_UPLOAD_BYTES
): string {
    if (!isset($file['error']) || $file['error'] !== UPLOAD_ERR_OK) {
        throw new RuntimeException('ফাইল আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
    }
    if (($file['size'] ?? 0) <= 0 || $file['size'] > $maxBytes) {
        $mb = round($maxBytes / (1024 * 1024), 1);
        throw new RuntimeException("ফাইলের সাইজ সর্বোচ্চ {$mb} মেগাবাইট হতে পারবে।");
    }

    $tmpPath = (string) $file['tmp_name'];
    if (!is_uploaded_file($tmpPath)) {
        throw new RuntimeException('অবৈধ ফাইল আপলোড।');
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = (string) $finfo->file($tmpPath);

    if (!isset($allowedMimeToExt[$mime])) {
        throw new RuntimeException('এই ফাইল ফরম্যাটটি অনুমোদিত নয় (' . $mime . ')।');
    }

    $ext = $allowedMimeToExt[$mime];
    $safeName = $prefix . '_' . date('Ymd_His') . '_' . bin2hex(random_bytes(6)) . '.' . $ext;

    $rootDir = dirname(__DIR__);
    $targetDir = $rootDir . '/uploads/' . trim($subDir, '/');
    if (!is_dir($targetDir) && !mkdir($targetDir, 0755, true)) {
        throw new RuntimeException('সার্ভারে আপলোড ফোল্ডার তৈরি করা যায়নি।');
    }

    $destPath = $targetDir . '/' . $safeName;
    if (!move_uploaded_file($tmpPath, $destPath)) {
        throw new RuntimeException('ফাইল সংরক্ষণ করা যায়নি।');
    }

    return 'uploads/' . trim($subDir, '/') . '/' . $safeName;
}

function generate_unique_reg_id(PDO $pdo): string
{
    for ($i = 0; $i < 12; $i++) {
        $candidate = 'HIS60-2027-' . random_int(10000, 99999);
        $stmt = $pdo->prepare('SELECT 1 FROM registrations WHERE reg_id = ? LIMIT 1');
        $stmt->execute([$candidate]);
        if (!$stmt->fetchColumn()) {
            return $candidate;
        }
    }
    return 'HIS60-' . strtoupper(bin2hex(random_bytes(4)));
}

function get_registration_stats(?PDO $pdo): array
{
    if (!$pdo) {
        return ['total' => 0, 'approved' => 0, 'pending' => 0, 'rejected' => 0, 'verified_amount' => 0];
    }
    try {
        $row = $pdo->query("
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
                COALESCE(SUM(CASE WHEN status = 'approved' THEN total_amount ELSE 0 END), 0) AS verified_amount
            FROM registrations
        ")->fetch();
        return [
            'total'           => (int) ($row['total'] ?? 0),
            'approved'        => (int) ($row['approved'] ?? 0),
            'pending'         => (int) ($row['pending'] ?? 0),
            'rejected'        => (int) ($row['rejected'] ?? 0),
            'verified_amount' => (int) ($row['verified_amount'] ?? 0),
        ];
    } catch (Throwable $e) {
        return ['total' => 0, 'approved' => 0, 'pending' => 0, 'rejected' => 0, 'verified_amount' => 0];
    }
}

// ---------- Admin Authentication Helpers ----------
function is_admin_logged_in(): bool
{
    start_secure_session();
    return !empty($_SESSION['admin_id']) && !empty($_SESSION['admin_logged_in']);
}

function require_admin_auth(): void
{
    if (!is_admin_logged_in()) {
        header('Location: login.php');
        exit;
    }
}

function is_login_rate_limited(PDO $pdo, string $ip): bool
{
    try {
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM login_attempts WHERE ip_address = ? AND attempted_at >= (NOW() - INTERVAL 15 MINUTE)'
        );
        $stmt->execute([$ip]);
        return (int) $stmt->fetchColumn() >= 8;
    } catch (Throwable $e) {
        return false;
    }
}

function log_failed_login(PDO $pdo, string $ip, string $identifier): void
{
    try {
        $stmt = $pdo->prepare('INSERT INTO login_attempts (ip_address, identifier) VALUES (?, ?)');
        $stmt->execute([$ip, substr($identifier, 0, 160)]);
    } catch (Throwable $e) {
        // Ignore if table unavailable
    }
}

function clear_login_attempts(PDO $pdo, string $ip): void
{
    try {
        $stmt = $pdo->prepare('DELETE FROM login_attempts WHERE ip_address = ?');
        $stmt->execute([$ip]);
    } catch (Throwable $e) {
        // Ignore
    }
}

function load_site_content_texts(): array
{
    $jsonPath = dirname(__DIR__) . '/data/site-content.json';
    if (!is_file($jsonPath)) {
        return [];
    }
    $raw = file_get_contents($jsonPath);
    $decoded = json_decode((string) $raw, true);
    return is_array($decoded['texts'] ?? null) ? $decoded['texts'] : [];
}
