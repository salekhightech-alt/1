<?php
declare(strict_types=1);

// GITI multiplayer relay for cPanel/shared hosting.
// Endpoint is intentionally limited to the ISALEK site origin.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');
header('Vary: Origin');

$allowedOrigins = ['https://isalek.ir', 'https://www.isalek.ir'];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    if (!in_array($origin, $allowedOrigins, true)) {
        http_response_code(403);
        echo json_encode(['error' => 'origin_not_allowed']);
        exit;
    }
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if ($method === 'GET' && isset($_GET['health']) && $_GET['health'] === '1') {
    echo json_encode(['ok' => true, 'service' => 'GITI multiplayer relay', 'mode' => 'shared-hosting-polling', 'max_players' => 4]);
    exit;
}
if ($method !== 'POST') {
    http_response_code(405);
    header('Allow: GET, POST, OPTIONS');
    echo json_encode(['error' => 'method_not_allowed']);
    exit;
}

$maxBody = 16384;
$contentLength = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($contentLength > $maxBody) {
    http_response_code(413);
    echo json_encode(['error' => 'payload_too_large']);
    exit;
}
$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > $maxBody) {
    http_response_code(413);
    echo json_encode(['error' => 'payload_too_large']);
    exit;
}
$input = json_decode($raw, true);
if (!is_array($input)) $input = [];

$room = strtolower((string)($_GET['room'] ?? 'giti'));
$room = preg_replace('/[^a-z0-9_.-]/', '', $room);
$room = substr($room ?: 'giti', 0, 24);
$id = preg_replace('/[^a-z0-9]/i', '', (string)($_GET['id'] ?? ''));
$id = substr($id, 0, 12);
if ($id === '') {
    http_response_code(400);
    echo json_encode(['error' => 'missing_peer_id']);
    exit;
}

$dir = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'giti_rooms_' . substr(hash('sha256', __DIR__), 0, 12);
if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
    http_response_code(503);
    echo json_encode(['error' => 'relay_storage_unavailable']);
    exit;
}
@chmod($dir, 0700);
$file = $dir . DIRECTORY_SEPARATOR . hash('sha256', $room) . '.json';
$fp = @fopen($file, 'c+');
if (!$fp) {
    http_response_code(503);
    echo json_encode(['error' => 'relay_storage_unavailable']);
    exit;
}
if (!flock($fp, LOCK_EX)) {
    fclose($fp);
    http_response_code(503);
    echo json_encode(['error' => 'relay_busy']);
    exit;
}

try {
    rewind($fp);
    $stored = stream_get_contents($fp);
    $state = json_decode($stored ?: '', true);
    if (!is_array($state)) $state = ['seq' => 0, 'peers' => [], 'ev' => []];
    if (!isset($state['peers']) || !is_array($state['peers'])) $state['peers'] = [];
    if (!isset($state['ev']) || !is_array($state['ev'])) $state['ev'] = [];
    $now = microtime(true);

    foreach ($state['peers'] as $peerKey => $peer) {
        if (!is_array($peer) || !isset($peer['t']) || ($now - (float)$peer['t']) > 6.0) unset($state['peers'][$peerKey]);
    }

    if (!isset($state['peers'][$id]) && count($state['peers']) >= 4) {
        flock($fp, LOCK_UN);
        fclose($fp);
        echo json_encode(['full' => true, 'max_players' => 4]);
        exit;
    }

    $presence = $state['peers'][$id]['p'] ?? new stdClass();
    if (isset($input['p']) && is_array($input['p'])) {
        // Keep presence payload bounded and shallow; game sends a small flat object.
        $presence = array_slice($input['p'], 0, 32, true);
    }
    $state['peers'][$id] = ['t' => $now, 'p' => $presence];

    $events = isset($input['ev']) && is_array($input['ev']) ? array_slice($input['ev'], 0, 6) : [];
    foreach ($events as $event) {
        if (!is_array($event)) continue;
        $topic = (string)($event['topic'] ?? '');
        if (!preg_match('/^[a-z]{1,16}$/', $topic)) continue;
        $state['seq'] = (int)($state['seq'] ?? 0) + 1;
        $state['ev'][] = [
            'n' => $state['seq'],
            'id' => $id,
            'topic' => $topic,
            'data' => $event['data'] ?? null,
            't' => $now
        ];
    }
    $state['ev'] = array_values(array_filter($state['ev'], function ($event) use ($now) {
        return is_array($event) && isset($event['t']) && ($now - (float)$event['t']) < 8.0;
    }));

    $since = max(0, (int)($input['since'] ?? 0));
    $out = ['seq' => (int)$state['seq'], 'peers' => [], 'ev' => []];
    foreach ($state['peers'] as $peerId => $peer) {
        if ($peerId !== $id) $out['peers'][$peerId] = $peer['p'] ?? new stdClass();
    }
    foreach ($state['ev'] as $event) {
        if ((int)$event['n'] > $since && $event['id'] !== $id) $out['ev'][] = $event;
    }

    $encodedState = json_encode($state, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    $encodedOut = json_encode($out, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($encodedState === false || $encodedOut === false) throw new RuntimeException('json_encode_failed');
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, $encodedState);
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    echo $encodedOut;
} catch (Throwable $error) {
    flock($fp, LOCK_UN);
    fclose($fp);
    http_response_code(500);
    echo json_encode(['error' => 'relay_internal_error']);
}
