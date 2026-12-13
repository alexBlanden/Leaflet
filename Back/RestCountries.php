<?php

require __DIR__ . '/vendor/autoload.php';
$dotenv = \Dotenv\Dotenv::createImmutable(__DIR__);
$dotenv->load();

header('Access-Control-Allow-Origin: https://alexblanden.co.uk');
header('Content-Type: application/json; charset=UTF-8');

$iso = strtoupper(trim($_REQUEST['iso'] ?? ''));
if (!preg_match('/^[A-Z]{2}$/', $iso)) {
    http_response_code(400);
    echo json_encode([
        'status' => [
            'code' => 400,
            'name' => 'restCountriesAPI',
            'description' => 'A valid two-letter ISO country code is required',
        ],
        'data' => null,
    ]);
    exit;
}

$apiToken = $_ENV['REST_API'] ?? '';
if ($apiToken === '') {
    http_response_code(500);
    echo json_encode([
        'status' => [
            'code' => 500,
            'name' => 'restCountriesAPI',
            'description' => 'REST_API is not configured',
        ],
        'data' => null,
    ]);
    exit;
}

$url = 'https://api.restcountries.com/countries/v5/codes.alpha_2/' . rawurlencode($iso);
$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $apiToken],
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT => 20,
]);

$result = curl_exec($ch);
$curlError = $result === false ? curl_error($ch) : null;
$responseCode = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
$data = is_string($result) ? json_decode($result, true) : null;

if ($curlError !== null || $responseCode >= 400 || !is_array($data) || isset($data['errors'])) {
    $statusCode = $responseCode >= 400 ? $responseCode : 502;
    http_response_code($statusCode);
    echo json_encode([
        'status' => [
            'code' => $statusCode,
            'name' => 'restCountriesAPI',
            'description' => $curlError ?? 'The REST Countries API returned an unsuccessful response',
        ],
        'data' => $data,
    ]);
    exit;
}

echo json_encode([
    'status' => [
        'code' => 200,
        'name' => 'restCountriesAPI',
        'description' => 'success',
    ],
    'data' => $data,
]);
