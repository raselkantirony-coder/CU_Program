<?php
declare(strict_types=1);

/**
 * ============================================================================
 * Central Configuration — Department of History, CU (60th Jubilee & Reunion)
 * Timezone: Asia/Dhaka (Enforced globally across PHP & MySQL)
 * Developed by: Rasel Kanti Rony (https://raselkantirony-coder.github.io/my-portfolio/)
 * ============================================================================
 */

date_default_timezone_set('Asia/Dhaka');

// ---------- 1. MySQL Database Credentials (Update for XAMPP / cPanel) ----------
define('DB_HOST', 'localhost');
define('DB_PORT', '3306');
define('DB_NAME', 'cu_history_jubilee');
define('DB_USER', 'root');
define('DB_PASS', '');

// ---------- 2. Event & Auto-Close Schedule (Asia/Dhaka) ----------
// Program Date: 29 January 2027 (২৯ জানুয়ারি ২০২৭)
// Registration Auto-Close: 1 Week Before = 22 January 2027 at 11:59:59 PM (Asia/Dhaka)
define('EVENT_TIMEZONE', 'Asia/Dhaka');
define('EVENT_DATE_STR', '2027-01-29 09:00:00');
define('REG_DEADLINE_STR', '2027-01-22 23:59:59');
define('EVENT_DATE_BN', '২৯ জানুয়ারি ২০২৭');
define('REG_DEADLINE_BN', '২২ জানুয়ারি ২০২৭ রাত ১১:৫৯');

// ---------- 3. Default Initial Admin (Seeded ONLY if `admins` table is empty) ----------
define('DEFAULT_ADMIN_NAME', 'History 60 Super Admin');
define('DEFAULT_ADMIN_EMAIL', 'admin@history60.cu.ac.bd');
define('DEFAULT_ADMIN_PHONE', '01711000060');
define('DEFAULT_ADMIN_PASSWORD', 'Admin@2027');

// ---------- 4. SMS Gateway Configuration (OTP + Registration + Approval SMS) ----------
// Set SMS_DEMO_MODE to false after adding your real SMS Gateway API key below!
define('SMS_DEMO_MODE', true);
define('SMS_OTP_REQUIRED', true);           // Require SMS OTP verification before submitting registration
define('SMS_OTP_EXPIRY_SECONDS', 180);      // 3 minutes OTP validity
define('SMS_PROVIDER', 'bulksmsbd');        // Options: bulksmsbd | alphasms | greenweb | sslwireless | custom
define('SMS_API_KEY', 'YOUR_SMS_API_KEY');  // Paste API Key / Token from your SMS provider
define('SMS_SENDER_ID', '8809617612345');   // Approved Non-Masking / Masking Sender ID
define('SMS_SID', 'CUHISTORY60');           // Used only for SSL Wireless
define('SMS_CUSTOM_URL', '');               // Used only when SMS_PROVIDER === 'custom'

// ---------- 5. Manual Payment Accounts (NO Payment Gateway API Needed) ----------
// 👉 Replace BKASH_MERCHANT_NUMBER with the client's real bKash Merchant Number once received!
define('BKASH_MERCHANT_NUMBER', '01700-000060');
define('BKASH_MERCHANT_IS_DEMO', true); // Change to false when real merchant number is set

// 👉 Client's Official Bank Account (United Commercial Bank PLC — OR Nizam Road Branch)
//    Note: Please double-check BANK_ACCOUNT_NUMBER against the client's original email before going live.
define('BANK_ACCOUNT_NAME', 'CU HISTORY ALUMNI ASSOCIATION');
define('BANK_ACCOUNT_NUMBER', '0582112000047257');
define('BANK_NAME', 'United Commercial Bank PLC');
define('BANK_BRANCH_NAME', 'OR Nizam Road Branch, Chattogram');
define('BANK_ROUTING_NUMBER', '245155802');
define('BANK_SWIFT_CODE', 'UCBLBDDH');

const MANUAL_PAYMENT_ACCOUNTS = [
    'bKash' => [
        'title'   => 'বিকাশ মার্চেন্ট পেমেন্ট (bKash Make Payment)',
        'number'  => BKASH_MERCHANT_NUMBER,
        'type'    => BKASH_MERCHANT_IS_DEMO
            ? 'Merchant Payment (Make Payment) • [ডেমো মার্চেন্ট নাম্বার — লাইভ নাম্বার config.php-এ বসান]'
            : 'অফিশিয়াল bKash Merchant (অ্যাপ থেকে Make Payment অপশন ব্যবহার করুন)',
        'note'    => 'বিকাশ অ্যাপের "Make Payment" অপশন থেকে উপরের মার্চেন্ট নাম্বারে নির্ধারিত ফি পাঠিয়ে আপনার Sender Number, TrxID এবং পেমেন্ট স্ক্রিনশট আপলোড করুন।'
    ],
    'Bank' => [
        'title'   => BANK_NAME . ' — ' . BANK_BRANCH_NAME,
        'number'  => BANK_ACCOUNT_NUMBER,
        'type'    => 'Account Name: ' . BANK_ACCOUNT_NAME . ' | Routing: ' . BANK_ROUTING_NUMBER . ' | SWIFT: ' . BANK_SWIFT_CODE,
        'note'    => 'যেকোনো শাখা বা ব্যাংক অ্যাপ (BEFTN / NPSB / RTGS) থেকে উপরের অ্যাকাউন্টে ফি জমা দিয়ে ডিপোজিট স্লিপ বা অনলাইন রিসিটের ছবি/PDF এবং ট্রানজেকশন রেফারেন্স নম্বর দিন।'
    ],
];

// ---------- 6. Authoritative Server-Side Registration Fees (BDT) ----------
const FEE_CONFIG = [
    'alumni'       => ['label_bn' => 'প্রাক্তন শিক্ষার্থী (Alumni)', 'amount' => 1000],
    'student'      => ['label_bn' => 'বর্তমান শিক্ষার্থী (Current Students)', 'amount' => 500],
    'faculty'      => ['label_bn' => 'শিক্ষক ও কর্মকর্তা (Faculty)', 'amount' => 1000],
    'spouse_fee'   => 1000,
    'child_fee'    => 500,
    'max_children' => 5,
];

define('FIXED_DEPARTMENT_BN', 'ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়');
define('TOTAL_BATCHES', 63);
define('MEMORY_WALL_MAX', 10);
define('MAX_UPLOAD_BYTES', 5 * 1024 * 1024); // 5 MB

const CU_HALLS = [
    'আলাওল হল',
    'এ. এফ. রহমান হল',
    'শাহজালাল হল',
    'সোহরাওয়ার্দী হল',
    'শাহ আমানত হল',
    'শহীদ আব্দুর রব হল',
    'মাস্টারদা সূর্য সেন হল',
    'শামসুন নাহার হল',
    'প্রীতিলতা হল',
    'দেশনেত্রী বেগম খালেদা জিয়া হল',
    'জননেত্রী শেখ হাসিনা হল',
    'অতীশ দীপঙ্কর শ্রীজ্ঞান হল',
    'অনাবাসিক (Non-Resident)',
];

define('DEVELOPER_NAME', 'Rasel Kanti Rony');
define('DEVELOPER_URL', 'https://raselkantirony-coder.github.io/my-portfolio/');
