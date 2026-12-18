<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/includes/functions.php';
header('Location: ' . (is_admin_logged_in() ? 'dashboard.php' : 'login.php'));
exit;
