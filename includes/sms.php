<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/functions.php';

/**
 * Unified Bangladesh SMS Gateway Dispatcher.
 * Supports: BulkSMSBD, Alpha SMS (sms.net.bd), GreenWeb BD, SSL Wireless, and Custom URL.
 * Logs every outbound SMS into `sms_logs` for complete admin audit visibility.
 */
function send_sms_message(PDO $pdo, string $phone, string $message, string $purpose = 'general'): array
{
    $cleanPhone = normalize_bd_phone($phone);
    if (!is_valid_bd_phone($cleanPhone)) {
        return ['success' => false, 'status' => 'failed', 'error' => 'অবৈধ মোবাইল নাম্বার'];
    }

    $intlPhone = '88' . $cleanPhone;

    // Demo Mode: logs into MySQL without calling external paid SMS provider
    if (SMS_DEMO_MODE) {
        log_sms_record($pdo, $cleanPhone, $purpose, 'demo (' . SMS_PROVIDER . ')', $message, 'demo', 'Simulated delivery (SMS_DEMO_MODE=true)');
        return [
            'success'  => true,
            'demo'     => true,
            'status'   => 'demo',
            'provider' => SMS_PROVIDER,
            'phone'    => $cleanPhone,
            'message'  => $message,
        ];
    }

    if (!function_exists('curl_init')) {
        log_sms_record($pdo, $cleanPhone, $purpose, SMS_PROVIDER, $message, 'failed', 'PHP cURL extension missing');
        return ['success' => false, 'status' => 'failed', 'error' => 'সার্ভারে PHP cURL চালু নেই।'];
    }

    $provider = strtolower((string) SMS_PROVIDER);
    $url = '';
    $method = 'POST';
    $payload = [];
    $jsonBody = false;

    if ($provider === 'bulksmsbd') {
        $url = 'http://bulksmsbd.net/api/smsapi';
        $payload = [
            'api_key'  => SMS_API_KEY,
            'type'     => 'text',
            'number'   => $intlPhone,
            'senderid' => SMS_SENDER_ID,
            'message'  => $message,
        ];
    } elseif ($provider === 'alphasms') {
        $url = 'https://api.sms.net.bd/sendsms';
        $payload = [
            'api_key'   => SMS_API_KEY,
            'msg'       => $message,
            'to'        => $intlPhone,
            'sender_id' => SMS_SENDER_ID,
        ];
    } elseif ($provider === 'greenweb') {
        $url = 'http://api.greenweb.com.bd/api.php?json';
        $payload = [
            'token'   => SMS_API_KEY,
            'to'      => $cleanPhone,
            'message' => $message,
        ];
    } elseif ($provider === 'sslwireless') {
        $url = 'https://smsplus.sslwireless.com/api/v3/send-sms';
        $jsonBody = true;
        $payload = [
            'api_token' => SMS_API_KEY,
            'sid'       => SMS_SID,
            'msisdn'    => $intlPhone,
            'sms'       => $message,
            'csms_id'   => 'CUHIS' . date('YmdHis') . random_int(100, 999),
        ];
    } elseif ($provider === 'custom' && SMS_CUSTOM_URL !== '') {
        $url = SMS_CUSTOM_URL;
        $payload = [
            'api_key'   => SMS_API_KEY,
            'sender_id' => SMS_SENDER_ID,
            'to'        => $intlPhone,
            'message'   => $message,
        ];
    } else {
        log_sms_record($pdo, $cleanPhone, $purpose, $provider, $message, 'failed', 'Invalid SMS_PROVIDER or empty URL');
        return ['success' => false, 'status' => 'failed', 'error' => 'SMS Gateway কনফিগারেশন সঠিক নয়।'];
    }

    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);

    if ($method === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        if ($jsonBody) {
            curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json', 'Accept: application/json']);
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload, JSON_UNESCAPED_UNICODE));
        } else {
            curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($payload));
        }
    }

    $response = curl_exec($ch);
    $curlErr  = curl_error($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    $ok = ($curlErr === '' && $httpCode >= 200 && $httpCode < 300 && $response !== false);
    $status = $ok ? 'sent' : 'failed';
    $rawLog = $curlErr !== '' ? ('cURL Error: ' . $curlErr) : ('HTTP ' . $httpCode . ': ' . substr((string) $response, 0, 500));

    log_sms_record($pdo, $cleanPhone, $purpose, $provider, $message, $status, $rawLog);

    return [
        'success'  => $ok,
        'demo'     => false,
        'status'   => $status,
        'provider' => $provider,
        'phone'    => $cleanPhone,
        'response' => $rawLog,
    ];
}

function log_sms_record(
    PDO $pdo,
    string $phone,
    string $purpose,
    string $provider,
    string $message,
    string $status,
    string $gatewayResponse
): void {
    try {
        $stmt = $pdo->prepare(
            'INSERT INTO sms_logs (phone, purpose, provider, message, status, gateway_response)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$phone, $purpose, $provider, $message, $status, $gatewayResponse]);
    } catch (Throwable $e) {
        // Ignore if sms_logs table not imported yet
    }
}
