<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/functions.php';

require_admin_auth();

$pdo = get_db();

$where = [];
$params = [];

$status = trim((string) ($_GET['status'] ?? ''));
$method = trim((string) ($_GET['method'] ?? ''));
$q      = trim((string) ($_GET['q'] ?? ''));

if (in_array($status, ['pending', 'approved', 'rejected'], true)) {
    $where[] = 'status = :status';
    $params[':status'] = $status;
}
if (in_array($method, ['bKash', 'Bank'], true)) {
    $where[] = 'payment_method = :method';
    $params[':method'] = $method;
}
if ($q !== '') {
    $where[] = '(full_name_bn LIKE :q1 OR full_name_en LIKE :q2 OR phone LIKE :q3 OR trx_id LIKE :q4 OR reg_id LIKE :q5)';
    $like = '%' . $q . '%';
    $params[':q1'] = $like;
    $params[':q2'] = $like;
    $params[':q3'] = $like;
    $params[':q4'] = $like;
    $params[':q5'] = $like;
}

$sql = 'SELECT * FROM registrations';
if ($where) {
    $sql .= ' WHERE ' . implode(' AND ', $where);
}
$sql .= ' ORDER BY id DESC';

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$filename = 'CU_History60_Registrations_' . date('Ymd_His') . '.csv';
header('Content-Type: text/csv; charset=UTF-8');
header('Content-Disposition: attachment; filename="' . $filename . '"');

$out = fopen('php://output', 'w');
// UTF-8 BOM so Microsoft Excel displays Bangla properly
fwrite($out, "\xEF\xBB\xBF");

fputcsv($out, [
    'Reg ID', 'Name (Bangla)', 'Name (English)', 'Phone', 'Email',
    'Category', 'Batch', 'Hall', 'Blood Group', 'T-Shirt',
    'Workplace', 'Occupation', 'Spouse', 'Children Count', 'Children Names',
    'Total Amount (BDT)', 'Payment Method', 'Sender Number', 'TrxID',
    'Status', 'Admin Note', 'Receipt File', 'Submitted At (Asia/Dhaka)'
]);

foreach ($rows as $r) {
    $children = json_decode((string) ($r['children_names'] ?? '[]'), true);
    $childrenStr = is_array($children) ? implode(', ', $children) : '';
    fputcsv($out, [
        $r['reg_id'], $r['full_name_bn'], $r['full_name_en'], $r['phone'], $r['email'],
        $r['category'], $r['batch'], $r['hall'], $r['blood_group'], $r['tshirt_size'],
        $r['workplace'], $r['occupation'], $r['has_spouse'] ? ($r['spouse_name'] ?: 'Yes') : 'No',
        $r['children_count'], $childrenStr,
        $r['total_amount'], $r['payment_method'], $r['sender_number'], $r['trx_id'],
        strtoupper((string) $r['status']), $r['admin_note'], $r['receipt_path'], $r['created_at']
    ]);
}

fclose($out);
exit;
