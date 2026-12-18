<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/db.php';
require_once __DIR__ . '/includes/functions.php';

start_secure_session();

$timing = get_event_timing();
$token  = csrf_token();
$texts  = load_site_content_texts();
$t = static function (string $key, string $fallback) use ($texts): string {
    return e($texts[$key] ?? $fallback);
};

$stats = ['total' => 0, 'approved' => 0, 'pending' => 0, 'rejected' => 0, 'verified_amount' => 0];
$memories = [];
$dbReady = false;

try {
    $pdo = get_db();
    $dbReady = true;
    $stats = get_registration_stats($pdo);
    $memories = $pdo->query('SELECT id, author_name, batch, caption, image_path, created_at FROM memory_wall ORDER BY id DESC LIMIT ' . (int) MEMORY_WALL_MAX)->fetchAll();
} catch (Throwable $e) {
    $dbReady = false;
}

$serverDataJson = json_encode([
    'csrfToken'          => $token,
    'isOpen'             => $timing['is_open'],
    'serverNowMs'        => $timing['server_now_ms'],
    'deadlineMs'         => $timing['deadline_ms'],
    'eventMs'            => $timing['event_ms'],
    'totalRegistrations' => $stats['total'],
    'memoryWallMax'      => MEMORY_WALL_MAX,
    'initialMemories'    => $memories,
    'paymentAccounts'    => MANUAL_PAYMENT_ACCOUNTS,
    'smsOtpRequired'     => (bool) SMS_OTP_REQUIRED,
    'smsDemoMode'        => (bool) SMS_DEMO_MODE,
    'developerName'      => DEVELOPER_NAME,
    'fees'               => [
        'alumni'    => FEE_CONFIG['alumni']['amount'],
        'student'   => FEE_CONFIG['student']['amount'],
        'faculty'   => FEE_CONFIG['faculty']['amount'],
        'spouseFee' => FEE_CONFIG['spouse_fee'],
        'childFee'  => FEE_CONFIG['child_fee'],
    ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
?>
<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয় — ৬০তম হীরক জয়ন্তী ও পুনর্মিলনী (১৯৬৬–২০২৬)</title>
  <meta name="description" content="ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়ের ৬০ বছর পূর্তি (১৯৬৬–২০২৬) হীরক জয়ন্তী ও পুনর্মিলনী অনলাইন নিবন্ধন, SMS OTP, বিকাশ মার্চেন্ট ও UCB ব্যাংক পেমেন্ট পোর্টাল। Developed by Rasel Kanti Rony.">
  <meta name="author" content="<?= e(DEVELOPER_NAME) ?>">
  <link rel="icon" type="image/png" href="assets/images/favicon.png">

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">

  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/aos@2.3.4/dist/aos.css" rel="stylesheet">

  <link rel="stylesheet" href="css/style.css">
  <link rel="stylesheet" href="css/a4-print.css">
  <style>
    .heritage-feature-card {
      background: linear-gradient(135deg, rgba(0, 16, 51, 0.88), rgba(0, 57, 116, 0.88));
      border: 2px solid rgba(242, 210, 114, 0.6);
      border-radius: 22px;
      overflow: hidden;
      box-shadow: 0 22px 48px rgba(0, 0, 0, 0.35);
    }
    .heritage-milestone {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(242, 210, 114, 0.3);
      border-radius: 14px;
      padding: 0.75rem 0.9rem;
    }
  </style>
</head>
<body>

  <div id="globalAlertStack" class="position-fixed bottom-0 end-0 p-3" style="z-index: 2600; max-width: 430px;"></div>
  <canvas id="confettiCanvas"></canvas>
  <div id="printPortalMount" class="d-none"></div>

  <?php if (!$dbReady): ?>
    <div class="alert alert-warning text-center rounded-0 mb-0 py-2 small fw-bold">
      <i class="bi bi-database-exclamation me-1"></i>
      MySQL ডাটাবেস সংযোগ পাওয়া যায়নি। phpMyAdmin-এ <code>database.sql</code> ইম্পোর্ট করুন এবং <code>includes/config.php</code> চেক করুন।
    </div>
  <?php endif; ?>

  <!-- ======================================================================
       1. TOP EXECUTIVE BAR — HISTORY DEPT. + DEVELOPER CREDIT + ADMIN LOGIN
       ====================================================================== -->
  <div class="top-dev-bar py-2">
    <div class="container">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div class="d-flex align-items-center gap-2 small">
          <span class="badge bg-warning text-dark fw-bold rounded-pill px-2 font-en">1966–2026</span>
          <span data-cms-key="top_bar_event"><?= $t('top_bar_event', 'ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয় — হীরক জয়ন্তী ও পুনর্মিলনী (১৯৬৬–২০২৬)') ?></span>
        </div>

        <div class="d-flex align-items-center flex-wrap gap-2">
          <a href="<?= e(DEVELOPER_URL) ?>" target="_blank" rel="noopener noreferrer" class="dev-credit-pill">
            <span class="dev-pulse-dot"></span>
            <span>Developed by <strong><?= e(DEVELOPER_NAME) ?></strong></span>
            <i class="bi bi-box-arrow-up-right small"></i>
          </a>
          <a href="admin/login.php" class="btn btn-sm btn-outline-warning rounded-pill px-3 py-1 fw-semibold">
            <i class="bi bi-shield-lock-fill me-1"></i>Admin Login
          </a>
        </div>
      </div>
    </div>
  </div>

  <!-- Live Notice Ticker -->
  <div class="notice-ticker-wrap">
    <div class="notice-ticker-track">
      <span><i class="bi bi-gem text-warning me-2"></i>ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়ের ৬০ বছর পূর্তি — হীরক জয়ন্তী ও পুনর্মিলনী (১৯৬৬–২০২৬)</span>
      <span><i class="bi bi-calendar-event-fill text-warning me-2"></i>মূল অনুষ্ঠান: <?= e(EVENT_DATE_BN) ?> (উদ্বোধন সকাল ৯:০০টা) | নিবন্ধনের শেষ সময়: <?= e(REG_DEADLINE_BN) ?></span>
      <span><i class="bi bi-bank2 text-warning me-2"></i>bKash Merchant অথবা United Commercial Bank PLC (OR Nizam Road Branch)-এ ফি জমা দিয়ে নিবন্ধন করুন</span>
      <span><i class="bi bi-chat-dots-fill text-warning me-2"></i>SMS OTP যাচাই ও অনুমোদনের পর স্বয়ংক্রিয় কনফার্মেশন SMS সুবিধা</span>
      <span><i class="bi bi-gem text-warning me-2"></i>ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়ের ৬০ বছর পূর্তি — হীরক জয়ন্তী ও পুনর্মিলনী (১৯৬৬–২০২৬)</span>
      <span><i class="bi bi-calendar-event-fill text-warning me-2"></i>মূল অনুষ্ঠান: <?= e(EVENT_DATE_BN) ?> (উদ্বোধন সকাল ৯:০০টা) | নিবন্ধনের শেষ সময়: <?= e(REG_DEADLINE_BN) ?></span>
    </div>
  </div>

  <!-- ======================================================================
       2. STICKY GLASSMORPHIC BOOTSTRAP 5 NAVBAR
       ====================================================================== -->
  <nav id="mainNavbar" class="navbar navbar-expand-lg sticky-top his-navbar py-2">
    <div class="container">
      <a class="navbar-brand d-flex align-items-center gap-2" href="#top">
        <span class="his-logo-box"><img src="assets/images/history-jubilee-logo.png" alt="ইতিহাস বিভাগ, চবি লোগো"></span>
        <div>
          <div class="fw-bold lh-1" style="font-size:1.18rem; color:#001848;">ইতিহাস বিভাগ, চবি</div>
          <div class="small fw-bold" style="font-size:0.8rem; color:#8b1822;">৬০তম হীরক জয়ন্তী ও পুনর্মিলনী (১৯৬৬–২০২৬)</div>
        </div>
      </a>

      <button class="navbar-toggler border-0 shadow-none" type="button" data-bs-toggle="collapse" data-bs-target="#hisNavMenu">
        <span class="navbar-toggler-icon"></span>
      </button>

      <div class="collapse navbar-collapse" id="hisNavMenu">
        <ul class="navbar-nav mx-auto mb-2 mb-lg-0 gap-lg-1">
          <li class="nav-item"><a class="nav-link active" href="#top">হোম</a></li>
          <li class="nav-item"><a class="nav-link" href="#plansSection">নিবন্ধন ফি</a></li>
          <li class="nav-item"><a class="nav-link" href="#scheduleSection">অনুষ্ঠানক্রম</a></li>
          <li class="nav-item"><a class="nav-link" href="#memoryWallSection">ঐতিহ্য ও স্মৃতির দেয়াল</a></li>
          <li class="nav-item"><a class="nav-link" href="#registerSection">অনলাইন নিবন্ধন</a></li>
          <li class="nav-item"><a class="nav-link" href="#faqSection">জিজ্ঞাসা</a></li>
        </ul>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <button type="button" class="btn btn-outline-primary fw-bold rounded-3 px-3" data-bs-toggle="modal" data-bs-target="#statusLookupModal">
            <i class="bi bi-search me-1"></i>স্ট্যাটাস / পাস
          </button>
          <a href="#registerSection" class="btn btn-his-maroon px-3 py-2">
            <i class="bi bi-pencil-square me-1"></i>নিবন্ধন করুন
          </a>
        </div>
      </div>
    </div>
  </nav>

  <!-- ======================================================================
       3. REGAL HERITAGE HERO + LIVE COUNTDOWN + LIVE REGISTRATION COUNTER
       ====================================================================== -->
  <section id="top" class="hero-section py-5">
    <canvas id="diamondCanvas"></canvas>
    <div class="container hero-content py-2 py-lg-4">
      <div class="row align-items-center g-4 g-lg-5">
        <div class="col-lg-7" data-aos="fade-right">
          <div class="hero-badge mb-3">
            <i class="bi bi-gem text-warning"></i>
            <span data-cms-key="hero_badge"><?= $t('hero_badge', 'ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয় • ১৯৬৬ — ২০২৬ (৬০ বছর পূর্তি)') ?></span>
          </div>
          <h1 class="hero-title mb-3">
            <span class="text-gold-gradient" data-cms-key="hero_title_line1"><?= $t('hero_title_line1', 'হীরক জয়ন্তী ও পুনর্মিলনী ২০২৬') ?></span><br>
            <span data-cms-key="hero_title_line2"><?= $t('hero_title_line2', '৬০ বছরের ইতিহাস, স্মৃতি ও মিলনমেলা') ?></span>
          </h1>
          <p class="hero-subtitle mb-4" data-cms-key="hero_subtitle">
            <?= $t('hero_subtitle', 'ইতিহাস বিভাগের শুরু থেকে ৬০ তম ব্যাচের প্রাক্তন ও বর্তমান শিক্ষার্থী, সম্মানিত শিক্ষক ও কর্মকর্তাবৃন্দকে হীরক জয়ন্তী ও পুনর্মিলনী উৎসবে আন্তরিক স্বাগতম। অনলাইনে নিবন্ধন, SMS OTP যাচাই ও বিকাশ বা ব্যাংক পেমেন্ট সম্পন্ন করে তাৎক্ষণিক কনফার্মেশন পাস সংগ্রহ করুন।') ?>
          </p>

          <!-- Live Animated Total Registrations Counter -->
          <div class="mb-4">
            <div class="live-counter-strip">
              <div class="d-flex align-items-center justify-content-center rounded-circle bg-warning bg-opacity-25 text-warning" style="width:52px;height:52px;">
                <i class="bi bi-people-fill fs-3"></i>
              </div>
              <div>
                <div class="small text-white-50 fw-semibold">মোট নিবন্ধিত অংশগ্রহণকারী (লাইভ)</div>
                <div class="d-flex align-items-baseline gap-2">
                  <span id="liveTotalRegistrations" class="live-counter-num" data-current-val="0"><?= to_bn_digits($stats['total']) ?></span>
                  <span class="small text-warning fw-bold">জন নিবন্ধিত</span>
                </div>
              </div>
              <span id="heroRegStatusBadge" class="badge <?= $timing['is_open'] ? 'bg-success' : 'bg-danger' ?> rounded-pill px-3 py-2 ms-2">
                <?= $timing['is_open'] ? '<i class="bi bi-broadcast me-1"></i>নিবন্ধন চলছে' : '<i class="bi bi-lock-fill me-1"></i>Registration Closed' ?>
              </span>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-3 mb-4">
            <a href="#registerSection" class="btn btn-his-gold btn-lg">
              <i class="bi bi-rocket-takeoff-fill me-2"></i><?= $timing['is_open'] ? 'এখনই নিবন্ধন করুন' : 'নিবন্ধন স্ট্যাটাস দেখুন' ?>
            </a>
            <button type="button" class="btn btn-glass btn-lg" data-bs-toggle="modal" data-bs-target="#statusLookupModal">
              <i class="bi bi-file-earmark-pdf-fill me-2"></i>কনফার্মেশন পাস ও স্ট্যাটাস
            </button>
          </div>

          <div class="d-flex flex-wrap gap-3 small text-white-50">
            <span><i class="bi bi-calendar-check-fill text-warning me-1"></i>মূল অনুষ্ঠান: <?= e(EVENT_DATE_BN) ?></span>
            <span><i class="bi bi-clock-fill text-warning me-1"></i>নিবন্ধন শেষ: <?= e(REG_DEADLINE_BN) ?></span>
            <span><i class="bi bi-bank2 text-warning me-1"></i>bKash Merchant &amp; UCB Bank</span>
          </div>
        </div>

        <div class="col-lg-5" data-aos="fade-left">
          <div class="hero-crest-showcase">
            <div class="hero-crest-aura">
              <img src="assets/images/history-jubilee-logo.png" alt="ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয় — ৬০ হীরক জয়ন্তী ও পুনর্মিলনী" class="hero-crest-img">
            </div>

            <div class="text-center mb-3">
              <div class="fw-bold text-warning fs-5" data-cms-key="countdown_title">
                <?= $timing['is_open'] ? $t('countdown_title', 'নিবন্ধন শেষ হতে বাকি') : 'Registration Closed — নিবন্ধন বন্ধ' ?>
              </div>
              <div class="small text-white-50" data-cms-key="countdown_date">
                মূল অনুষ্ঠান: <?= e(EVENT_DATE_BN) ?> • নিবন্ধন শেষ: <?= e(REG_DEADLINE_BN) ?>
              </div>
            </div>

            <div class="row g-2 w-100 mb-3">
              <div class="col-3"><div class="countdown-box"><div id="cdDays" class="countdown-num">০০</div><div class="countdown-lbl">দিন</div></div></div>
              <div class="col-3"><div class="countdown-box"><div id="cdHours" class="countdown-num">০০</div><div class="countdown-lbl">ঘণ্টা</div></div></div>
              <div class="col-3"><div class="countdown-box"><div id="cdMinutes" class="countdown-num">০০</div><div class="countdown-lbl">মিনিট</div></div></div>
              <div class="col-3"><div class="countdown-box"><div id="cdSeconds" class="countdown-num">০০</div><div class="countdown-lbl">সেকেন্ড</div></div></div>
            </div>

            <div class="w-100 p-2 px-3 rounded-3 bg-white bg-opacity-10 border border-white border-opacity-25 d-flex align-items-center justify-content-between gap-2">
              <div class="small text-white-50">অ্যাডমিন প্যানেল <strong class="text-white">(শুধু অনুমোদিত)</strong></div>
              <a href="admin/login.php" class="btn btn-sm btn-warning fw-bold rounded-3 px-3">Admin Login</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ======================================================================
       4. REGISTRATION FEE CARDS (CLIENT FINAL EDITS APPLIED — Student desc REMOVED!)
       ====================================================================== -->
  <section id="plansSection" class="py-5">
    <div class="container">
      <div class="row g-4">
        <div class="col-lg-4" data-aos="fade-up" data-aos-delay="0">
          <div class="plan-card featured h-100 p-4 d-flex flex-column">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <span class="badge rounded-pill px-3 py-2 text-white" style="background:#00235c;"><?= $t('plan_alumni_badge', 'প্রাক্তন শিক্ষার্থী') ?></span>
              <i class="bi bi-mortarboard-fill fs-3" style="color:#c8962e;"></i>
            </div>
            <h4 class="fw-bold mb-1" style="color:#001848;"><?= $t('plan_alumni_title', 'প্রাক্তন শিক্ষার্থী (Alumni)') ?></h4>
            <p class="text-muted small mb-3"><?= $t('plan_alumni_desc', 'ইতিহাস বিভাগের দেশ ও বিদেশের সকল ব্যাচের প্রাক্তন শিক্ষার্থীদের জন্য') ?></p>
            <div class="plan-price font-en mb-3"><?= $t('plan_alumni_price', '৳ ১,০০০') ?> <span class="fs-6 text-muted fw-normal">/ জন</span></div>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-4 flex-grow-1">
              <li><i class="bi bi-check-circle-fill text-success me-2"></i><?= $t('plan_alumni_b1', 'হীরক জয়ন্তী সুভ্যেনিয়র ব্যাগ') ?></li>
              <li><i class="bi bi-check-circle-fill text-success me-2"></i><?= $t('plan_alumni_b2', 'সকালের নাস্তা, দুপুরের খাবার ও স্ন্যাকস কুপন') ?></li>
              <li><i class="bi bi-check-circle-fill text-success me-2"></i><?= $t('plan_alumni_b3', 'আনন্দ র‍্যালি, স্মৃতিচারণ ও সাংস্কৃতিক সন্ধ্যা এন্ট্রি') ?></li>
            </ul>
            <button type="button" class="btn btn-his-royal w-100 py-2" data-select-plan="alumni">অ্যালামনাই হিসেবে নিবন্ধন করুন <i class="bi bi-arrow-right ms-1"></i></button>
          </div>
        </div>

        <div class="col-lg-4" data-aos="fade-up" data-aos-delay="90">
          <div class="plan-card h-100 p-4 d-flex flex-column">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <span class="badge bg-success rounded-pill px-3 py-2"><?= $t('plan_student_badge', 'বর্তমান শিক্ষার্থী') ?></span>
              <i class="bi bi-backpack2-fill fs-3 text-success"></i>
            </div>
            <h4 class="fw-bold mb-3" style="color:#001848;"><?= $t('plan_student_title', 'বর্তমান শিক্ষার্থী (Current Students)') ?></h4>
            <div class="plan-price font-en mb-3"><?= $t('plan_student_price', '৳ 500') ?> <span class="fs-6 text-muted fw-normal">/ জন</span></div>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-4 flex-grow-1">
              <li><i class="bi bi-check-circle-fill text-success me-2"></i><?= $t('plan_student_b1', 'সকালের নাস্তা ও দুপুরের খাবার কুপন') ?></li>
              <li><i class="bi bi-check-circle-fill text-success me-2"></i><?= $t('plan_student_b2', 'আনন্দ র‍্যালি ও কনসার্ট প্রবেশাধিকার') ?></li>
            </ul>
            <button type="button" class="btn btn-outline-primary fw-bold w-100 py-2 rounded-3" data-select-plan="student">শিক্ষার্থী হিসেবে নিবন্ধন করুন <i class="bi bi-arrow-right ms-1"></i></button>
          </div>
        </div>

        <div class="col-lg-4" data-aos="fade-up" data-aos-delay="180">
          <div class="plan-card h-100 p-4 d-flex flex-column">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <span class="badge rounded-pill px-3 py-2 text-white" style="background:#8b1822;"><?= $t('plan_faculty_badge', 'সম্মানিত সদস্য') ?></span>
              <i class="bi bi-award-fill fs-3" style="color:#8b1822;"></i>
            </div>
            <h4 class="fw-bold mb-1" style="color:#001848;"><?= $t('plan_faculty_title', 'শিক্ষক ও কর্মকর্তা (Faculty)') ?></h4>
            <p class="text-muted small mb-3"><?= $t('plan_faculty_desc', 'ইতিহাস বিভাগের সম্মানিত শিক্ষকমণ্ডলী ও কর্মকর্তাবৃন্দের জন্য') ?></p>
            <div class="plan-price font-en mb-3"><?= $t('plan_faculty_price', '৳ 1,000') ?> <span class="fs-6 text-muted fw-normal">/ জন</span></div>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-4 flex-grow-1">
              <li><i class="bi bi-check-circle-fill text-success me-2"></i><?= $t('plan_faculty_b1', 'নাস্তা ও দুপুরের খাবার কুপন') ?></li>
              <li><i class="bi bi-check-circle-fill text-success me-2"></i><?= $t('plan_faculty_b2', 'আলোচনা সভা ও সাংস্কৃতিক অনুষ্ঠান সংরক্ষিত আসন') ?></li>
            </ul>
            <button type="button" class="btn btn-outline-primary fw-bold w-100 py-2 rounded-3" data-select-plan="faculty">শিক্ষক/কর্মকর্তা নিবন্ধন <i class="bi bi-arrow-right ms-1"></i></button>
          </div>
        </div>
      </div>

      <div class="mt-4 p-3 p-md-4 rounded-4 bg-white border shadow-sm d-flex flex-wrap align-items-center justify-content-between gap-3" data-aos="fade-up">
        <div class="d-flex align-items-center gap-3">
          <span class="d-inline-flex align-items-center justify-content-center rounded-3 text-warning" style="width:48px;height:48px;background:#001848;"><i class="bi bi-hearts fs-4"></i></span>
          <div>
            <h5 class="fw-bold mb-0" style="color:#001848;">পরিবার নিয়ে অংশগ্রহণের ফি</h5>
            <div class="small text-secondary">নিবন্ধন ফর্মে আপনার স্পাউস ও সন্তানদের তথ্য সহজেই যুক্ত করতে পারবেন</div>
          </div>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <span class="badge rounded-pill fs-6 px-3 py-2 text-white" style="background:#003974;">স্পাউস: ৳ ১,০০০</span>
          <span class="badge rounded-pill fs-6 px-3 py-2 text-white" style="background:#8b1822;">সন্তান (প্রতিজন): ৳ ৫০০</span>
        </div>
      </div>
    </div>
  </section>

  <!-- ======================================================================
       5. EVENT SCHEDULE (EXACT CLIENT REVISED TIMES & RALLY ROUTE)
       ====================================================================== -->
  <section id="scheduleSection" class="py-5 bg-white border-top border-bottom">
    <div class="container">
      <div class="text-center mb-5" data-aos="fade-up">
        <span class="section-kicker mb-2"><i class="bi bi-calendar2-week-fill"></i> অনুষ্ঠানক্রম</span>
        <h2 class="section-title mb-2"><?= $t('schedule_title', 'হীরক জয়ন্তী ও পুনর্মিলনী অনুষ্ঠানক্রম') ?></h2>
        <p class="text-secondary fs-5"><?= e(EVENT_DATE_BN) ?> • দিনব্যাপী বর্ণাঢ্য আয়োজন</p>
      </div>

      <div class="row g-4">
        <div class="col-md-6 col-lg-4" data-aos="fade-up">
          <div class="schedule-item h-100 d-flex gap-3 align-items-start">
            <div class="schedule-num" style="background:linear-gradient(135deg,#001848,#003974);">০১</div>
            <div>
              <span class="badge bg-primary-subtle text-primary mb-1"><?= $t('sch_1_time', 'সকাল ৯:০০টা') ?></span>
              <h5 class="fw-bold mb-1"><?= $t('sch_1_title', 'শুভ উদ্বোধন') ?></h5>
              <p class="text-secondary mb-0"><?= $t('sch_1_desc', 'বেলুন ও পায়রা উড়িয়ে এবং জাতীয় সংগীত পরিবেশনের মাধ্যমে হীরক জয়ন্তীর আনুষ্ঠানিক উদ্বোধন।') ?></p>
            </div>
          </div>
        </div>
        <div class="col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="60">
          <div class="schedule-item h-100 d-flex gap-3 align-items-start">
            <div class="schedule-num" style="background:linear-gradient(135deg,#004890,#0ea5e9);">০২</div>
            <div>
              <span class="badge bg-info-subtle text-info-emphasis mb-1"><?= $t('sch_2_time', 'উদ্বোধন পরবর্তী') ?></span>
              <h5 class="fw-bold mb-1"><?= $t('sch_2_title', 'আনন্দ র‍্যালি') ?></h5>
              <p class="text-secondary mb-0"><?= $t('sch_2_desc', 'অনুষ্ঠানস্থল হতে শহীদ মিনার হয়ে জারুলতলা, আর্টস ফ্যাকাল্টি হয়ে আবার ভেন্যুতে।') ?></p>
            </div>
          </div>
        </div>
        <div class="col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="120">
          <div class="schedule-item h-100 d-flex gap-3 align-items-start">
            <div class="schedule-num" style="background:linear-gradient(135deg,#c8962e,#946812);">০৩</div>
            <div>
              <span class="badge bg-warning-subtle text-warning-emphasis mb-1"><?= $t('sch_3_time', 'সকাল ১০:০০টা') ?></span>
              <h5 class="fw-bold mb-1"><?= $t('sch_3_title', 'কেক কাটা') ?></h5>
              <p class="text-secondary mb-0"><?= $t('sch_3_desc', 'অনুষ্ঠানস্থলে ইতিহাস বিভাগের ৬০ বছর পূর্তি উপলক্ষে বিশেষ হীরক জয়ন্তী কেক কাটা উৎসব।') ?></p>
            </div>
          </div>
        </div>
        <div class="col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="180">
          <div class="schedule-item h-100 d-flex gap-3 align-items-start">
            <div class="schedule-num" style="background:linear-gradient(135deg,#002c6a,#005ca9);">০৪</div>
            <div>
              <span class="badge bg-primary-subtle text-primary mb-1"><?= $t('sch_4_time', 'সকাল ১১:০০টা – দুপুর ১২:৩০টা') ?></span>
              <h5 class="fw-bold mb-1"><?= $t('sch_4_title', 'আলোচনা সভা') ?></h5>
              <p class="text-secondary mb-0"><?= $t('sch_4_desc', 'বিশিষ্ট ইতিহাসবিদ, শিক্ষকমণ্ডলী ও প্রাক্তন শিক্ষার্থীদের অংশগ্রহণে মূল আলোচনা সভা।') ?></p>
            </div>
          </div>
        </div>
        <div class="col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="240">
          <div class="schedule-item h-100 d-flex gap-3 align-items-start">
            <div class="schedule-num" style="background:linear-gradient(135deg,#8b1822,#b01e2b);">০৫</div>
            <div>
              <span class="badge bg-danger-subtle text-danger mb-1"><?= $t('sch_5_time', 'দুপুর ১২:৩০টা – দুপুর ২:০০টা') ?></span>
              <h5 class="fw-bold mb-1"><?= $t('sch_5_title', 'স্মৃতিচারণ') ?></h5>
              <p class="text-secondary mb-0"><?= $t('sch_5_desc', '১ম থেকে ৬৩তম ব্যাচের শিক্ষার্থীদের শাটল ট্রেন, হল ও ইতিহাস বিভাগের আবেগঘন স্মৃতিচারণ।') ?></p>
            </div>
          </div>
        </div>
        <div class="col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="300">
          <div class="schedule-item h-100 d-flex gap-3 align-items-start">
            <div class="schedule-num" style="background:linear-gradient(135deg,#001033,#8b1822);">০৬</div>
            <div>
              <span class="badge bg-danger-subtle text-danger mb-1"><?= $t('sch_6_time', 'বিকাল ৪:০০টা') ?></span>
              <h5 class="fw-bold mb-1"><?= $t('sch_6_title', 'সাংস্কৃতিক অনুষ্ঠান') ?></h5>
              <p class="text-secondary mb-0"><?= $t('sch_6_desc', 'কেন্দ্রীয় খেলার মাঠ, চট্টগ্রাম বিশ্ববিদ্যালয়ে জমকালো লাইভ কনসার্ট ও সাংস্কৃতিক সন্ধ্যা।') ?></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ======================================================================
       6. FOUNDING HERITAGE (ONLY THIS CARD — OTHER 3 REMOVED PER CLIENT!)
          + MEMORY WALL ("১৯৬৬ থেকে ২০২৬ — আমাদের ৬০ বছরের গল্প")
       ====================================================================== -->
  <section id="memoryWallSection" class="memory-wall-section py-5">
    <div class="container">
      <div class="text-center mb-4" data-aos="fade-up">
        <span class="hero-badge mb-2"><i class="bi bi-book-half text-warning"></i> <span>১৯৬৬ — ২০২৬ • প্রতিষ্ঠার ঐতিহ্য ও স্মৃতির দেয়াল</span></span>
        <h2 class="fw-bold text-gold-gradient mb-2" style="font-size:clamp(1.85rem,3.4vw,2.85rem);">১৯৬৬ থেকে ২০২৬ — আমাদের ৬০ বছরের গল্প</h2>
        <p class="fs-5 text-white-50 mb-0">ইতিহাস বিভাগের প্রতিষ্ঠা ও ঐতিহ্য এবং স্মৃতির দেয়ালে পুরনো ছবি সংযুক্তি</p>
      </div>

      <!-- ONLY Featured Heritage Card (Shuttle Train, Arts Faculty & Jubilee default cards REMOVED as instructed!) -->
      <div class="heritage-feature-card mb-5" data-aos="fade-up">
        <div class="row g-0 align-items-center">
          <div class="col-lg-4 text-center p-4" style="background:radial-gradient(circle, rgba(242,210,114,0.16), transparent 70%);">
            <img src="assets/images/memory-wall/memory-1966.svg" alt="ইতিহাস বিভাগের প্রতিষ্ঠা ও ঐতিহ্য" class="img-fluid rounded-4 border border-warning border-opacity-50 shadow-lg mb-3" style="max-height:220px;">
            <div><span class="badge bg-warning text-dark rounded-pill px-3 py-2 fw-bold">প্রতিষ্ঠাকাল: ১৮ নভেম্বর ১৯৬৬</span></div>
          </div>
          <div class="col-lg-8 p-4 p-lg-5">
            <div class="small text-warning fw-bold mb-1"><i class="bi bi-award-fill me-1"></i>চট্টগ্রাম বিশ্ববিদ্যালয়ের ৪টি প্রতিষ্ঠাতা বিভাগের অন্যতম</div>
            <h3 class="fw-bold text-white mb-3">ইতিহাস বিভাগের প্রতিষ্ঠা ও গৌরবময় ঐতিহ্য</h3>
            <p class="text-white-50 mb-3" style="font-size:1.04rem; line-height:1.75;">
              ১৯৬৬ সালের ১৮ নভেম্বর চট্টগ্রাম বিশ্ববিদ্যালয় আনুষ্ঠানিকভাবে উদ্বোধনের সময় যে চারটি বিভাগ (বাংলা, ইংরেজি, <strong class="text-warning">ইতিহাস</strong> ও অর্থনীতি) নিয়ে কলা অনুষদের যাত্রা শুরু হয়েছিল, ইতিহাস বিভাগ তার অন্যতম। প্রখ্যাত ইতিহাসবিদ ও প্রথম উপাচার্য <strong class="text-white">অধ্যাপক ড. এ. আর. মল্লিক</strong>-এর দূরদর্শী নেতৃত্বে এবং প্রতিষ্ঠাতা বিভাগীয় প্রধান ও রিডার <strong class="text-white">অধ্যাপক ড. আবদুল করিম</strong> ও সিনিয়র লেকচারার <strong class="text-white">ড. জাকিউদ্দিন আহমেদ</strong>-এর হাত ধরে ২৮ নভেম্বর ১৯৬৬ সালে এম.এ. প্রথম পর্বের ক্লাসের মাধ্যমে বিভাগের একাডেমিক পথচলা শুরু হয়।
            </p>
            <div class="row g-2 mb-4">
              <div class="col-md-4"><div class="heritage-milestone"><div class="small text-warning fw-bold">১৮ ও ২৮ নভেম্বর ১৯৬৬</div><div class="small text-white-50">প্রতিষ্ঠা ও প্রথম ক্লাস শুরু</div></div></div>
              <div class="col-md-4"><div class="heritage-milestone"><div class="small text-warning fw-bold">মহান মুক্তিযুদ্ধ ১৯৭১</div><div class="small text-white-50">শহীদ আব্দুর রব ও শহীদ ফরহাদ-উদ-দৌলার আত্মত্যাগ</div></div></div>
              <div class="col-md-4"><div class="heritage-milestone"><div class="small text-warning fw-bold">৬০ বছরের পথচলা</div><div class="small text-white-50">শুরু থেকে ৬০+ ব্যাচের জ্ঞান, গবেষণা ও নেতৃত্ব</div></div></div>
            </div>
            <button type="button" class="btn btn-his-gold px-4 py-2" data-bs-toggle="modal" data-bs-target="#heritageStoryModal">
              <i class="bi bi-journal-richtext me-2"></i>প্রতিষ্ঠার বিস্তারিত ইতিহাস পড়ুন
            </button>
          </div>
        </div>
      </div>

      <!-- User Uploaded Memory Wall (Max 10 Photos) -->
      <div id="memoryUploadBox" class="memory-upload-box mb-4" data-aos="fade-up">
        <div class="fw-bold text-warning mb-2"><i class="bi bi-camera-fill me-2"></i>স্মৃতির দেয়ালে পুরনো ছবি সংযুক্ত করুন (সর্বোচ্চ ১০টি ছবি)</div>
        <div class="row g-3 align-items-end">
          <div class="col-md-3"><label class="form-label text-warning small mb-1">আপনার নাম</label><input type="text" id="memoryAuthorInput" class="form-control form-control-sm" placeholder="যেমন: মো. কামরুল ইসলাম"></div>
          <div class="col-md-3">
            <label class="form-label text-warning small mb-1">ব্যাচ নির্বাচন করুন</label>
            <select id="memoryBatchSelect" class="form-select form-select-sm">
              <option value="ইতিহাস বিভাগ">ব্যাচ নির্বাচন করুন...</option>
              <?php for ($b = 1; $b <= TOTAL_BATCHES; $b++): ?><option value="<?= e(get_bn_batch_label($b)) ?>"><?= e(get_bn_batch_label($b)) ?></option><?php endfor; ?>
            </select>
          </div>
          <div class="col-md-4"><label class="form-label text-warning small mb-1">ছবির গল্প / ক্যাপশন</label><input type="text" id="memoryCaptionInput" class="form-control form-control-sm" placeholder="যেমন: ১৯৯৮ সালের ইতিহাস বিভাগের স্মৃতি"></div>
          <div class="col-md-2">
            <input type="file" id="memoryFilesInput" accept="image/jpeg,image/png,image/webp" multiple class="d-none">
            <label for="memoryFilesInput" class="btn btn-his-gold w-100 py-2 text-center" style="cursor:pointer; font-size:0.95rem;"><i class="bi bi-cloud-arrow-up-fill me-1"></i>ছবি যুক্ত করুন</label>
          </div>
        </div>
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-2 border-top border-white border-opacity-10">
          <div class="small text-white-50"><i class="bi bi-info-circle text-warning me-1"></i>আপলোডকৃত ছবিগুলো MySQL ডাটাবেসে সংরক্ষিত হয়ে সবার সামনে প্রদর্শিত হবে।</div>
          <div class="d-flex align-items-center gap-2" style="min-width:220px;">
            <div class="progress flex-grow-1" style="height:8px; background:rgba(255,255,255,0.18);"><div id="memoryProgressBar" class="progress-bar bg-warning" style="width:0%;"></div></div>
            <span id="memoryCountLabel" class="badge bg-warning text-dark rounded-pill">০ / ১০টি ছবি সংযুক্ত</span>
          </div>
        </div>
      </div>

      <div id="memoryWallGrid" class="row g-4"></div>
    </div>
  </section>

  <!-- ======================================================================
       7. REGISTRATION FORM — SMS OTP + bKash MERCHANT + UCB BANK ACCOUNT
       ====================================================================== -->
  <section id="registerSection" class="py-5 bg-white">
    <div class="container">
      <div class="text-center mb-5" data-aos="fade-up">
        <span class="section-kicker mb-2"><i class="bi bi-person-plus-fill"></i> অনলাইন নিবন্ধন ও পেমেন্ট</span>
        <h2 class="section-title mb-2"><?= $t('reg_title', 'অনলাইন নিবন্ধন ফর্ম — ইতিহাস বিভাগ') ?></h2>
        <p class="text-secondary fs-5"><?= $t('reg_subtitle', 'তথ্য ও ছবি দিন ➔ SMS OTP যাচাই ➔ বিকাশ মার্চেন্ট বা UCB ব্যাংকে পেমেন্ট ➔ কনফার্মেশন পাস') ?></p>
      </div>

      <div class="premium-card p-3 p-md-5 mx-auto" style="max-width: 1080px;" data-aos="fade-up">

        <!-- Auto-Close Banner -->
        <div id="regClosedContainer" class="reg-closed-box <?= $timing['is_open'] ? 'd-none' : '' ?>">
          <div class="d-inline-flex align-items-center justify-content-center rounded-circle bg-danger bg-opacity-10 text-danger mb-3" style="width:82px;height:82px;"><i class="bi bi-calendar-x-fill" style="font-size:2.7rem;"></i></div>
          <h2 class="fw-bold text-danger mb-2">Registration Closed</h2>
          <p class="fs-5 text-dark mb-3">হীরক জয়ন্তী ও পুনর্মিলনীর (<?= e(EVENT_DATE_BN) ?>) অনলাইন নিবন্ধনের নির্ধারিত সময়সীমা <strong><?= e(REG_DEADLINE_BN) ?> (Asia/Dhaka)</strong> শেষ হয়ে গেছে।</p>
          <button type="button" class="btn btn-his-royal btn-lg px-4" data-bs-toggle="modal" data-bs-target="#statusLookupModal"><i class="bi bi-search me-2"></i>নিবন্ধন স্ট্যাটাস ও পাস দেখুন</button>
        </div>

        <!-- Active Form -->
        <div id="regOpenContainer" class="<?= $timing['is_open'] ? '' : 'd-none' ?>">
          <form id="manualRegForm" enctype="multipart/form-data" novalidate>
            <input type="hidden" name="csrf_token" value="<?= e($token) ?>">
            <input type="hidden" name="payment_method" id="paymentMethodInput" value="bKash">
            <input type="hidden" name="otp_verified_token" id="otpVerifiedTokenInput" value="">

            <div class="row g-4">
              <div class="col-lg-8">
                <h5 class="fw-bold mb-3 pb-2 border-bottom" style="color:#001848;"><i class="bi bi-person-lines-fill text-primary me-2"></i>১. অংশগ্রহণকারীর তথ্য ও মোবাইল SMS OTP যাচাই</h5>
                <div class="row g-3 mb-4">
                  <div class="col-md-6"><label for="regNameBn" class="form-label">পূর্ণ নাম (বাংলায়) <span class="text-danger">*</span></label><input type="text" id="regNameBn" name="full_name_bn" class="form-control" placeholder="যেমন: রাসেল কান্তি রনি" required></div>
                  <div class="col-md-6"><label for="regNameEn" class="form-label">Full Name (English) <span class="text-danger">*</span></label><input type="text" id="regNameEn" name="full_name_en" class="form-control font-en" placeholder="e.g. Rasel Kanti Rony" required></div>

                  <!-- Phone + Inline SMS OTP Verification -->
                  <div class="col-md-7">
                    <label for="regMobile" class="form-label">ফোন নাম্বার (SMS OTP যাচাই বাধ্যতামূলক) <span class="text-danger">*</span></label>
                    <div class="input-group">
                      <span class="input-group-text fw-bold bg-light font-en">+88</span>
                      <input type="tel" id="regMobile" name="phone" class="form-control font-en" placeholder="017XXXXXXXX" maxlength="11" required>
                      <button type="button" id="sendOtpBtn" class="btn btn-his-royal px-3"><i class="bi bi-chat-dots-fill me-1"></i>OTP পাঠান</button>
                    </div>
                    <div id="otpVerifiedBadge" class="d-none mt-2">
                      <span class="badge bg-success rounded-pill px-3 py-2"><i class="bi bi-patch-check-fill me-1"></i>মোবাইল নাম্বার SMS OTP দ্বারা যাচাইকৃত</span>
                    </div>
                    <div id="otpVerifyInlineWrap" class="d-none mt-2 p-2 rounded-3 bg-light border border-primary">
                      <div class="small fw-bold text-primary mb-1">SMS-এ প্রাপ্ত ৬ ডিজিটের OTP কোড বসান:</div>
                      <div class="input-group input-group-sm">
                        <input type="text" id="regOtpCodeInput" class="form-control font-en fw-bold text-center" maxlength="6" placeholder="6-digit OTP" inputmode="numeric">
                        <button type="button" id="verifyOtpInlineBtn" class="btn btn-success fw-bold px-3"><i class="bi bi-check2-circle me-1"></i>যাচাই করুন</button>
                      </div>
                    </div>
                  </div>

                  <div class="col-md-5"><label for="regEmail" class="form-label">ইমেইল ঠিকানা <span class="text-danger">*</span></label><input type="email" id="regEmail" name="email" class="form-control font-en" placeholder="name@example.com" required></div>

                  <div class="col-md-6">
                    <label for="regCategory" class="form-label">অংশগ্রহণকারীর ক্যাটাগরি <span class="text-danger">*</span></label>
                    <select id="regCategory" name="category" class="form-select" required>
                      <option value="alumni">প্রাক্তন শিক্ষার্থী (Alumni) — ৳ ১,০০০</option>
                      <option value="student">বর্তমান শিক্ষার্থী (Current Students) — ৳ ৫০০</option>
                      <option value="faculty">শিক্ষক ও কর্মকর্তা (Faculty) — ৳ ১,০০০</option>
                    </select>
                  </div>
                  <div class="col-md-6">
                    <label for="regBatch" class="form-label">শিক্ষাবর্ষ / ব্যাচ (১ম থেকে ৬৩তম) <span class="text-danger">*</span></label>
                    <select id="regBatch" name="batch" class="form-select" required>
                      <option value="">ব্যাচ নির্বাচন করুন (১ম — ৬৩তম)...</option>
                      <?php for ($b = 1; $b <= TOTAL_BATCHES; $b++): ?><option value="<?= e(get_bn_batch_label($b)) ?>"><?= e(get_bn_batch_label($b)) ?></option><?php endfor; ?>
                    </select>
                  </div>

                  <div class="col-md-6">
                    <label for="regHall" class="form-label">আবাসিক হল <span class="text-danger">*</span></label>
                    <select id="regHall" name="hall" class="form-select" required>
                      <option value="">আবাসিক হল নির্বাচন করুন...</option>
                      <?php foreach (CU_HALLS as $h): ?><option value="<?= e($h) ?>"><?= e($h) ?></option><?php endforeach; ?>
                    </select>
                  </div>
                  <div class="col-md-3">
                    <label for="regBlood" class="form-label">রক্তের গ্রুপ</label>
                    <select id="regBlood" name="blood_group" class="form-select font-en"><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option selected>O+</option><option>O-</option><option>AB+</option><option>AB-</option></select>
                  </div>
                  <div class="col-md-3">
                    <label for="regTshirt" class="form-label">টি-শার্ট সাইজ <span class="text-danger">*</span></label>
                    <select id="regTshirt" name="tshirt_size" class="form-select font-en" required><option value="S">S</option><option value="M">M</option><option value="L" selected>L</option><option value="XL">XL</option><option value="XXL">XXL</option></select>
                  </div>

                  <div class="col-md-6"><label for="regWorkplace" class="form-label">বর্তমান কর্মস্থল <span class="text-danger">*</span></label><input type="text" id="regWorkplace" name="workplace" class="form-control" placeholder="যেমন: চট্টগ্রাম বিশ্ববিদ্যালয় / বাংলাদেশ ব্যাংক" required></div>
                  <div class="col-md-6"><label for="regOccupation" class="form-label">বর্তমান পেশা / পদবি</label><input type="text" id="regOccupation" name="occupation" class="form-control" placeholder="যেমন: অধ্যাপক / ব্যাংকার / উদ্যোক্তা"></div>

                  <div class="col-md-6">
                    <label for="regSpouseSelect" class="form-label">স্পাউস (৳ ১,০০০)</label>
                    <select id="regSpouseSelect" name="has_spouse" class="form-select"><option value="0" selected>স্পাউস যুক্ত করবেন না (৳ ০)</option><option value="1">হ্যাঁ, স্পাউস যুক্ত করবেন (+৳ ১,০০০)</option></select>
                  </div>
                  <div class="col-md-6">
                    <label for="regChildrenCount" class="form-label">সন্তান সংখ্যা (প্রতিজন ৳ ৫০০)</label>
                    <select id="regChildrenCount" name="children_count" class="form-select"><option value="0" selected>সন্তান নেই (০)</option><option value="1">১ জন সন্তান (+৳ ৫০০)</option><option value="2">২ জন সন্তান (+৳ ১,০০০)</option><option value="3">৩ জন সন্তান (+৳ ১,৫০০)</option><option value="4">৪ জন সন্তান (+৳ ২,০০০)</option><option value="5">৫ জন সন্তান (+৳ ২,৫০০)</option></select>
                  </div>
                  <div class="col-12 d-none" id="spouseNameWrapper"><label for="regSpouseName" class="form-label">স্পাউসের পূর্ণ নাম <span class="text-danger">*</span></label><input type="text" id="regSpouseName" name="spouse_name" class="form-control" placeholder="স্পাউসের পূর্ণ নাম লিখুন"></div>
                  <div class="col-12" id="childrenNamesContainer"></div>
                </div>

                <!-- 2. MANUAL PAYMENT: bKash Merchant & UCB Bank Account -->
                <h5 class="fw-bold mb-3 pb-2 border-bottom" style="color:#8b1822;">
                  <i class="bi bi-wallet2 me-2"></i>২. পেমেন্ট তথ্য (bKash Merchant অথবা UCB ব্যাংক অ্যাকাউন্ট)
                </h5>

                <div class="row g-3 mb-3">
                  <div class="col-6">
                    <div class="manual-pay-card active" data-method="bKash">
                      <div class="fw-bold fs-5" style="color:#e2136e;"><i class="bi bi-phone-fill me-1"></i>bKash Merchant</div>
                      <div class="small text-muted">বিকাশ Make Payment</div>
                    </div>
                  </div>
                  <div class="col-6">
                    <div class="manual-pay-card" data-method="Bank">
                      <div class="fw-bold fs-5" style="color:#003974;"><i class="bi bi-bank2 me-1"></i>UCB Bank Account</div>
                      <div class="small text-muted">OR Nizam Road Branch</div>
                    </div>
                  </div>
                </div>

                <div class="manual-account-box mb-3">
                  <div class="small fw-bold text-primary mb-1">
                    প্রথমে মোট <span id="manualPayAmountHint" class="text-danger fs-6 font-en">৳ 1,000</span> নিচের অ্যাকাউন্টে জমা দিয়ে তথ্য দিন:
                  </div>
                  <div id="manualAccountDetailsBox"></div>
                </div>

                <div class="row g-3">
                  <div class="col-md-6">
                    <label id="senderNumberLabel" for="regSenderNumber" class="form-label">যে bKash নাম্বার থেকে পেমেন্ট করেছেন (Sender Number) <span class="text-danger">*</span></label>
                    <input type="text" id="regSenderNumber" name="sender_number" class="form-control font-en" placeholder="017XXXXXXXX বা ব্যাংক অ্যাকাউন্ট" required>
                  </div>
                  <div class="col-md-6">
                    <label id="trxIdLabel" for="regTrxId" class="form-label">বিকাশ ট্রানজেকশন আইডি (bKash TrxID) <span class="text-danger">*</span></label>
                    <input type="text" id="regTrxId" name="trx_id" class="form-control font-en text-uppercase" placeholder="যেমন: BKH9X4M2Q8 বা Slip No" required>
                  </div>

                  <div class="col-12">
                    <label class="form-label">পেমেন্ট রিসিট / স্ক্রিনশট আপলোড <span class="text-danger">*</span></label>
                    <div id="regReceiptDropzone" class="receipt-dropzone d-flex flex-wrap align-items-center justify-content-between gap-2">
                      <input type="file" id="regReceiptInput" name="receipt" accept="image/jpeg,image/png,image/webp,application/pdf" class="d-none">
                      <div class="d-flex align-items-center gap-2">
                        <i class="bi bi-receipt-cutoff fs-2 text-primary"></i>
                        <div><div class="fw-bold small text-dark">বিকাশ পেমেন্ট স্ক্রিনশট অথবা UCB ব্যাংক ডিপোজিট স্লিপ আপলোড করুন</div><div class="text-muted" style="font-size:0.8rem;">JPG, PNG, WebP অথবা PDF (সর্বোচ্চ ৫ MB)</div></div>
                      </div>
                      <span class="btn btn-sm btn-outline-primary fw-bold rounded-3">ফাইল নির্বাচন করুন</span>
                    </div>
                    <div id="regReceiptError" class="small text-danger fw-bold mt-1 d-none"><i class="bi bi-exclamation-circle-fill me-1"></i>পেমেন্ট রিসিট আপলোড করা বাধ্যতামূলক!</div>
                    <div id="regReceiptPreviewWrap" class="mt-2 d-none"></div>
                  </div>
                </div>
              </div>

              <!-- Right Column: Photo, CV & Live Fee Summary -->
              <div class="col-lg-4 d-flex flex-column gap-3">
                <div class="photo-dropzone" id="regPhotoDropzone">
                  <input type="file" id="regPhotoInput" name="photo" accept="image/jpeg,image/png,image/webp" class="d-none">
                  <div class="d-flex justify-content-center mb-2"><span class="badge bg-danger rounded-pill px-3 py-1">পাসপোর্ট ছবি বাধ্যতামূলক *</span></div>
                  <div class="passport-preview-box mb-3">
                    <img id="regPhotoPreview" src="" alt="Passport Preview" class="d-none">
                    <div id="regPhotoPlaceholder" class="text-center p-2"><i class="bi bi-person-bounding-box fs-1 text-secondary d-block mb-1"></i><small class="fw-bold">পাসপোর্ট ছবি</small></div>
                  </div>
                  <div class="fw-bold text-primary mb-1"><i class="bi bi-camera-fill me-1"></i>আপনার ছবি আপলোড করুন</div>
                  <div class="small text-muted">JPG / PNG / WebP (সর্বোচ্চ ৫ MB)</div>
                  <div id="regPhotoError" class="small text-danger fw-bold mt-2 d-none"><i class="bi bi-exclamation-circle-fill me-1"></i>আগে পাসপোর্ট ছবি যুক্ত করুন!</div>
                </div>

                <div>
                  <label class="form-label small mb-1">জীবনবৃত্তান্ত / সিভি আপলোড (ঐচ্ছিক)</label>
                  <div id="regCvDropzone" class="cv-dropzone d-flex align-items-center justify-content-between gap-2">
                    <input type="file" id="regCvInput" name="cv_file" accept=".pdf,.doc,.docx,image/*" class="d-none">
                    <div class="d-flex align-items-center gap-2"><i class="bi bi-file-earmark-person-fill fs-3" style="color:#8b1822;"></i><div><div class="fw-bold small text-dark">সিভি সংযুক্ত করুন</div><div class="text-muted" style="font-size:0.75rem;">PDF, DOC, DOCX (সর্বোচ্চ ৫ MB)</div></div></div>
                    <span class="badge bg-danger-subtle text-danger rounded-pill px-2 py-1">ব্রাউজ</span>
                  </div>
                  <div id="regCvSelectedWrap" class="d-none mt-2 p-2 rounded-3 bg-success-subtle border border-success d-flex align-items-center justify-content-between gap-2">
                    <span class="small fw-bold text-success text-truncate"><i class="bi bi-check-circle-fill me-1"></i><span id="regCvFileName"></span></span>
                    <button type="button" id="removeCvBtn" class="btn btn-sm btn-outline-danger py-0 px-2">মুছুন</button>
                  </div>
                </div>

                <div class="p-3 rounded-4 text-white" style="background:linear-gradient(135deg,#001848,#003974);">
                  <div class="small text-warning fw-bold mb-2"><i class="bi bi-calculator-fill me-1"></i>মোট নিবন্ধন ফি হিসাব</div>
                  <div class="d-flex justify-content-between small mb-1"><span>মূল নিবন্ধন ফি:</span><strong id="feeSummaryBase" class="font-en">৳ 1,000</strong></div>
                  <div class="d-flex justify-content-between small mb-1"><span>স্পাউস ফি:</span><strong id="feeSummarySpouse" class="font-en">৳ 0</strong></div>
                  <div class="d-flex justify-content-between small mb-2"><span>সন্তান ফি:</span><strong id="feeSummaryChildren" class="font-en">0 জন × ৳ 500 = ৳ 0</strong></div>
                  <div class="border-top border-white border-opacity-25 pt-2 d-flex justify-content-between align-items-center">
                    <span class="fw-bold">সর্বমোট পরিশোধযোগ্য:</span>
                    <span id="feeSummaryTotal" class="fs-4 fw-bold text-warning font-en">৳ 1,000</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4 pt-3 border-top">
              <div class="small text-secondary"><i class="bi bi-shield-check text-success me-1"></i>সাবমিট করার সাথে সাথে SMS নোটিফিকেশন ও কনফার্মেশন পাস তৈরি হবে।</div>
              <button type="submit" id="regSubmitBtn" class="btn btn-his-gold btn-lg px-5"><i class="bi bi-check-circle-fill me-2"></i>নিবন্ধন ও পেমেন্ট তথ্য জমা দিন</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </section>

  <!-- ======================================================================
       8. PARTICIPANT STATUS & A4 CONFIRMATION PASS / RECEIPT
       ====================================================================== -->
  <section id="alumniDashboardSection" class="py-5 d-none" style="background:#eef2f6;">
    <div class="container">
      <div class="dashboard-hero mb-4 shadow-lg">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div class="d-flex align-items-center gap-3">
            <img id="dashUserAvatar" src="assets/images/history-jubilee-logo.png" alt="Avatar" class="rounded-4 border border-3 border-warning bg-white" style="width:72px;height:86px;object-fit:cover;">
            <div>
              <div id="dashStatusBadgeWrap" class="mb-1"></div>
              <h3 id="dashUserName" class="fw-bold mb-0">অংশগ্রহণকারীর নাম</h3>
              <div id="dashUserSub" class="text-white-50 small">ইতিহাস বিভাগ • ব্যাচ • আইডি</div>
            </div>
          </div>
          <span id="dashTrxBadge" class="badge bg-white text-dark px-3 py-2 rounded-3 font-en fs-6">PAID</span>
        </div>
      </div>

      <ul class="nav nav-pills gap-2 mb-4 bg-white p-2 rounded-4 shadow-sm d-inline-flex flex-wrap" role="tablist">
        <li class="nav-item"><button class="nav-link active fw-bold rounded-3 px-4" data-bs-toggle="pill" data-bs-target="#paneAdmitCard" type="button"><i class="bi bi-person-vcard-fill me-1"></i>কনফার্মেশন পাস (A4)</button></li>
        <li class="nav-item"><button class="nav-link fw-bold rounded-3 px-4" data-bs-toggle="pill" data-bs-target="#paneMoneyReceipt" type="button"><i class="bi bi-receipt-cutoff me-1"></i>মানি রিসিপ্ট (A4)</button></li>
      </ul>

      <div class="tab-content">
        <div class="tab-pane fade show active" id="paneAdmitCard">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 bg-white p-3 rounded-4 shadow-sm mb-3">
            <h5 class="fw-bold mb-0">অফিশিয়াল কনফার্মেশন পাস (A4)</h5>
            <div class="d-flex flex-wrap gap-2">
              <button type="button" id="btnDownloadAdmitPdf" class="btn btn-his-maroon px-4 py-2"><i class="bi bi-file-earmark-pdf-fill me-1"></i>A4 PDF ডাউনলোড</button>
              <button type="button" id="btnPrintAdmitA4" class="btn btn-dark fw-bold rounded-3 px-4 py-2"><i class="bi bi-printer-fill me-1"></i>A4 প্রিন্ট</button>
            </div>
          </div>
          <div class="a4-viewport-scroll"><div id="a4AdmitSheet" class="a4-sheet"></div></div>
        </div>

        <div class="tab-pane fade" id="paneMoneyReceipt">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 bg-white p-3 rounded-4 shadow-sm mb-3">
            <h5 class="fw-bold mb-0">মানি রিসিপ্ট (A4)</h5>
            <div class="d-flex flex-wrap gap-2">
              <button type="button" id="btnDownloadReceiptPdf" class="btn btn-his-maroon px-4 py-2"><i class="bi bi-file-earmark-pdf-fill me-1"></i>রিসিপ্ট A4 PDF</button>
              <button type="button" id="btnPrintReceiptA4" class="btn btn-dark fw-bold rounded-3 px-4 py-2"><i class="bi bi-printer-fill me-1"></i>প্রিন্ট করুন</button>
            </div>
          </div>
          <div class="a4-viewport-scroll"><div id="a4ReceiptSheet" class="a4-sheet"></div></div>
        </div>
      </div>
    </div>
  </section>

  <!-- ======================================================================
       9. FAQ ACCORDION
       ====================================================================== -->
  <section id="faqSection" class="py-5 border-top">
    <div class="container" style="max-width:860px;">
      <div class="text-center mb-4" data-aos="fade-up">
        <span class="section-kicker mb-2"><i class="bi bi-question-circle-fill"></i> সাধারণ জিজ্ঞাসা</span>
        <h2 class="section-title">প্রয়োজনীয় প্রশ্নের উত্তর</h2>
      </div>
      <div class="accordion accordion-flush shadow-sm rounded-4 overflow-hidden border bg-white" id="hisFaqAccordion" data-aos="fade-up">
        <div class="accordion-item">
          <h2 class="accordion-header"><button class="accordion-button fw-bold fs-5" type="button" data-bs-toggle="collapse" data-bs-target="#faq1">১. নিবন্ধন ফি কত এবং স্পাউস ও সন্তানের জন্য ফি কত?</button></h2>
          <div id="faq1" class="accordion-collapse collapse show" data-bs-parent="#hisFaqAccordion"><div class="accordion-body text-secondary">প্রাক্তন শিক্ষার্থী ৳১,০০০, বর্তমান শিক্ষার্থী ৳৫০০ এবং শিক্ষক ও কর্মকর্তা ৳১,০০০। পাশাপাশি স্পাউস ৳১,০০০ এবং প্রতি সন্তান ৳৫০০ হিসেবে নিবন্ধনে যুক্ত করা যাবে।</div></div>
        </div>
        <div class="accordion-item">
          <h2 class="accordion-header"><button class="accordion-button collapsed fw-bold fs-5" type="button" data-bs-toggle="collapse" data-bs-target="#faq2">২. ব্যাংক অ্যাকাউন্ট ও বিকাশে কীভাবে পেমেন্ট করব?</button></h2>
          <div id="faq2" class="accordion-collapse collapse" data-bs-parent="#hisFaqAccordion"><div class="accordion-body text-secondary"><strong><?= e(BANK_NAME) ?></strong> (<?= e(BANK_BRANCH_NAME) ?>)-এর <strong><?= e(BANK_ACCOUNT_NAME) ?></strong> অ্যাকাউন্টে (A/C: <code><?= e(BANK_ACCOUNT_NUMBER) ?></code>, Routing: <code><?= e(BANK_ROUTING_NUMBER) ?></code>) অথবা আমাদের bKash Merchant নাম্বারে ফি জমা দিয়ে রিসিট ও TrxID ফর্মে আপলোড করুন।</div></div>
        </div>
        <div class="accordion-item">
          <h2 class="accordion-header"><button class="accordion-button collapsed fw-bold fs-5" type="button" data-bs-toggle="collapse" data-bs-target="#faq3">৩. নিবন্ধনের শেষ সময় কবে?</button></h2>
          <div id="faq3" class="accordion-collapse collapse" data-bs-parent="#hisFaqAccordion"><div class="accordion-body text-secondary">মূল অনুষ্ঠান <?= e(EVENT_DATE_BN) ?>। এর ১ সপ্তাহ আগে <strong><?= e(REG_DEADLINE_BN) ?> (Asia/Dhaka)</strong> অনলাইন নিবন্ধন স্বয়ংক্রিয়ভাবে বন্ধ হয়ে যাবে।</div></div>
        </div>
      </div>
    </div>
  </section>

  <!-- ======================================================================
       10. FOOTER + DEVELOPER SHOWCASE
       ====================================================================== -->
  <footer class="his-footer pt-5 pb-4">
    <div class="container">
      <div class="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
        <div class="col-lg-4">
          <div class="d-flex align-items-center gap-2 mb-3">
            <span class="his-logo-box"><img src="assets/images/history-jubilee-logo.png" alt="Logo"></span>
            <div>
              <h5 class="fw-bold text-white mb-0">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</h5>
              <small class="text-warning">৬০তম হীরক জয়ন্তী ও পুনর্মিলনী (১৯৬৬–২০২৬)</small>
            </div>
          </div>
          <p class="small text-white-50 mb-2">ইতিহাস বিভাগ, কলা ও মানববিদ্যা অনুষদ, চট্টগ্রাম বিশ্ববিদ্যালয়, হাটহাজারী, চট্টগ্রাম-৪৩৩১, বাংলাদেশ।</p>
          <div class="small"><i class="bi bi-envelope-fill text-warning me-2"></i><a href="mailto:history60@cu.ac.bd" class="text-white text-decoration-none font-en">history60@cu.ac.bd</a></div>
        </div>

        <div class="col-lg-3">
          <h6 class="fw-bold text-white mb-3">দ্রুত লিংক</h6>
          <ul class="list-unstyled d-flex flex-column gap-2 small">
            <li><a href="#plansSection" class="text-white-50 text-decoration-none">নিবন্ধন ফি</a></li>
            <li><a href="#scheduleSection" class="text-white-50 text-decoration-none">অনুষ্ঠানক্রম</a></li>
            <li><a href="#memoryWallSection" class="text-white-50 text-decoration-none">ঐতিহ্য ও স্মৃতির দেয়াল</a></li>
            <li><a href="admin/login.php" class="text-warning text-decoration-none fw-bold"><i class="bi bi-shield-lock me-1"></i>অ্যাডমিন লগইন</a></li>
          </ul>
        </div>

        <div class="col-lg-5">
          <div class="dev-footer-card">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="badge bg-warning text-dark fw-bold rounded-pill px-3">DESIGN &amp; DEVELOPMENT</span>
              <i class="bi bi-code-slash text-warning fs-5"></i>
            </div>
            <h5 class="fw-bold text-white mb-1">Developed by <?= e(DEVELOPER_NAME) ?></h5>
            <p class="small text-white-50 mb-3">Web Developer, Front-End, PHP/MySQL &amp; WordPress Specialist • Custom Event Portals, SMS Gateway &amp; Admin Dashboards.</p>
            <a href="<?= e(DEVELOPER_URL) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-his-gold btn-sm px-3 py-2"><i class="bi bi-globe2 me-1"></i>View Developer Portfolio</a>
          </div>
        </div>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 small text-white-50">
        <div>Copyright &copy; 2026–2027, Department of History, University of Chittagong. All Rights Reserved.</div>
        <div>Crafted with Bootstrap 5, PHP &amp; MySQL by <a href="<?= e(DEVELOPER_URL) ?>" target="_blank" rel="noopener noreferrer" class="text-warning fw-bold text-decoration-none"><?= e(DEVELOPER_NAME) ?></a></div>
      </div>
    </div>
  </footer>

  <!-- MODAL: FOUNDING HERITAGE FULL STORY (1966–2026) -->
  <div class="modal fade" id="heritageStoryModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
        <div class="modal-header text-white border-0" style="background:linear-gradient(135deg,#001033,#003974);">
          <div>
            <h5 class="modal-title fw-bold mb-0"><i class="bi bi-book-half text-warning me-2"></i>ইতিহাস বিভাগের প্রতিষ্ঠা ও ৬০ বছরের গৌরবময় ইতিহাস</h5>
            <small class="text-white-50">চট্টগ্রাম বিশ্ববিদ্যালয় • ১৯৬৬ — ২০২৬</small>
          </div>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body p-4" style="line-height:1.8;">
          <p><strong>সূচনা (১৯৬৬):</strong> ১৯৬৬ সালের ১৮ নভেম্বর হাটহাজারীর সবুজ পাহাড়ি প্রাঙ্গণে চট্টগ্রাম বিশ্ববিদ্যালয়ের আনুষ্ঠানিক উদ্বোধন হয়। কলা অনুষদের অধীনে মাত্র চারটি প্রতিষ্ঠাতা বিভাগ—বাংলা, ইংরেজি, <strong>ইতিহাস</strong> ও অর্থনীতি—নিয়ে বিশ্ববিদ্যালয়ের একাডেমিক যাত্রা শুরু হয়। প্রথম উপাচার্য ও বিশিষ্ট ইতিহাসবিদ <strong>অধ্যাপক ড. আজিজুর রহমান (এ. আর.) মল্লিক</strong>-এর প্রত্যক্ষ তত্ত্বাবধানে ১৯৬৬ সালের ২৮ নভেম্বর এম.এ. প্রথম পর্বের (প্রিলিমিনারি) ক্লাসের মাধ্যমে ইতিহাস বিভাগের পাঠদান শুরু হয়।</p>
          <p><strong>প্রতিষ্ঠাতা শিক্ষকমণ্ডলী:</strong> উপমহাদেশের প্রখ্যাত ইতিহাসবিদ <strong>অধ্যাপক ড. আবদুল করিম</strong> ইতিহাস বিভাগের প্রতিষ্ঠাতা প্রধান ও রিডার হিসেবে দায়িত্ব গ্রহণ করেন এবং তাঁর সঙ্গে সিনিয়র লেকচারার হিসেবে যোগ দেন <strong>ড. জাকিউদ্দিন আহমেদ</strong>। পরবর্তীতে দেশবরেণ্য ইতিহাসবিদদের গবেষণা ও পাঠদানে বিভাগটি বাংলার ইতিহাস, মুক্তিযুদ্ধ ও দক্ষিণ এশীয় ইতিহাস চর্চার অন্যতম শ্রেষ্ঠ কেন্দ্রে পরিণত হয়।</p>
          <p><strong>মহান মুক্তিযুদ্ধে অবদান (১৯৭১):</strong> ১৯৭১ সালের মহান স্বাধীনতা যুদ্ধে চট্টগ্রাম বিশ্ববিদ্যালয়ের ইতিহাস বিভাগের শিক্ষক-শিক্ষার্থীরা অগ্রণী ভূমিকা পালন করেন। চাকসুর সাধারণ সম্পাদক ও ইতিহাস বিভাগের কৃতি শিক্ষার্থী <strong>শহীদ আব্দুর রব</strong> এবং ইতিহাস বিভাগের শিক্ষার্থী <strong>শহীদ ফরহাদ-উদ-দৌলা</strong> দেশের স্বাধীনতার জন্য জীবন উৎসর্গ করে বিভাগকে চিরস্মরণীয় করে গেছেন।</p>
          <p class="mb-0"><strong>হীরক জয়ন্তী ও পুনর্মিলনী (১৯৬৬–২০২৬):</strong> ছয় দশকের এই সুদীর্ঘ পথচলায় ইতিহাস বিভাগের হাজার হাজার প্রাক্তন শিক্ষার্থী আজ দেশ-বিদেশের প্রশাসন, শিক্ষা, গবেষণা, বিচার বিভাগ, ব্যাংকিং, সাংবাদিকতা ও উন্নয়ন কর্মকাণ্ডে নেতৃত্ব দিচ্ছেন। ৬০ বছর পূর্তির এই হীরক জয়ন্তী ও পুনর্মিলনী প্রবীণ ও নবীন প্রজন্মের সেই ঐতিহ্যকে একসূত্রে গাঁথার মহা-উৎসব।</p>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL: STATUS LOOKUP -->
  <div class="modal fade" id="statusLookupModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
        <div class="modal-header text-white border-0" style="background:linear-gradient(135deg,#001848,#003974);">
          <div><h5 class="modal-title fw-bold mb-0"><i class="bi bi-search text-warning me-2"></i>নিবন্ধন স্ট্যাটাস ও কনফার্মেশন পাস</h5><small class="text-white-50">আপনার ফোন নাম্বার ও TrxID (অথবা Reg ID) দিন</small></div>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body p-4">
          <form id="statusLookupForm">
            <div class="mb-3"><label class="form-label">নিবন্ধিত ফোন নাম্বার</label><input type="tel" name="phone" class="form-control font-en" placeholder="017XXXXXXXX" required></div>
            <div class="mb-3"><label class="form-label">TrxID অথবা Registration ID</label><input type="text" name="reference" class="form-control font-en text-uppercase" placeholder="যেমন: BKH8M4K9Q2 বা HIS60-2027-..." required></div>
            <button type="submit" class="btn btn-his-royal w-100 py-2">স্ট্যাটাস দেখুন ও কনফার্মেশন পাস খুলুন</button>
          </form>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL: MEMORY WALL LIGHTBOX -->
  <div class="modal fade" id="galleryLightboxModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <div class="modal-content bg-dark text-white border-0 rounded-4 overflow-hidden">
        <div class="modal-header border-secondary border-opacity-25"><h5 id="lightboxTitle" class="modal-title fw-bold">স্মৃতির দেয়াল</h5><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>
        <div class="modal-body p-0 text-center"><img id="lightboxImg" src="" alt="Memory Preview" class="img-fluid w-100" style="max-height:70vh;object-fit:contain;"></div>
        <div class="modal-footer border-secondary border-opacity-25 justify-content-start"><p id="lightboxDesc" class="mb-0 text-white-50"></p></div>
      </div>
    </div>
  </div>

  <script>window.CUHIS_SERVER_DATA = <?= $serverDataJson ?>;</script>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/aos@2.3.4/dist/aos.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"></script>
  <script src="js/app-php.js"></script>
</body>
</html>
