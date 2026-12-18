<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/functions.php';
require_once dirname(__DIR__) . '/includes/sms.php';

start_secure_session();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['success' => false, 'message' => 'Method Not Allowed'], 405);
}

// 1. Authoritative Backend Auto-Close Check (Asia/Dhaka)
$timing = get_event_timing();
if (!$timing['is_open']) {
    json_response([
        'success' => false,
        'closed'  => true,
        'message' => 'Registration Closed — নিবন্ধনের সময়সীমা (' . REG_DEADLINE_BN . ') শেষ হয়ে গেছে।',
    ], 403);
}

// 2. CSRF Verification
$csrf = $_POST['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
if (!verify_csrf_token(is_string($csrf) ? $csrf : null)) {
    json_response(['success' => false, 'message' => 'সিকিউরিটি টোকেন মেয়াদোত্তীর্ণ। পেজটি রিলোড করে আবার চেষ্টা করুন।'], 419);
}

// 3. Collect & Validate Input
$fullNameBn   = trim((string) ($_POST['full_name_bn'] ?? ''));
$fullNameEn   = trim((string) ($_POST['full_name_en'] ?? ''));
$phone        = normalize_bd_phone((string) ($_POST['phone'] ?? ''));
$otpToken     = trim((string) ($_POST['otp_verified_token'] ?? ''));
$email        = trim((string) ($_POST['email'] ?? ''));
$category     = trim((string) ($_POST['category'] ?? 'alumni'));
$batch        = trim((string) ($_POST['batch'] ?? ''));
$hall         = trim((string) ($_POST['hall'] ?? ''));
$bloodGroup   = trim((string) ($_POST['blood_group'] ?? 'O+'));
$tshirtSize   = trim((string) ($_POST['tshirt_size'] ?? 'L'));
$workplace    = trim((string) ($_POST['workplace'] ?? ''));
$occupation   = trim((string) ($_POST['occupation'] ?? ''));
$hasSpouse    = ((string) ($_POST['has_spouse'] ?? '0')) === '1';
$spouseName   = trim((string) ($_POST['spouse_name'] ?? ''));
$childrenCnt  = (int) ($_POST['children_count'] ?? 0);
$childrenRaw  = $_POST['children_names'] ?? [];

$paymentMethod = trim((string) ($_POST['payment_method'] ?? ''));
$senderNumber  = trim((string) ($_POST['sender_number'] ?? ''));
$trxId         = strtoupper(trim((string) ($_POST['trx_id'] ?? '')));

$errors = [];
if ($fullNameBn === '' && $fullNameEn === '') $errors[] = 'আপনার পূর্ণ নাম অবশ্যই লিখতে হবে।';
if ($fullNameBn === '') $fullNameBn = $fullNameEn;
if ($fullNameEn === '') $fullNameEn = $fullNameBn;
if (!is_valid_bd_phone($phone)) $errors[] = 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নাম্বার দিন।';
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'সঠিক ইমেইল ঠিকানা দিন।';
if (!in_array($category, ['alumni', 'student', 'faculty'], true)) $errors[] = 'সঠিক ক্যাটাগরি নির্বাচন করুন।';
if ($batch === '') $errors[] = 'শিক্ষাবর্ষ / ব্যাচ নির্বাচন করুন।';
if ($hall === '') $errors[] = 'আবাসিক হল নির্বাচন করুন।';
if ($workplace === '') $errors[] = 'বর্তমান কর্মস্থল লিখুন।';
if ($hasSpouse && $spouseName === '') $errors[] = 'স্পাউসের পূর্ণ নাম লিখুন।';
if (!in_array($paymentMethod, ['bKash', 'Bank'], true)) $errors[] = 'পেমেন্ট মেথড (bKash অথবা Bank) নির্বাচন করুন।';
if ($senderNumber === '' || strlen($senderNumber) < 5) $errors[] = 'সঠিক Sender Number / অ্যাকাউন্ট নম্বর লিখুন।';
if ($trxId === '' || strlen($trxId) < 4) $errors[] = 'সঠিক TrxID / ব্যাংক রেফারেন্স নম্বর লিখুন।';
if (empty($_FILES['photo']) || ($_FILES['photo']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
    $errors[] = 'পাসপোর্ট ছবি আপলোড করা বাধ্যতামূলক।';
}
if (empty($_FILES['receipt']) || ($_FILES['receipt']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
    $errors[] = 'পেমেন্ট রিসিট / স্ক্রিনশট আপলোড করা বাধ্যতামূলক।';
}

if ($errors) {
    json_response(['success' => false, 'message' => implode(' ', $errors)], 422);
}

$childrenNames = [];
if ($childrenCnt > 0 && is_array($childrenRaw)) {
    foreach (array_slice($childrenRaw, 0, (int) FEE_CONFIG['max_children']) as $cn) {
        $cleanCn = trim((string) $cn);
        if ($cleanCn !== '') $childrenNames[] = $cleanCn;
    }
}

$fees = calculate_server_fees($category, $hasSpouse, $childrenCnt);

try {
    $pdo = get_db();

    // 4. Verify SMS OTP Token on Server (when SMS_OTP_REQUIRED is enabled)
    $phoneVerified = 0;
    if (SMS_OTP_REQUIRED) {
        if ($otpToken === '') {
            json_response(['success' => false, 'message' => 'ফর্ম সাবমিট করার আগে আপনার মোবাইল নাম্বার SMS OTP দিয়ে যাচাই (Verify) করুন।'], 422);
        }
        $otpStmt = $pdo->prepare('
            SELECT id FROM otp_verifications
            WHERE phone = ? AND verified_token = ? AND is_verified = 1 AND created_at >= (NOW() - INTERVAL 45 MINUTE)
            ORDER BY id DESC LIMIT 1
        ');
        $otpStmt->execute([$phone, $otpToken]);
        $otpRowId = $otpStmt->fetchColumn();
        if (!$otpRowId) {
            json_response(['success' => false, 'message' => 'মোবাইল OTP ভেরিফিকেশন মেলেনি বা মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার OTP যাচাই করুন।'], 422);
        }
        $phoneVerified = 1;
    }

    // 5. Block Duplicate TrxID
    $dupStmt = $pdo->prepare('SELECT reg_id FROM registrations WHERE trx_id = ? LIMIT 1');
    $dupStmt->execute([$trxId]);
    if ($dupStmt->fetch()) {
        json_response(['success' => false, 'message' => "এই TrxID ({$trxId}) দিয়ে ইতিমধ্যে নিবন্ধন করা হয়েছে! সঠিক TrxID দিন।"], 409);
    }

    // 6. Store Uploads Securely
    $photoPath = handle_secure_upload($_FILES['photo'], 'photos', 'photo', [
        'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp',
    ], MAX_UPLOAD_BYTES);

    $receiptPath = handle_secure_upload($_FILES['receipt'], 'receipts', 'rcpt', [
        'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'application/pdf' => 'pdf',
    ], MAX_UPLOAD_BYTES);

    $cvPath = null;
    if (!empty($_FILES['cv_file']) && ($_FILES['cv_file']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK) {
        $cvPath = handle_secure_upload($_FILES['cv_file'], 'cv', 'cv', [
            'application/pdf' => 'pdf',
            'application/msword' => 'doc',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
            'image/jpeg' => 'jpg', 'image/png' => 'png',
        ], MAX_UPLOAD_BYTES);
    }

    $regId = generate_unique_reg_id($pdo);

    $stmt = $pdo->prepare("
        INSERT INTO registrations (
            reg_id, full_name_bn, full_name_en, phone, phone_verified, email,
            category, batch, hall, blood_group, tshirt_size,
            workplace, occupation, has_spouse, spouse_name, children_count, children_names,
            base_fee, spouse_fee, children_fee, total_amount,
            payment_method, sender_number, trx_id, receipt_path, photo_path, cv_path,
            status, ip_address
        ) VALUES (
            :reg_id, :full_name_bn, :full_name_en, :phone, :phone_verified, :email,
            :category, :batch, :hall, :blood_group, :tshirt_size,
            :workplace, :occupation, :has_spouse, :spouse_name, :children_count, :children_names,
            :base_fee, :spouse_fee, :children_fee, :total_amount,
            :payment_method, :sender_number, :trx_id, :receipt_path, :photo_path, :cv_path,
            'pending', :ip_address
        )
    ");

    $stmt->execute([
        ':reg_id'         => $regId,
        ':full_name_bn'   => $fullNameBn,
        ':full_name_en'   => $fullNameEn,
        ':phone'          => $phone,
        ':phone_verified' => $phoneVerified,
        ':email'          => $email,
        ':category'       => $fees['category'],
        ':batch'          => $batch,
        ':hall'           => $hall,
        ':blood_group'    => $bloodGroup,
        ':tshirt_size'    => $tshirtSize,
        ':workplace'      => $workplace,
        ':occupation'     => $occupation !== '' ? $occupation : null,
        ':has_spouse'     => $hasSpouse ? 1 : 0,
        ':spouse_name'    => $hasSpouse ? $spouseName : null,
        ':children_count' => $fees['children_count'],
        ':children_names' => $childrenNames ? json_encode($childrenNames, JSON_UNESCAPED_UNICODE) : null,
        ':base_fee'       => $fees['base_fee'],
        ':spouse_fee'     => $fees['spouse_fee'],
        ':children_fee'   => $fees['children_fee'],
        ':total_amount'   => $fees['total_amount'],
        ':payment_method' => $paymentMethod,
        ':sender_number'  => $senderNumber,
        ':trx_id'         => $trxId,
        ':receipt_path'   => $receiptPath,
        ':photo_path'     => $photoPath,
        ':cv_path'        => $cvPath,
        ':ip_address'     => get_client_ip(),
    ]);

    // Consume OTP token so it cannot be reused
    if ($otpToken !== '') {
        $pdo->prepare('DELETE FROM otp_verifications WHERE phone = ? AND verified_token = ?')->execute([$phone, $otpToken]);
    }

    // 7. Send Automatic Registration Received SMS via SMS Gateway
    $confirmSms = "CU History 60th Jubilee: প্রিয় {$fullNameEn}, আপনার নিবন্ধন ({$regId}) ও ৳{$fees['total_amount']} ({$paymentMethod}) তথ্য গৃহীত হয়েছে। যাচাই শেষে নিশ্চিতকরণ SMS পাবেন।";
    $smsResult = send_sms_message($pdo, $phone, $confirmSms, 'registration_received');

    $stats = get_registration_stats($pdo);

    json_response([
        'success'             => true,
        'message'             => 'আপনার নিবন্ধন ও পেমেন্ট তথ্য সফলভাবে জমা হয়েছে! অ্যাডমিন যাচাই শেষে নিশ্চিতকরণ SMS পাবেন।',
        'sms_demo_text'       => SMS_DEMO_MODE ? $confirmSms : null,
        'sms_status'          => $smsResult['status'] ?? 'demo',
        'total_registrations' => $stats['total'],
        'registration'        => [
            'reg_id'          => $regId,
            'full_name_bn'    => $fullNameBn,
            'full_name_en'    => $fullNameEn,
            'phone'           => $phone,
            'email'           => $email,
            'category'        => $fees['category'],
            'category_label'  => $fees['category_label'],
            'department'      => FIXED_DEPARTMENT_BN,
            'batch'           => $batch,
            'hall'            => $hall,
            'blood_group'     => $bloodGroup,
            'tshirt_size'     => $tshirtSize,
            'workplace'       => $workplace,
            'occupation'      => $occupation,
            'has_spouse'      => $hasSpouse,
            'spouse_name'     => $spouseName,
            'children_count'  => $fees['children_count'],
            'children_names'  => $childrenNames,
            'base_fee'        => $fees['base_fee'],
            'spouse_fee'      => $fees['spouse_fee'],
            'children_fee'    => $fees['children_fee'],
            'total_amount'    => $fees['total_amount'],
            'payment_method'  => $paymentMethod,
            'sender_number'   => $senderNumber,
            'trx_id'          => $trxId,
            'receipt_path'    => $receiptPath,
            'photo_path'      => $photoPath,
            'cv_path'         => $cvPath,
            'status'          => 'pending',
            'created_at'      => date('d M Y, h:i A'),
        ],
    ], 201);
} catch (RuntimeException $re) {
    json_response(['success' => false, 'message' => $re->getMessage()], 422);
} catch (Throwable $e) {
    json_response(['success' => false, 'message' => 'সার্ভার বা ডাটাবেসে সমস্যা হয়েছে। database.sql ও includes/config.php যাচাই করুন।'], 500);
}
