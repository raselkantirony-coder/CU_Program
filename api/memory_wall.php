<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/functions.php';

start_secure_session();

try {
    $pdo = get_db();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $rows = $pdo->query('SELECT id, author_name, batch, caption, image_path, created_at FROM memory_wall ORDER BY id DESC LIMIT ' . (int) MEMORY_WALL_MAX)->fetchAll();
        json_response(['success' => true, 'max' => MEMORY_WALL_MAX, 'items' => $rows]);
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $csrf = $_POST['csrf_token'] ?? null;
        if (!verify_csrf_token(is_string($csrf) ? $csrf : null)) {
            json_response(['success' => false, 'message' => 'সিকিউরিটি টোকেন অবৈধ। পেজ রিলোড করুন।'], 419);
        }

        $currentCount = (int) $pdo->query('SELECT COUNT(*) FROM memory_wall')->fetchColumn();
        if ($currentCount >= MEMORY_WALL_MAX) {
            json_response(['success' => false, 'message' => 'স্মৃতির দেয়ালে সর্বোচ্চ ' . to_bn_digits(MEMORY_WALL_MAX) . 'টি ছবি সংযুক্ত করা হয়ে গেছে।'], 422);
        }

        if (empty($_FILES['image']) || ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            json_response(['success' => false, 'message' => 'অনুগ্রহ করে একটি ছবি নির্বাচন করুন।'], 422);
        }

        $author  = trim((string) ($_POST['author_name'] ?? 'ইতিহাস বিভাগ সদস্য'));
        $batch   = trim((string) ($_POST['batch'] ?? 'ইতিহাস বিভাগ'));
        $caption = trim((string) ($_POST['caption'] ?? 'আমাদের ৬০ বছরের স্মৃতি (১৯৬৬–২০২৬)'));
        if ($author === '') $author = 'ইতিহাস বিভাগ সদস্য';
        if ($caption === '') $caption = 'আমাদের ৬০ বছরের স্মৃতি (১৯৬৬–২০২৬)';

        $imgPath = handle_secure_upload($_FILES['image'], 'memories', 'mem', [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
        ], MAX_UPLOAD_BYTES);

        $stmt = $pdo->prepare('INSERT INTO memory_wall (author_name, batch, caption, image_path) VALUES (?, ?, ?, ?)');
        $stmt->execute([$author, $batch, $caption, $imgPath]);

        $rows = $pdo->query('SELECT id, author_name, batch, caption, image_path, created_at FROM memory_wall ORDER BY id DESC LIMIT ' . (int) MEMORY_WALL_MAX)->fetchAll();
        json_response(['success' => true, 'message' => 'স্মৃতির দেয়ালে ছবিটি সফলভাবে সংযুক্ত হয়েছে!', 'items' => $rows], 201);
    }

    json_response(['success' => false, 'message' => 'Method Not Allowed'], 405);
} catch (RuntimeException $re) {
    json_response(['success' => false, 'message' => $re->getMessage()], 422);
} catch (Throwable $e) {
    json_response(['success' => false, 'message' => 'স্মৃতির দেয়াল লোড করা যায়নি।'], 500);
}
