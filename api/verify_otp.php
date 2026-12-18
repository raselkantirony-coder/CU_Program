<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/functions.php';

start_secure_session();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['success' => false, 'message' => 'Method Not Allowed'], 405);
}

$csrf = $_POST['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
if (!verify_csrf_token(is_string($csrf) ? $csrf : null)) {
    json_response(['success' => false, 'message' => 'সিকিউরিটি টোকেন অবৈধ। পেজ রিলোড করুন।'], 419);
}

$phone = normalize_bd_phone((string) ($_POST['phone'] ?? ''));
$otp   = trim((string) ($_POST['otp'] ?? ''));

if (!is_valid_bd_phone($phone) || !preg_match('/^\d{6}$/', $otp)) {
    json_response(['success' => false, 'message' => 'সঠিক মোবাইল নাম্বার ও ৬ ডিজিটের OTP কোড দিন।'], 422);
}

try {
    $pdo = get_db();
    $stmt = $pdo->prepare('
        SELECT id, otp_hash, attempts, expires_at, is_verified
        FROM otp_verifications
        WHERE phone = ? AND purpose = "registration"
        ORDER BY id DESC LIMIT 1
    ');
    $stmt->execute([$phone]);
    $rec = $stmt->fetch();

    if (!$rec) {
        json_response(['success' => false, 'message' => 'প্রথমে OTP পাঠান বাটনে ক্লিক করুন।'], 404);
    }
    if ((int) $rec['attempts'] >= 5) {
        json_response(['success' => false, 'message' => 'অনেকবার ভুল কোড দেওয়া হয়েছে। নতুন OTP পাঠান।'], 429);
    }
    if (strtotime((string) $rec['expires_at']) < time()) {
        json_response(['success' => false, 'message' => 'OTP কোডের মেয়াদ শেষ হয়ে গেছে। নতুন OTP পাঠান।'], 410);
    }

    if (!password_verify($otp, (string) $rec['otp_hash'])) {
        $pdo->prepare('UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?')->execute([(int) $rec['id']]);
        json_response(['success' => false, 'message' => 'ভুল OTP কোড! সঠিক ৬ ডিজিট কোড দিন।'], 422);
    }

    $verifiedToken = bin2hex(random_bytes(24));
    $pdo->prepare('UPDATE otp_verifications SET is_verified = 1, verified_token = ? WHERE id = ?')
        ->execute([$verifiedToken, (int) $rec['id']]);

    json_response([
        'success'        => true,
        'verified_token' => $verifiedToken,
        'phone'          => $phone,
        'message'        => 'মোবাইল নাম্বার সফলভাবে SMS OTP দ্বারা যাচাই হয়েছে!',
    ]);
} catch (Throwable $e) {
    json_response(['success' => false, 'message' => 'OTP যাচাই করা যায়নি।'], 500);
}
