'use strict';
// GITI multiplayer WebSocket relay.
// Run: npm install && PORT=8787 node giti-server.js
// Nginx should proxy wss://isalek.ir/giti-ws to http://127.0.0.1:8787.
const { WebSocketServer, WebSocket } = require('ws');
const PORT = Number(process.env.PORT || 8787);
const MAX_PLAYERS = 4;
const MAX_PAYLOAD = 8192;
const ALLOWED_ORIGINS = new Set(['https://isalek.ir', 'https://www.isalek.ir']);
const rooms = new Map();

const wss = new WebSocketServer({
  port: PORT,
  maxPayload: MAX_PAYLOAD,
  verifyClient: (info, done) => {
    const origin = info.origin;
    if (!origin || ALLOWED_ORIGINS.has(origin)) return done(true);
    return done(false, 403, 'Origin not allowed');
  }
});

function send(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
}
function cleanRoom(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24) || 'giti';
}
function cleanId(value) {
  return String(value || '').replace(/[^a-z0-9]/gi, '').slice(0, 12);
}

wss.on('connection', (ws) => {
  ws.room = null;
  ws.peerId = null;
  ws.presence = null;
  ws.messageCount = 0;
  const rateTimer = setInterval(() => { ws.messageCount = 0; }, 1000);

  ws.on('message', (raw) => {
    if (++ws.messageCount > 60) return ws.close(1008, 'Rate limit');
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return; }
    if (!message || typeof message !== 'object') return;

    if (message.t === 'join' && !ws.room) {
      const roomCode = cleanRoom(message.room);
      const peerId = cleanId(message.id);
      if (!peerId) return ws.close(1008, 'Missing peer id');
      let room = rooms.get(roomCode);
      if (!room) { room = new Map(); rooms.set(roomCode, room); }
      if (room.has(peerId)) return ws.close(1008, 'Duplicate peer id');
      if (room.size >= MAX_PLAYERS) {
        send(ws, { t: 'full' });
        return ws.close(1008, 'Room full');
      }
      ws.room = roomCode;
      ws.peerId = peerId;
      for (const peer of room.values()) {
        if (peer.presence) send(ws, { t: 'pres', id: peer.peerId, p: peer.presence });
      }
      room.set(peerId, ws);
      return;
    }

    if (!ws.room) return;
    const room = rooms.get(ws.room);
    if (!room) return;
    if (message.t === 'pres' && message.p && typeof message.p === 'object' && !Array.isArray(message.p)) {
      ws.presence = message.p;
      for (const peer of room.values()) if (peer !== ws) send(peer, { t: 'pres', id: ws.peerId, p: message.p });
    } else if (message.t === 'emit' && /^[a-z]{1,16}$/.test(String(message.topic || ''))) {
      for (const peer of room.values()) {
        if (peer !== ws) send(peer, { t: 'emit', id: ws.peerId, topic: message.topic, data: message.data ?? null });
      }
    }
  });

  ws.on('close', () => {
    clearInterval(rateTimer);
    const room = ws.room && rooms.get(ws.room);
    if (!room) return;
    room.delete(ws.peerId);
    for (const peer of room.values()) send(peer, { t: 'left', id: ws.peerId });
    if (room.size === 0) rooms.delete(ws.room);
  });
  ws.on('error', () => {});
});

wss.on('listening', () => console.log(`GITI relay listening on :${PORT}`));
wss.on('error', (error) => { console.error('GITI relay server error:', error.message); process.exitCode = 1; });
