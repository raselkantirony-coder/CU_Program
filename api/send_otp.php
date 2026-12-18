<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/functions.php';
require_once dirname(__DIR__) . '/includes/sms.php';

start_secure_session();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['success' => false, 'message' => 'Method Not Allowed'], 405);
}

$timing = get_event_timing();
if (!$timing['is_open']) {
    json_response(['success' => false, 'closed' => true, 'message' => 'Registration Closed — নিবন্ধনের সময় শেষ হয়ে গেছে।'], 403);
}

$csrf = $_POST['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
if (!verify_csrf_token(is_string($csrf) ? $csrf : null)) {
    json_response(['success' => false, 'message' => 'সিকিউরিটি টোকেন অবৈধ। পেজ রিলোড করুন।'], 419);
}

$phone = normalize_bd_phone((string) ($_POST['phone'] ?? ''));
if (!is_valid_bd_phone($phone)) {
    json_response(['success' => false, 'message' => 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নাম্বার দিন (যেমন: 01712345678)।'], 422);
}

try {
    $pdo = get_db();

    // 30-second resend cooldown per phone
    $cool = $pdo->prepare('SELECT created_at FROM otp_verifications WHERE phone = ? AND purpose = "registration" ORDER BY id DESC LIMIT 1');
    $cool->execute([$phone]);
    $last = $cool->fetchColumn();
    if ($last && (time() - strtotime((string) $last)) < 25) {
        $wait = 25 - (time() - strtotime((string) $last));
        json_response(['success' => false, 'message' => "অনুগ্রহ করে {$wait} সেকেন্ড পর আবার OTP পাঠান।"], 429);
    }

    $otp = (string) random_int(100000, 999999);
    $otpHash = password_hash($otp, PASSWORD_BCRYPT);
    $expiresAt = date('Y-m-d H:i:s', time() + (int) SMS_OTP_EXPIRY_SECONDS);

    // Clear old unverified OTPs for this phone
    $pdo->prepare('DELETE FROM otp_verifications WHERE phone = ? AND purpose = "registration" AND is_verified = 0')->execute([$phone]);

    $ins = $pdo->prepare(
        'INSERT INTO otp_verifications (phone, otp_hash, purpose, expires_at) VALUES (?, ?, "registration", ?)'
    );
    $ins->execute([$phone, $otpHash, $expiresAt]);

    $smsText = "CU History 60th Jubilee OTP: {$otp}. মেয়াদ ৩ মিনিট। কোডটি কারো সাথে শেয়ার করবেন না।";
    $smsRes = send_sms_message($pdo, $phone, $smsText, 'otp');

    if (!$smsRes['success']) {
        json_response(['success' => false, 'message' => 'SMS পাঠানো যায়নি: ' . ($smsRes['error'] ?? 'Gateway Error')], 502);
    }

    $resp = [
        'success'   => true,
        'demo_mode' => (bool) SMS_DEMO_MODE,
        'phone'     => $phone,
        'sender_id' => SMS_SENDER_ID,
        'message'   => "আপনার {$phone} নাম্বারে ৬ ডিজিটের SMS OTP পাঠানো হয়েছে।",
    ];
    if (SMS_DEMO_MODE) {
        $resp['demo_otp'] = $otp;
        $resp['demo_sms_text'] = $smsText;
    }

    json_response($resp);
} catch (Throwable $e) {
    json_response(['success' => false, 'message' => 'OTP পাঠানো সম্ভব হয়নি। database.sql ইম্পোর্ট করা আছে কিনা দেখুন।'], 500);
}
