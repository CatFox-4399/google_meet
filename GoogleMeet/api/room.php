<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

const ROOMS_DIR = __DIR__ . '/../data/rooms';
const CODE_PATTERN = '/^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/';

if (!is_dir(ROOMS_DIR)) {
    @mkdir(ROOMS_DIR, 0775, true);
}

/**
 * Send JSON response and exit.
 */
function respond(array $payload, int $statusCode = 200): void
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Normalize a raw meeting code or full meeting URL into xxx-xxxx-xxx format.
 */
function normalizeRoomCode(string $input): string
{
    $raw = trim($input);
    if ($raw === '') {
        return '';
    }

    // Extract ?code= or ?room= query parameter if a URL was pasted
    if (preg_match('/[?&](?:code|room)=([a-zA-Z0-9\-]+)/i', $raw, $matches)) {
        $raw = $matches[1];
    } elseif (preg_match('#/([a-zA-Z0-9]{3}-[a-zA-Z0-9]{4}-[a-zA-Z0-9]{3})(?:[/?\#]|$)#', $raw, $matches)) {
        $raw = $matches[1];
    }

    $clean = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $raw));
    if (strlen($clean) !== 10) {
        return '';
    }

    return substr($clean, 0, 3) . '-' . substr($clean, 3, 4) . '-' . substr($clean, 7, 3);
}

/**
 * Generate a unique random xxx-xxxx-xxx meeting code.
 */
function generateUniqueCode(): string
{
    $chars = 'abcdefghijkmnopqrstuvwxyz0123456789';
    $maxIndex = strlen($chars) - 1;

    for ($attempt = 0; $attempt < 50; $attempt++) {
        $raw = '';
        for ($i = 0; $i < 10; $i++) {
            $raw .= $chars[random_int(0, $maxIndex)];
        }
        $code = substr($raw, 0, 3) . '-' . substr($raw, 3, 4) . '-' . substr($raw, 7, 3);
        if (!file_exists(ROOMS_DIR . '/' . $code . '.json')) {
            return $code;
        }
    }

    respond(['success' => false, 'error' => 'Unable to generate a unique meeting code.'], 500);
    return '';
}

/**
 * Build full and relative room URLs for the current host/path.
 */
function buildRoomUrls(string $code): array
{
    $isHttps = (
        (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ||
        (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443) ||
        (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https')
    );

    $scheme = $isHttps ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $scriptName = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '/api/room.php');
    $baseDir = rtrim(dirname(dirname($scriptName)), '/');
    if ($baseDir === '.' || $baseDir === '\\') {
        $baseDir = '';
    }

    $relativeUrl = 'room.php?code=' . rawurlencode($code);
    $fullUrl = $scheme . '://' . $host . $baseDir . '/' . $relativeUrl;

    return [
        'url' => $fullUrl,
        'relativeUrl' => $relativeUrl,
    ];
}

/**
 * Create a room JSON file safely using an exclusive file lock.
 */
function ensureRoomFile(string $code): array
{
    $filePath = ROOMS_DIR . '/' . $code . '.json';
    $fp = @fopen($filePath, 'c+');
    if ($fp === false) {
        respond(['success' => false, 'error' => 'Failed to open room storage file. Check permissions on data/rooms/.'], 500);
    }

    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        respond(['success' => false, 'error' => 'Failed to lock room storage file.'], 500);
    }

    $content = stream_get_contents($fp);
    $room = is_string($content) && trim($content) !== '' ? json_decode($content, true) : null;
    $now = microtime(true);

    if (!is_array($room) || empty($room['code'])) {
        $room = [
            'code' => $code,
            'createdAt' => $now,
            'updatedAt' => $now,
            'eventSeq' => 0,
            'participants' => new stdClass(),
            'signals' => new stdClass(),
            'events' => [],
        ];

        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($room, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
        fflush($fp);
    }

    flock($fp, LOCK_UN);
    fclose($fp);

    return is_array($room) ? $room : ['code' => $code, 'participants' => []];
}

// Parse request payload (supports JSON body, form POST, and GET query)
$rawBody = file_get_contents('php://input');
$body = [];
if (is_string($rawBody) && trim($rawBody) !== '') {
    $decoded = json_decode($rawBody, true);
    if (is_array($decoded)) {
        $body = $decoded;
    }
}

$action = strtolower(trim((string)($body['action'] ?? $_POST['action'] ?? $_GET['action'] ?? '')));

if ($action === 'create') {
    $code = generateUniqueCode();
    ensureRoomFile($code);
    $urls = buildRoomUrls($code);

    respond([
        'success' => true,
        'code' => $code,
        'url' => $urls['url'],
        'relativeUrl' => $urls['relativeUrl'],
    ]);
}

if ($action === 'validate') {
    $inputCode = (string)($body['code'] ?? $_POST['code'] ?? $_GET['code'] ?? '');
    $code = normalizeRoomCode($inputCode);

    if ($code === '' || !preg_match(CODE_PATTERN, $code)) {
        respond([
            'success' => false,
            'valid' => false,
            'error' => 'Enter a valid meeting code (xxx-xxxx-xxx) or meeting link.',
        ], 400);
    }

    $room = ensureRoomFile($code);
    $urls = buildRoomUrls($code);
    $participants = isset($room['participants']) && is_array($room['participants']) ? $room['participants'] : [];

    respond([
        'success' => true,
        'valid' => true,
        'code' => $code,
        'url' => $urls['url'],
        'relativeUrl' => $urls['relativeUrl'],
        'participantCount' => count($participants),
    ]);
}

respond([
    'success' => false,
    'error' => 'Unsupported action. Expected "create" or "validate".',
], 400);
