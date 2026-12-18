<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/functions.php';

start_secure_session();

if (is_admin_logged_in()) {
    header('Location: dashboard.php');
    exit;
}

$error = '';
$info  = isset($_GET['logged_out']) ? 'আপনি সফলভাবে লগআউট করেছেন।' : '';
$identifierVal = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrf = $_POST['csrf_token'] ?? null;
    $identifier = trim((string) ($_POST['identifier'] ?? ''));
    $password   = (string) ($_POST['password'] ?? '');
    $identifierVal = $identifier;

    if (!verify_csrf_token(is_string($csrf) ? $csrf : null)) {
        $error = 'সিকিউরিটি টোকেন যাচাই ব্যর্থ হয়েছে। পেজটি রিলোড করে আবার চেষ্টা করুন।';
    } elseif ($identifier === '' || $password === '') {
        $error = 'অ্যাডমিন ইমেইল অথবা ফোন নাম্বার এবং পাসওয়ার্ড দিন।';
    } else {
        try {
            $pdo = get_db();
            $ip  = get_client_ip();

            if (is_login_rate_limited($pdo, $ip)) {
                $error = 'অনেকবার ভুল চেষ্টার কারণে ১৫ মিনিটের জন্য লগইন সাময়িকভাবে বন্ধ রাখা হয়েছে।';
            } else {
                $normPhone = normalize_bd_phone($identifier);
                $stmt = $pdo->prepare('
                    SELECT id, full_name, email, phone, password_hash, role, is_active
                    FROM admins
                    WHERE (LOWER(email) = LOWER(:email) OR phone = :phone)
                    LIMIT 1
                ');
                $stmt->execute([
                    ':email' => $identifier,
                    ':phone' => $normPhone !== '' ? $normPhone : $identifier,
                ]);
                $admin = $stmt->fetch();

                if ($admin && (int) $admin['is_active'] === 1 && password_verify($password, (string) $admin['password_hash'])) {
                    clear_login_attempts($pdo, $ip);
                    session_regenerate_id(true);
                    $_SESSION['admin_logged_in'] = true;
                    $_SESSION['admin_id']        = (int) $admin['id'];
                    $_SESSION['admin_name']      = (string) $admin['full_name'];
                    $_SESSION['admin_email']     = (string) $admin['email'];
                    $_SESSION['admin_phone']     = (string) $admin['phone'];
                    $_SESSION['admin_role']      = (string) $admin['role'];
                    $_SESSION['csrf_token']      = bin2hex(random_bytes(32));

                    $upd = $pdo->prepare('UPDATE admins SET last_login_at = NOW() WHERE id = ?');
                    $upd->execute([(int) $admin['id']]);

                    header('Location: dashboard.php');
                    exit;
                }

                log_failed_login($pdo, $ip, $identifier);
                $error = 'ইমেইল/ফোন নাম্বার অথবা পাসওয়ার্ড সঠিক নয়।';
            }
        } catch (Throwable $e) {
            $error = 'ডাটাবেস সংযোগ করা যায়নি। প্রথমে database.sql ইম্পোর্ট করে includes/config.php সেট করুন।';
        }
    }
}

$token = csrf_token();
?>
<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>অ্যাডমিন লগইন — ইতিহাস বিভাগ হীরক জয়ন্তী ৬০</title>
  <link rel="icon" type="image/png" href="../assets/images/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
  <link rel="stylesheet" href="../css/style.css">
  <style>
    body.admin-login-body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background:
        radial-gradient(circle at 20% 20%, rgba(200, 150, 46, 0.22), transparent 45%),
        radial-gradient(circle at 85% 80%, rgba(139, 24, 34, 0.28), transparent 45%),
        linear-gradient(135deg, #001033 0%, #00235c 52%, #003974 100%);
      padding: 1.5rem;
    }
    .admin-login-card {
      width: 100%;
      max-width: 450px;
      background: rgba(255, 255, 255, 0.98);
      border-radius: 24px;
      border: 2px solid rgba(242, 210, 114, 0.55);
      box-shadow: 0 28px 65px rgba(0, 10, 32, 0.52);
      overflow: hidden;
    }
    .admin-login-header {
      background: linear-gradient(135deg, #001438 0%, #003974 70%, #74121b 100%);
      color: #ffffff;
      padding: 1.75rem 1.5rem;
      text-align: center;
      border-bottom: 3px solid #c8962e;
    }
    .admin-login-header img {
      width: 78px;
      height: auto;
      filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.4));
    }
  </style>
</head>
<body class="admin-login-body">
  <div class="admin-login-card">
    <div class="admin-login-header">
      <img src="../assets/images/history-jubilee-logo.png" alt="History Dept Logo" class="mb-2">
      <h4 class="fw-bold mb-1">অ্যাডমিন প্যানেল লগইন</h4>
      <div class="small text-warning">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয় — হীরক জয়ন্তী ও পুনর্মিলনী</div>
    </div>

    <div class="p-4">
      <?php if ($error !== ''): ?>
        <div class="alert alert-danger d-flex align-items-center gap-2 rounded-3 py-2 small">
          <i class="bi bi-exclamation-triangle-fill fs-5"></i>
          <div><?= e($error) ?></div>
        </div>
      <?php endif; ?>

      <?php if ($info !== ''): ?>
        <div class="alert alert-success d-flex align-items-center gap-2 rounded-3 py-2 small">
          <i class="bi bi-check-circle-fill fs-5"></i>
          <div><?= e($info) ?></div>
        </div>
      <?php endif; ?>

      <form method="POST" action="login.php" autocomplete="off">
        <input type="hidden" name="csrf_token" value="<?= e($token) ?>">

        <div class="mb-3">
          <label for="identifier" class="form-label">ইমেইল অথবা ফোন নাম্বার</label>
          <div class="input-group">
            <span class="input-group-text bg-light"><i class="bi bi-person-lock text-primary"></i></span>
            <input type="text" id="identifier" name="identifier" class="form-control font-en"
                   value="<?= e($identifierVal) ?>"
                   placeholder="admin@history60.cu.ac.bd বা 01711000060" required autofocus>
          </div>
        </div>

        <div class="mb-3">
          <label for="password" class="form-label">পাসওয়ার্ড</label>
          <div class="input-group">
            <span class="input-group-text bg-light"><i class="bi bi-key-fill text-primary"></i></span>
            <input type="password" id="password" name="password" class="form-control font-en" placeholder="••••••••" required>
            <button class="btn btn-outline-secondary" type="button" id="togglePassBtn" title="পাসওয়ার্ড দেখুন">
              <i class="bi bi-eye"></i>
            </button>
          </div>
        </div>

        <button type="submit" class="btn btn-his-royal w-100 py-2 fs-5 mb-3">
          <i class="bi bi-shield-lock-fill me-2"></i>সিকিউর লগইন করুন
        </button>
      </form>

      <div class="alert alert-light border small text-secondary mb-3 py-2">
        <i class="bi bi-lock-fill text-danger me-1"></i>
        <strong>নিরাপত্তা নীতি:</strong> অ্যাডমিন প্যানেলে কোনো পাবলিক সাইন-আপ নেই। শুধুমাত্র ডাটাবেস/ব্যাকএন্ড থেকে নির্ধারিত অ্যাডমিনরাই প্রবেশ করতে পারবেন।
      </div>

      <div class="d-flex justify-content-between align-items-center small">
        <a href="../index.php" class="text-decoration-none fw-bold text-primary">
          <i class="bi bi-arrow-left me-1"></i>মূল ওয়েবসাইটে ফিরে যান
        </a>
        <a href="<?= e(DEVELOPER_URL) ?>" target="_blank" rel="noopener noreferrer" class="text-decoration-none text-muted">
          Dev: <strong><?= e(DEVELOPER_NAME) ?></strong>
        </a>
      </div>
    </div>
  </div>

  <script>
    document.getElementById('togglePassBtn').addEventListener('click', function () {
      const inp = document.getElementById('password');
      const isPass = inp.type === 'password';
      inp.type = isPass ? 'text' : 'password';
      this.innerHTML = isPass ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
    });
  </script>
</body>
</html>
