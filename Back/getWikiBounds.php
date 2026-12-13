<?php

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=UTF-8');

function sendWikiBoundsResponse(int $httpStatus, string $description, $data = null): void
{
    http_response_code($httpStatus);
    echo json_encode([
        'status' => [
            'code' => (string) $httpStatus,
            'name' => 'wikiBoundsResult',
            'description' => $description
        ],
        'data' => $data
    ], JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

require __DIR__ . '/vendor/autoload.php';
\Dotenv\Dotenv::createImmutable(__DIR__)->safeLoad();

$username = $_ENV['geo_user_name'] ?? '';
if (!is_string($username) || trim($username) === '') {
    sendWikiBoundsResponse(500, 'GeoNames username is not configured.', [
        'error' => 'The GeoNames service is not configured.'
    ]);
}

$bbox = $_GET['bbox'] ?? null;
$northEast = is_array($bbox) ? ($bbox['_northEast'] ?? $bbox['northeast'] ?? null) : null;
$southWest = is_array($bbox) ? ($bbox['_southWest'] ?? $bbox['southwest'] ?? null) : null;

if (!is_array($northEast) || !is_array($southWest)
    || !isset($northEast['lat'], $northEast['lng'], $southWest['lat'], $southWest['lng'])) {
    sendWikiBoundsResponse(400, 'A valid bounding box is required.', [
        'error' => 'Expected northeast and southwest latitude/longitude coordinates.'
    ]);
}

$coordinates = [
    'north' => $northEast['lat'],
    'east' => $northEast['lng'],
    'south' => $southWest['lat'],
    'west' => $southWest['lng']
];

foreach ($coordinates as $coordinate) {
    if (!is_numeric($coordinate) || !is_finite((float) $coordinate)) {
        sendWikiBoundsResponse(400, 'The bounding box contains invalid coordinates.', [
            'error' => 'Bounding box coordinates must be finite numbers.'
        ]);
    }
}

$north = (float) $coordinates['north'];
$east = (float) $coordinates['east'];
$south = (float) $coordinates['south'];
$west = (float) $coordinates['west'];

if ($north < $south || $north > 90 || $south < -90 || $east > 180 || $east < -180 || $west > 180 || $west < -180) {
    sendWikiBoundsResponse(400, 'The bounding box is outside valid coordinate limits.', [
        'error' => 'Latitude must be between -90 and 90 and longitude between -180 and 180.'
    ]);
}

$url = 'http://api.geonames.org/wikipediaBoundingBoxJSON?' . http_build_query([
    'north' => $north,
    'south' => $south,
    'east' => $east,
    'west' => $west,
    'username' => $username,
    'maxRows' => 10
]);

$ch = curl_init($url);
if ($ch === false) {
    error_log('Unable to initialize the GeoNames cURL request.');
    sendWikiBoundsResponse(502, 'Unable to contact the GeoNames service.', [
        'error' => 'The places of interest service is temporarily unavailable.'
    ]);
}

if (!curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_HTTPHEADER => ['Accept: application/json']
])) {
    error_log('Unable to configure the GeoNames cURL request.');
    curl_close($ch);
    sendWikiBoundsResponse(502, 'Unable to contact the GeoNames service.', [
        'error' => 'The places of interest service is temporarily unavailable.'
    ]);
}

$result = curl_exec($ch);
$curlError = curl_error($ch);
$httpStatus = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($result === false) {
    error_log('GeoNames cURL request failed: ' . $curlError);
    sendWikiBoundsResponse(502, 'The GeoNames service could not be reached.', [
        'error' => 'The places of interest service is temporarily unavailable.'
    ]);
}

if ($httpStatus < 200 || $httpStatus >= 300) {
    error_log('GeoNames returned HTTP status ' . $httpStatus . '.');
    sendWikiBoundsResponse(502, 'The GeoNames service returned an unsuccessful response.', [
        'error' => 'The places of interest service is temporarily unavailable.'
    ]);
}

$decoded = json_decode($result, true);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
    error_log('GeoNames returned invalid JSON: ' . json_last_error_msg());
    sendWikiBoundsResponse(502, 'The GeoNames service returned invalid data.', [
        'error' => 'The places of interest service returned an invalid response.'
    ]);
}

if (isset($decoded['status'])) {
    $providerMessage = is_array($decoded['status'])
        ? ($decoded['status']['message'] ?? 'GeoNames returned an error.')
        : 'GeoNames returned an error.';
    if (!is_string($providerMessage) || trim($providerMessage) === '') {
        $providerMessage = 'GeoNames returned an error.';
    }
    error_log('GeoNames API error: ' . $providerMessage);
    sendWikiBoundsResponse(502, 'The GeoNames service reported an error.', [
        'error' => $providerMessage
    ]);
}

if (!isset($decoded['geonames']) || !is_array($decoded['geonames'])) {
    error_log('GeoNames response did not contain a geonames array.');
    sendWikiBoundsResponse(502, 'The GeoNames service returned an unexpected response.', [
        'error' => 'The places of interest service returned an invalid response.'
    ]);
}

sendWikiBoundsResponse(200, 'success', $decoded);
