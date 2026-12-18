<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/functions.php';
require_once dirname(__DIR__) . '/includes/sms.php';

require_admin_auth();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: dashboard.php');
    exit;
}

$csrf = $_POST['csrf_token'] ?? null;
if (!verify_csrf_token(is_string($csrf) ? $csrf : null)) {
    $_SESSION['admin_flash'] = ['type' => 'danger', 'msg' => 'সিকিউরিটি টোকেন অবৈধ। আবার চেষ্টা করুন।'];
    header('Location: dashboard.php');
    exit;
}

$action   = trim((string) ($_POST['action'] ?? ''));
$pdo      = get_db();
$adminId  = (int) $_SESSION['admin_id'];
$redirect = 'dashboard.php';

try {
    if (in_array($action, ['approve', 'reject', 'pending'], true)) {
        $id        = (int) ($_POST['id'] ?? 0);
        $note      = trim((string) ($_POST['admin_note'] ?? ''));
        $sendSms   = (($_POST['send_sms'] ?? '1') === '1');
        $statusMap = ['approve' => 'approved', 'reject' => 'rejected', 'pending' => 'pending'];
        $newStatus = $statusMap[$action];

        $recStmt = $pdo->prepare('SELECT reg_id, full_name_en, phone, total_amount, payment_method, trx_id FROM registrations WHERE id = ?');
        $recStmt->execute([$id]);
        $rec = $recStmt->fetch();
        if (!$rec) {
            throw new RuntimeException('নিবন্ধন রেকর্ড পাওয়া যায়নি।');
        }

        $stmt = $pdo->prepare('
            UPDATE registrations
            SET status = :status, admin_note = :note, reviewed_by = :admin_id, reviewed_at = NOW()
            WHERE id = :id
        ');
        $stmt->execute([
            ':status'   => $newStatus,
            ':note'     => $note !== '' ? $note : null,
            ':admin_id' => $adminId,
            ':id'       => $id,
        ]);

        $smsInfo = '';
        if ($sendSms && $newStatus === 'approved') {
            $msg = "অভিনন্দন {$rec['full_name_en']}! ইতিহাস বিভাগ (চবি) ৬০তম হীরক জয়ন্তীতে আপনার নিবন্ধন ({$rec['reg_id']}, ৳{$rec['total_amount']}) অনুমোদিত (APPROVED) হয়েছে। পোর্টাল থেকে কনফার্মেশন পাস সংগ্রহ করুন।";
            $rSms = send_sms_message($pdo, (string) $rec['phone'], $msg, 'approval');
            $smsInfo = $rSms['success'] ? ' এবং অংশগ্রহণকারীকে Approval SMS পাঠানো হয়েছে।' : ' (SMS পাঠানো ব্যর্থ হয়েছে)।';
        } elseif ($sendSms && $newStatus === 'rejected') {
            $reason = $note !== '' ? " কারণ: {$note}।" : '';
            $msg = "ইতিহাস বিভাগ (চবি) হীরক জয়ন্তী: আপনার নিবন্ধন ({$rec['reg_id']}) যাচাইয়ে গৃহীত হয়নি।{$reason} প্রয়োজনে কমিটির সাথে যোগাযোগ করুন।";
            $rSms = send_sms_message($pdo, (string) $rec['phone'], $msg, 'rejection');
            $smsInfo = $rSms['success'] ? ' এবং SMS নোটিফিকেশন পাঠানো হয়েছে।' : '';
        }

        $msgMap = [
            'approved' => 'পেমেন্ট সফলভাবে অনুমোদন (Approved) করা হয়েছে' . $smsInfo,
            'rejected' => 'নিবন্ধনটি বাতিল (Rejected) করা হয়েছে' . $smsInfo,
            'pending'  => 'নিবন্ধনটি পুনরায় Pending অবস্থায় নেওয়া হয়েছে।',
        ];
        $_SESSION['admin_flash'] = ['type' => 'success', 'msg' => $msgMap[$newStatus]];

    } elseif ($action === 'bkash_csv_match') {
        if (empty($_FILES['statement_csv']) || ($_FILES['statement_csv']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw new RuntimeException('অনুগ্রহ করে bKash Merchant Statement CSV ফাইল আপলোড করুন।');
        }
        $csvContent = strtoupper((string) file_get_contents((string) $_FILES['statement_csv']['tmp_name']));
        if (trim($csvContent) === '') {
            throw new RuntimeException('আপলোডকৃত CSV ফাইলটি খালি।');
        }

        $pending = $pdo->query("SELECT id, reg_id, full_name_en, phone, trx_id, total_amount FROM registrations WHERE payment_method = 'bKash' AND status = 'pending'")->fetchAll();
        $matched = 0;

        foreach ($pending as $p) {
            $trx = strtoupper(trim((string) $p['trx_id']));
            if ($trx !== '' && strlen($trx) >= 5 && str_contains($csvContent, $trx)) {
                $upd = $pdo->prepare("UPDATE registrations SET status = 'approved', admin_note = 'Auto-Matched via bKash CSV', reviewed_by = ?, reviewed_at = NOW() WHERE id = ?");
                $upd->execute([$adminId, (int) $p['id']]);
                $msg = "অভিনন্দন {$p['full_name_en']}! ইতিহাস বিভাগ (চবি) ৬০তম হীরক জয়ন্তীতে আপনার নিবন্ধন ({$p['reg_id']}, ৳{$p['total_amount']}) অনুমোদিত (APPROVED) হয়েছে।";
                send_sms_message($pdo, (string) $p['phone'], $msg, 'approval_csv');
                $matched++;
            }
        }
        $_SESSION['admin_flash'] = [
            'type' => $matched > 0 ? 'success' : 'warning',
            'msg'  => $matched > 0
                ? "CSV Auto-Match সম্পন্ন! মোট {$matched}টি পেন্ডিং bKash পেমেন্ট স্বয়ংক্রিয়ভাবে Approved ও Confirmation SMS পাঠানো হয়েছে।"
                : 'CSV ফাইলে পেন্ডিং কোনো bKash TrxID-এর মিল পাওয়া যায়নি।',
        ];
        $redirect = 'dashboard.php?tab=reconcile';

    } elseif ($action === 'send_test_sms') {
        $testPhone = normalize_bd_phone((string) ($_POST['test_phone'] ?? ''));
        $testMsg   = trim((string) ($_POST['test_message'] ?? ''));
        if (!is_valid_bd_phone($testPhone) || $testMsg === '') {
            throw new RuntimeException('সঠিক ১১ ডিজিট মোবাইল নাম্বার ও মেসেজ লিখুন।');
        }
        $r = send_sms_message($pdo, $testPhone, $testMsg, 'admin_test');
        $_SESSION['admin_flash'] = [
            'type' => $r['success'] ? 'success' : 'danger',
            'msg'  => $r['success']
                ? ("টেস্ট SMS লগ/পাঠানো হয়েছে ({$r['status']}) — {$testPhone}")
                : ('SMS ব্যর্থ: ' . ($r['error'] ?? $r['response'] ?? 'Unknown Error')),
        ];
        $redirect = 'dashboard.php?tab=sms';

    } elseif ($action === 'delete') {
        $id = (int) ($_POST['id'] ?? 0);
        $row = $pdo->prepare('SELECT photo_path, receipt_path, cv_path FROM registrations WHERE id = ?');
        $row->execute([$id]);
        $files = $row->fetch();
        $pdo->prepare('DELETE FROM registrations WHERE id = ?')->execute([$id]);

        if ($files) {
            $root = dirname(__DIR__);
            foreach (['photo_path', 'receipt_path', 'cv_path'] as $col) {
                $rel = (string) ($files[$col] ?? '');
                if ($rel !== '' && str_starts_with($rel, 'uploads/')) {
                    $abs = $root . '/' . $rel;
                    if (is_file($abs)) @unlink($abs);
                }
            }
        }
        $_SESSION['admin_flash'] = ['type' => 'warning', 'msg' => 'নিবন্ধন রেকর্ড ও সংযুক্ত ফাইল মুছে ফেলা হয়েছে।'];

    } elseif ($action === 'delete_memory') {
        $id = (int) ($_POST['id'] ?? 0);
        $row = $pdo->prepare('SELECT image_path FROM memory_wall WHERE id = ?');
        $row->execute([$id]);
        $item = $row->fetch();
        $pdo->prepare('DELETE FROM memory_wall WHERE id = ?')->execute([$id]);
        if ($item && str_starts_with((string) $item['image_path'], 'uploads/')) {
            @unlink(dirname(__DIR__) . '/' . $item['image_path']);
        }
        $_SESSION['admin_flash'] = ['type' => 'info', 'msg' => 'স্মৃতির দেয়াল থেকে ছবিটি মুছে ফেলা হয়েছে।'];
        $redirect = 'dashboard.php?tab=memories';

    } elseif ($action === 'change_password') {
        $currentPass = (string) ($_POST['current_password'] ?? '');
        $newPass     = (string) ($_POST['new_password'] ?? '');
        $confirmPass = (string) ($_POST['confirm_password'] ?? '');
        $stmt = $pdo->prepare('SELECT password_hash FROM admins WHERE id = ?');
        $stmt->execute([$adminId]);
        if (!password_verify($currentPass, (string) $stmt->fetchColumn())) {
            throw new RuntimeException('বর্তমান পাসওয়ার্ড সঠিক নয়।');
        }
        if (strlen($newPass) < 8 || $newPass !== $confirmPass) {
            throw new RuntimeException('নতুন পাসওয়ার্ড ন্যূনতম ৮ অক্ষর হতে হবে এবং কনফার্ম পাসওয়ার্ড মিলতে হবে।');
        }
        $pdo->prepare('UPDATE admins SET password_hash = ? WHERE id = ?')->execute([password_hash($newPass, PASSWORD_BCRYPT), $adminId]);
        $_SESSION['admin_flash'] = ['type' => 'success', 'msg' => 'আপনার অ্যাডমিন পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!'];
        $redirect = 'dashboard.php?tab=security';

    } elseif ($action === 'add_admin') {
        if (($_SESSION['admin_role'] ?? '') !== 'super_admin') {
            throw new RuntimeException('শুধুমাত্র Super Admin নতুন অ্যাডমিন যুক্ত করতে পারবেন।');
        }
        $name  = trim((string) ($_POST['full_name'] ?? ''));
        $email = trim((string) ($_POST['email'] ?? ''));
        $phone = normalize_bd_phone((string) ($_POST['phone'] ?? ''));
        $pass  = (string) ($_POST['password'] ?? '');
        if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || !is_valid_bd_phone($phone) || strlen($pass) < 8) {
            throw new RuntimeException('সঠিক নাম, ইমেইল, ১১ ডিজিট ফোন ও ন্যূনতম ৮ অক্ষরের পাসওয়ার্ড দিন।');
        }
        $pdo->prepare('INSERT INTO admins (full_name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, "admin", 1)')
            ->execute([$name, $email, $phone, password_hash($pass, PASSWORD_BCRYPT)]);
        $_SESSION['admin_flash'] = ['type' => 'success', 'msg' => "নতুন অ্যাডমিন ({$email}) সফলভাবে যুক্ত হয়েছে।"];
        $redirect = 'dashboard.php?tab=security';
    }
} catch (RuntimeException $re) {
    $_SESSION['admin_flash'] = ['type' => 'danger', 'msg' => $re->getMessage()];
} catch (Throwable $e) {
    $_SESSION['admin_flash'] = ['type' => 'danger', 'msg' => 'অপারেশন সম্পন্ন করা যায়নি।'];
}

header('Location: ' . $redirect);
exit;
