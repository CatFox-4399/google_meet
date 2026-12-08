<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

const ROOMS_DIR = __DIR__ . '/../data/rooms';
const CODE_PATTERN = '/^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/';
const PEER_ID_PATTERN = '/^[a-zA-Z0-9_\-]{3,64}$/';
const STALE_TIMEOUT_SECONDS = 15.0;
const MAX_EVENT_HISTORY = 120;
const MAX_SIGNALS_PER_PEER = 250;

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
 * Sanitize display name.
 */
function sanitizeName(string $name): string
{
    $clean = trim(preg_replace('/\s+/', ' ', $name));
    if ($clean === '') {
        return 'Google User';
    }
    if (function_exists('mb_substr')) {
        return mb_substr($clean, 0, 50, 'UTF-8');
    }
    return substr($clean, 0, 50);
}

/**
 * Validate and sanitize a compact base64 data-URI avatar image.
 */
function sanitizeAvatar(string $avatar): string
{
    $clean = trim($avatar);
    if ($clean === '' || strlen($clean) > 65000) {
        return '';
    }
    if (!preg_match('/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+\/=]+$/', $clean)) {
        return '';
    }
    return $clean;
}

/**
 * Append a new event to the room event log with monotonic ID.
 */
function pushRoomEvent(array &$room, string $type, string $peerId, string $senderName, array $payload = []): array
{
    $room['eventSeq'] = (int)($room['eventSeq'] ?? 0) + 1;
    $event = [
        'id' => $room['eventSeq'],
        'type' => $type,
        'peerId' => $peerId,
        'senderName' => $senderName,
        'payload' => $payload,
        'timestamp' => microtime(true),
    ];

    $room['events'][] = $event;
    if (count($room['events']) > MAX_EVENT_HISTORY) {
        $room['events'] = array_slice($room['events'], -MAX_EVENT_HISTORY);
    }

    return $event;
}

/**
 * Remove participants who haven't sent a heartbeat in more than 15 seconds.
 */
function cleanupStaleParticipants(array &$room, float $now): void
{
    if (!isset($room['participants']) || !is_array($room['participants'])) {
        $room['participants'] = [];
    }
    if (!isset($room['signals']) || !is_array($room['signals'])) {
        $room['signals'] = [];
    }

    foreach ($room['participants'] as $pid => $participant) {
        $lastSeen = (float)($participant['lastSeen'] ?? 0);
        if (($now - $lastSeen) > STALE_TIMEOUT_SECONDS) {
            $leftName = (string)($participant['name'] ?? 'Participant');
            unset($room['participants'][$pid]);
            unset($room['signals'][$pid]);
            pushRoomEvent($room, 'user_left', (string)$pid, $leftName, ['reason' => 'timeout']);
        }
    }
}

/**
 * Execute a callback under an exclusive lock on the room JSON file.
 */
function withRoomLock(string $code, callable $callback): array
{
    $filePath = ROOMS_DIR . '/' . $code . '.json';
    $fp = @fopen($filePath, 'c+');
    if ($fp === false) {
        respond(['success' => false, 'error' => 'Cannot access room file.'], 500);
    }

    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        respond(['success' => false, 'error' => 'Cannot acquire room file lock.'], 500);
    }

    $raw = stream_get_contents($fp);
    $room = is_string($raw) && trim($raw) !== '' ? json_decode($raw, true) : null;
    $now = microtime(true);

    if (!is_array($room)) {
        $room = [
            'code' => $code,
            'createdAt' => $now,
            'updatedAt' => $now,
            'eventSeq' => 0,
            'participants' => [],
            'signals' => [],
            'events' => [],
        ];
    }

    if (!isset($room['participants']) || !is_array($room['participants'])) {
        $room['participants'] = [];
    }
    if (!isset($room['signals']) || !is_array($room['signals'])) {
        $room['signals'] = [];
    }
    if (!isset($room['events']) || !is_array($room['events'])) {
        $room['events'] = [];
    }
    if (!isset($room['eventSeq'])) {
        $room['eventSeq'] = count($room['events']);
    }

    cleanupStaleParticipants($room, $now);

    $result = $callback($room, $now);

    $room['updatedAt'] = $now;

    // Preserve JSON object encoding for empty maps
    $toSave = $room;
    if (empty($toSave['participants'])) {
        $toSave['participants'] = new stdClass();
    }
    if (empty($toSave['signals'])) {
        $toSave['signals'] = new stdClass();
    }

    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($toSave, JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    return $result;
}

// Parse JSON body (also supports sendBeacon plain JSON and form fallback)
$rawBody = file_get_contents('php://input');
$body = [];
if (is_string($rawBody) && trim($rawBody) !== '') {
    $decoded = json_decode($rawBody, true);
    if (is_array($decoded)) {
        $body = $decoded;
    }
}
if (empty($body) && !empty($_POST)) {
    $body = $_POST;
}

$action = strtolower(trim((string)($body['action'] ?? $_GET['action'] ?? '')));
$roomCode = strtolower(trim((string)($body['room'] ?? $body['code'] ?? $_GET['room'] ?? '')));
$peerId = trim((string)($body['peerId'] ?? $body['from'] ?? ''));

if (!preg_match(CODE_PATTERN, $roomCode)) {
    respond(['success' => false, 'error' => 'Invalid meeting room code.'], 400);
}

if (!preg_match(PEER_ID_PATTERN, $peerId)) {
    respond(['success' => false, 'error' => 'Invalid participant identifier.'], 400);
}

switch ($action) {
    case 'join':
        $name = sanitizeName((string)($body['name'] ?? 'Google User'));
        $avatar = sanitizeAvatar((string)($body['avatar'] ?? ''));
        $micOn = !empty($body['micOn']);
        $camOn = !empty($body['camOn']);
        $screenSharing = !empty($body['screenSharing']);
        $handRaised = !empty($body['handRaised']);

        $response = withRoomLock($roomCode, function (array &$room, float $now) use ($peerId, $name, $avatar, $micOn, $camOn, $screenSharing, $handRaised): array {
            $alreadyPresent = isset($room['participants'][$peerId]);

            $room['participants'][$peerId] = [
                'peerId' => $peerId,
                'name' => $name,
                'avatar' => $avatar,
                'micOn' => $micOn,
                'camOn' => $camOn,
                'screenSharing' => $screenSharing,
                'handRaised' => $handRaised,
                'joinedAt' => $alreadyPresent ? (float)$room['participants'][$peerId]['joinedAt'] : $now,
                'lastSeen' => $now,
            ];

            if (!isset($room['signals'][$peerId]) || !is_array($room['signals'][$peerId])) {
                $room['signals'][$peerId] = [];
            }

            if (!$alreadyPresent) {
                pushRoomEvent($room, 'user_joined', $peerId, $name, []);
            }

            return [
                'success' => true,
                'peerId' => $peerId,
                'participants' => array_values($room['participants']),
                'lastEventId' => (int)$room['eventSeq'],
                'serverTime' => $now,
            ];
        });

        respond($response);
        break;

    case 'heartbeat':
        $lastEventId = isset($body['lastEventId']) ? (int)$body['lastEventId'] : 0;
        $hasMic = array_key_exists('micOn', $body);
        $hasCam = array_key_exists('camOn', $body);
        $hasScreen = array_key_exists('screenSharing', $body);
        $hasHand = array_key_exists('handRaised', $body);
        $hasName = array_key_exists('name', $body);
        $hasAvatar = array_key_exists('avatar', $body);

        $response = withRoomLock($roomCode, function (array &$room, float $now) use (
            $peerId,
            $body,
            $lastEventId,
            $hasMic,
            $hasCam,
            $hasScreen,
            $hasHand,
            $hasName,
            $hasAvatar
        ): array {
            if (!isset($room['participants'][$peerId])) {
                $name = sanitizeName((string)($body['name'] ?? 'Google User'));
                $room['participants'][$peerId] = [
                    'peerId' => $peerId,
                    'name' => $name,
                    'avatar' => $hasAvatar ? sanitizeAvatar((string)$body['avatar']) : '',
                    'micOn' => !empty($body['micOn']),
                    'camOn' => !empty($body['camOn']),
                    'screenSharing' => !empty($body['screenSharing']),
                    'handRaised' => !empty($body['handRaised']),
                    'joinedAt' => $now,
                    'lastSeen' => $now,
                ];
                if (!isset($room['signals'][$peerId])) {
                    $room['signals'][$peerId] = [];
                }
                pushRoomEvent($room, 'user_joined', $peerId, $name, ['reconnected' => true]);
            } else {
                $room['participants'][$peerId]['lastSeen'] = $now;
                if ($hasName) {
                    $room['participants'][$peerId]['name'] = sanitizeName((string)$body['name']);
                }
                if ($hasAvatar) {
                    $room['participants'][$peerId]['avatar'] = sanitizeAvatar((string)$body['avatar']);
                }
                if ($hasMic) {
                    $room['participants'][$peerId]['micOn'] = !empty($body['micOn']);
                }
                if ($hasCam) {
                    $room['participants'][$peerId]['camOn'] = !empty($body['camOn']);
                }
                if ($hasScreen) {
                    $room['participants'][$peerId]['screenSharing'] = !empty($body['screenSharing']);
                }
                if ($hasHand) {
                    $room['participants'][$peerId]['handRaised'] = !empty($body['handRaised']);
                }
            }

            $pendingSignals = [];
            if (isset($room['signals'][$peerId]) && is_array($room['signals'][$peerId])) {
                $pendingSignals = $room['signals'][$peerId];
                $room['signals'][$peerId] = [];
            }

            $newEvents = [];
            foreach ($room['events'] as $evt) {
                if ((int)($evt['id'] ?? 0) > $lastEventId) {
                    $newEvents[] = $evt;
                }
            }

            return [
                'success' => true,
                'participants' => array_values($room['participants']),
                'signals' => $pendingSignals,
                'events' => $newEvents,
                'lastEventId' => (int)$room['eventSeq'],
                'serverTime' => $now,
            ];
        });

        respond($response);
        break;

    case 'signal':
    case 'send_signal':
        $toPeerId = trim((string)($body['to'] ?? ''));
        $signalType = strtolower(trim((string)($body['signalType'] ?? $body['type'] ?? '')));
        $signalData = $body['data'] ?? null;

        if (!preg_match(PEER_ID_PATTERN, $toPeerId)) {
            respond(['success' => false, 'error' => 'Invalid target participant ID.'], 400);
        }

        if (!in_array($signalType, ['offer', 'answer', 'ice', 'candidate'], true) || $signalData === null) {
            respond(['success' => false, 'error' => 'Invalid WebRTC signal payload.'], 400);
        }

        $response = withRoomLock($roomCode, function (array &$room, float $now) use ($peerId, $toPeerId, $signalType, $signalData): array {
            if (isset($room['participants'][$peerId])) {
                $room['participants'][$peerId]['lastSeen'] = $now;
            }

            if (!isset($room['participants'][$toPeerId])) {
                return [
                    'success' => false,
                    'delivered' => false,
                    'error' => 'Target participant is no longer in the meeting.',
                ];
            }

            if (!isset($room['signals'][$toPeerId]) || !is_array($room['signals'][$toPeerId])) {
                $room['signals'][$toPeerId] = [];
            }

            $room['signals'][$toPeerId][] = [
                'from' => $peerId,
                'to' => $toPeerId,
                'type' => $signalType === 'candidate' ? 'ice' : $signalType,
                'data' => $signalData,
                'timestamp' => $now,
            ];

            if (count($room['signals'][$toPeerId]) > MAX_SIGNALS_PER_PEER) {
                $room['signals'][$toPeerId] = array_slice($room['signals'][$toPeerId], -MAX_SIGNALS_PER_PEER);
            }

            return [
                'success' => true,
                'delivered' => true,
            ];
        });

        respond($response);
        break;

    case 'event':
    case 'send_event':
        $eventType = strtolower(trim((string)($body['eventType'] ?? $body['type'] ?? '')));
        $allowedEvents = ['chat', 'reaction', 'hand_raise', 'caption', 'screen_share'];

        if (!in_array($eventType, $allowedEvents, true)) {
            respond(['success' => false, 'error' => 'Unsupported meeting event type.'], 400);
        }

        $payload = isset($body['payload']) && is_array($body['payload']) ? $body['payload'] : [];

        // Validate and bound payload fields
        if ($eventType === 'chat') {
            $text = trim((string)($payload['text'] ?? ''));
            if ($text === '') {
                respond(['success' => false, 'error' => 'Chat message cannot be empty.'], 400);
            }
            $payload = [
                'text' => function_exists('mb_substr') ? mb_substr($text, 0, 1000, 'UTF-8') : substr($text, 0, 1000),
            ];
        } elseif ($eventType === 'reaction') {
            $emoji = trim((string)($payload['emoji'] ?? ''));
            $label = trim((string)($payload['label'] ?? ''));
            if ($emoji === '') {
                respond(['success' => false, 'error' => 'Reaction emoji is required.'], 400);
            }
            $payload = [
                'emoji' => function_exists('mb_substr') ? mb_substr($emoji, 0, 12, 'UTF-8') : substr($emoji, 0, 12),
                'label' => function_exists('mb_substr') ? mb_substr($label, 0, 30, 'UTF-8') : substr($label, 0, 30),
            ];
        } elseif ($eventType === 'caption') {
            $text = trim((string)($payload['text'] ?? ''));
            if ($text === '') {
                respond(['success' => false, 'error' => 'Caption text is required.'], 400);
            }
            $payload = [
                'text' => function_exists('mb_substr') ? mb_substr($text, 0, 500, 'UTF-8') : substr($text, 0, 500),
                'isFinal' => !empty($payload['isFinal']),
            ];
        } elseif ($eventType === 'hand_raise') {
            $payload = ['raised' => !empty($payload['raised'])];
        } elseif ($eventType === 'screen_share') {
            $payload = ['sharing' => !empty($payload['sharing'])];
        }

        $response = withRoomLock($roomCode, function (array &$room, float $now) use ($peerId, $eventType, $payload, $body): array {
            $senderName = sanitizeName((string)($room['participants'][$peerId]['name'] ?? $body['name'] ?? 'Google User'));

            if (isset($room['participants'][$peerId])) {
                $room['participants'][$peerId]['lastSeen'] = $now;
                if ($eventType === 'hand_raise') {
                    $room['participants'][$peerId]['handRaised'] = (bool)$payload['raised'];
                } elseif ($eventType === 'screen_share') {
                    $room['participants'][$peerId]['screenSharing'] = (bool)$payload['sharing'];
                }
            }

            $event = pushRoomEvent($room, $eventType, $peerId, $senderName, $payload);

            return [
                'success' => true,
                'event' => $event,
                'lastEventId' => (int)$room['eventSeq'],
            ];
        });

        respond($response);
        break;

    case 'leave':
        $response = withRoomLock($roomCode, function (array &$room) use ($peerId, $body): array {
            $name = sanitizeName((string)($room['participants'][$peerId]['name'] ?? $body['name'] ?? 'Participant'));
            $existed = isset($room['participants'][$peerId]);

            unset($room['participants'][$peerId]);
            unset($room['signals'][$peerId]);

            if ($existed) {
                pushRoomEvent($room, 'user_left', $peerId, $name, ['reason' => 'left']);
            }

            return [
                'success' => true,
                'removed' => $existed,
            ];
        });

        respond($response);
        break;

    default:
        respond([
            'success' => false,
            'error' => 'Unsupported action. Expected join, heartbeat, signal, event, or leave.',
        ], 400);
}
