import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { WebSocket, WebSocketServer } from 'ws';

type SynthPreset = 'nocturne' | 'turquoise' | 'horizon' | 'velvet' | 'luminous' | 'prism';

interface NowPlayingSnapshot {
  trackId: string;
  title: string;
  artist: string;
  album: string;
  coverUrl?: string;
  duration: number;
  sourceType: 'synth' | 'local';
  synthPreset?: SynthPreset;
  sharedAudioUrl?: string;
  accentColor: string;
  isPlaying: boolean;
  positionSec: number;
  updatedAtMs: number;
}

interface ChatTrackSnapshot {
  trackId: string;
  title: string;
  artist: string;
  coverUrl?: string;
  accentColor: string;
  synthPreset?: SynthPreset;
  sourceType: 'synth' | 'local';
  sharedAudioUrl?: string;
  duration: number;
  isLiveInvite?: boolean;
}

interface ServerUser {
  uid: string;
  username: string;
  usernameLower: string;
  friendCode: string;
  firstName: string;
  lastName: string;
  bio: string;
  avatarUrl: string | null;
  passwordHash: string;
  passwordSalt: string;
  createdAt: number;
  lastSeenAt: number;
  broadcastPlayback: boolean;
  listeningHostUid: string | null;
  nowPlaying: NowPlayingSnapshot | null;
}

interface FriendRequestRecord {
  id: string;
  fromUid: string;
  toUid: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
  updatedAt: number;
}

interface FriendshipRecord {
  id: string;
  users: [string, string];
  createdAt: number;
}

interface ChatMessageRecord {
  id: string;
  chatId: string;
  senderUid: string;
  recipientUid: string;
  text: string;
  trackSnapshot?: ChatTrackSnapshot;
  createdAt: number;
}

interface SocialDatabase {
  users: Record<string, ServerUser>;
  friendRequests: FriendRequestRecord[];
  friendships: Record<string, FriendshipRecord>;
  messages: Record<string, ChatMessageRecord[]>;
  unreadByUser: Record<string, Record<string, number>>;
}

interface CachedAudioFile {
  id: string;
  ownerUid: string;
  mimeType: string;
  buffer: Buffer;
  createdAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_COOKIE = 'yuuki_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), '.yuuki-data');
const DB_PATH = path.join(DATA_DIR, 'social-db.json');

const VALID_SYNTH_PRESETS = new Set<SynthPreset>([
  'nocturne',
  'turquoise',
  'horizon',
  'velvet',
  'luminous',
  'prism',
]);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/flac',
]);

let db: SocialDatabase = {
  users: {},
  friendRequests: [],
  friendships: {},
  messages: {},
  unreadByUser: {},
};

const activeSockets = new Map<string, Set<WebSocket>>();
const wsTickets = new Map<string, { uid: string; expiresAt: number }>();
const sharedAudioCache = new Map<string, CachedAudioFile>();
let sharedAudioTotalBytes = 0;
const MAX_SHARED_AUDIO_BYTES = 140 * 1024 * 1024;
const MAX_SINGLE_AUDIO_BYTES = 12 * 1024 * 1024;

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveInFlight = false;
let savePending = false;

async function loadDatabase(): Promise<void> {
  try {
    await fsp.mkdir(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DB_PATH)) {
      await persistDatabaseNow();
      return;
    }
    const raw = await fsp.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SocialDatabase>;
    db = {
      users: parsed.users ?? {},
      friendRequests: Array.isArray(parsed.friendRequests) ? parsed.friendRequests : [],
      friendships: parsed.friendships ?? {},
      messages: parsed.messages ?? {},
      unreadByUser: parsed.unreadByUser ?? {},
    };
  } catch (err) {
    console.error('[Yuuki Social] Failed to load database, starting fresh:', err);
  }
}

async function persistDatabaseNow(): Promise<void> {
  if (saveInFlight) {
    savePending = true;
    return;
  }
  saveInFlight = true;
  try {
    await fsp.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = `${DB_PATH}.tmp`;
    await fsp.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    await fsp.rename(tmpPath, DB_PATH);
  } catch (err) {
    console.error('[Yuuki Social] Failed to persist database:', err);
  } finally {
    saveInFlight = false;
    if (savePending) {
      savePending = false;
      void persistDatabaseNow();
    }
  }
}

function scheduleSave(): void {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void persistDatabaseNow();
  }, 250);
}

function pairId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}__${uidB}` : `${uidB}__${uidA}`;
}

function isOnline(uid: string): boolean {
  const set = activeSockets.get(uid);
  return Boolean(set && set.size > 0);
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function normalizeUsername(raw: string): string {
  const stripped = raw.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9._-]/g, '');
  return stripped ? `@${stripped.slice(0, 28)}` : '';
}

function sanitizeAvatarDataUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > 160000) return null;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function sanitizeAssetUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/api/social/shared-audio/')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function sanitizeAccentColor(value: unknown): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim();
  }
  return '#22D3EE';
}

function sanitizeNowPlaying(raw: unknown): NowPlayingSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const trackId = cleanText(obj.trackId, 120);
  const title = cleanText(obj.title, 120);
  const artist = cleanText(obj.artist, 120);
  if (!trackId || !title) return null;

  const sourceType = obj.sourceType === 'local' ? 'local' : 'synth';
  const synthPreset =
    typeof obj.synthPreset === 'string' && VALID_SYNTH_PRESETS.has(obj.synthPreset as SynthPreset)
      ? (obj.synthPreset as SynthPreset)
      : sourceType === 'synth'
        ? 'nocturne'
        : undefined;

  const durationNum = Number(obj.duration);
  const duration = Number.isFinite(durationNum) && durationNum > 0 ? Math.min(durationNum, 86400) : 180;
  const posNum = Number(obj.positionSec);
  const positionSec = Number.isFinite(posNum) && posNum >= 0 ? Math.min(posNum, duration) : 0;

  return {
    trackId,
    title,
    artist: artist || 'Artista desconocido',
    album: cleanText(obj.album, 120) || 'Yuuki Studio',
    coverUrl: sanitizeAssetUrl(obj.coverUrl),
    duration,
    sourceType,
    synthPreset,
    sharedAudioUrl: sanitizeAssetUrl(obj.sharedAudioUrl),
    accentColor: sanitizeAccentColor(obj.accentColor),
    isPlaying: Boolean(obj.isPlaying),
    positionSec,
    updatedAtMs: Date.now(),
  };
}

function sanitizeChatTrackSnapshot(raw: unknown): ChatTrackSnapshot | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const trackId = cleanText(obj.trackId, 120);
  const title = cleanText(obj.title, 120);
  if (!trackId || !title) return undefined;
  const sourceType = obj.sourceType === 'local' ? 'local' : 'synth';
  const synthPreset =
    typeof obj.synthPreset === 'string' && VALID_SYNTH_PRESETS.has(obj.synthPreset as SynthPreset)
      ? (obj.synthPreset as SynthPreset)
      : sourceType === 'synth'
        ? 'nocturne'
        : undefined;
  const durationNum = Number(obj.duration);
  const duration = Number.isFinite(durationNum) && durationNum > 0 ? Math.min(durationNum, 86400) : 180;

  return {
    trackId,
    title,
    artist: cleanText(obj.artist, 120) || 'Yuuki Artist',
    coverUrl: sanitizeAssetUrl(obj.coverUrl),
    accentColor: sanitizeAccentColor(obj.accentColor),
    synthPreset,
    sourceType,
    sharedAudioUrl: sanitizeAssetUrl(obj.sharedAudioUrl),
    duration,
    isLiveInvite: Boolean(obj.isLiveInvite),
  };
}

function generateFriendCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const existingCodes = new Set(Object.values(db.users).map((u) => u.friendCode));
  for (let attempt = 0; attempt < 25; attempt++) {
    let suffix = '';
    const bytes = crypto.randomBytes(4);
    for (let i = 0; i < 4; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    const candidate = `YUUKI-${suffix}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `YUUKI-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function hashPassword(password: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function signSessionToken(uid: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid, exp: Date.now() + SESSION_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string | undefined): string | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.exp || parsed.exp < Date.now()) return null;
    if (!db.users[parsed.uid]) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isHttpsRequest(req: Request | http.IncomingMessage): boolean {
  const expressReq = req as Request;
  if (typeof expressReq.secure === 'boolean' && expressReq.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim() === 'https';
  }
  return false;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${maxAgeSec}`,
  ];
  if (https) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  const parts = [`${SESSION_COOKIE}=`, 'HttpOnly', 'Path=/', 'Max-Age=0'];
  if (https) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function getAuthenticatedUid(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const uid = verifySessionToken(token);
    if (uid) return uid;
  }
  const cookies = parseCookies(req.headers.cookie);
  return verifySessionToken(cookies[SESSION_COOKIE]);
}

function getAllowedCorsOrigins(req: Request): Set<string> {
  const allowed = new Set<string>(['https://appassets.androidplatform.net']);
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }
  const host = ((req.headers['x-forwarded-host'] as string | undefined) || req.headers.host || '')
    .split(',')[0]
    .trim();
  if (host) {
    allowed.add(`https://${host}`);
    allowed.add(`http://${host}`);
  }
  return allowed;
}

function applySocialCors(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (typeof origin === 'string' && getAllowedCorsOrigins(req).has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
}

function verifyMutationOrigin(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const origin = req.headers.origin;
  if (origin === 'https://appassets.androidplatform.net') {
    next();
    return;
  }
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host.split(',')[0].trim()) {
        next();
        return;
      }
    } catch {
      res.status(403).json({ error: 'Origen no permitido.' });
      return;
    }
  }
  if (req.headers['x-requested-with'] === 'YuukiSong') {
    next();
    return;
  }
  res.status(403).json({ error: 'Solicitud rechazada por verificación de origen.' });
}

function toPublicUser(user: ServerUser, includeNowPlaying = true): Record<string, unknown> {
  return {
    uid: user.uid,
    username: user.username,
    friendCode: user.friendCode,
    firstName: user.firstName,
    lastName: user.lastName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    online: isOnline(user.uid),
    lastSeenAt: user.lastSeenAt,
    broadcastPlayback: user.broadcastPlayback,
    listeningHostUid: user.listeningHostUid,
    nowPlaying: includeNowPlaying && user.broadcastPlayback ? user.nowPlaying : null,
  };
}

function areFriends(uidA: string, uidB: string): boolean {
  return Boolean(db.friendships[pairId(uidA, uidB)]);
}

function getFriendUids(uid: string): string[] {
  const result: string[] = [];
  for (const rel of Object.values(db.friendships)) {
    if (rel.users[0] === uid) result.push(rel.users[1]);
    else if (rel.users[1] === uid) result.push(rel.users[0]);
  }
  return result;
}

function buildBootstrapPayload(uid: string): Record<string, unknown> | null {
  const me = db.users[uid];
  if (!me) return null;

  const friendSummaries = getFriendUids(uid)
    .map((fUid) => {
      const friend = db.users[fUid];
      if (!friend) return null;
      const rel = db.friendships[pairId(uid, fUid)];
      const unreadCount = db.unreadByUser[uid]?.[fUid] ?? 0;
      return {
        ...toPublicUser(friend, true),
        friendshipCreatedAt: rel?.createdAt ?? Date.now(),
        unreadCount,
        isListeningToMe: friend.listeningHostUid === uid,
      };
    })
    .filter(Boolean);

  const incomingRequests = db.friendRequests
    .filter((r) => r.toUid === uid && r.status === 'pending')
    .map((r) => {
      const fromUser = db.users[r.fromUid];
      const toUser = db.users[r.toUid];
      if (!fromUser || !toUser) return null;
      return {
        ...r,
        fromUser: toPublicUser(fromUser, false),
        toUser: toPublicUser(toUser, false),
      };
    })
    .filter(Boolean);

  const outgoingRequests = db.friendRequests
    .filter((r) => r.fromUid === uid && r.status === 'pending')
    .map((r) => {
      const fromUser = db.users[r.fromUid];
      const toUser = db.users[r.toUid];
      if (!fromUser || !toUser) return null;
      return {
        ...r,
        fromUser: toPublicUser(fromUser, false),
        toUser: toPublicUser(toUser, false),
      };
    })
    .filter(Boolean);

  const listeners = getFriendUids(uid)
    .map((fUid) => db.users[fUid])
    .filter((f): f is ServerUser => Boolean(f && f.listeningHostUid === uid && isOnline(f.uid)))
    .map((f) => toPublicUser(f, false));

  return {
    me: {
      ...toPublicUser(me, true),
      nowPlaying: me.nowPlaying,
    },
    friends: friendSummaries,
    incomingRequests,
    outgoingRequests,
    listeners,
  };
}

function sendToUser(uid: string, event: string, payload: unknown): void {
  const sockets = activeSockets.get(uid);
  if (!sockets || sockets.size === 0) return;
  const serialized = JSON.stringify({ event, payload });
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

function broadcastToFriends(uid: string, event: string, payload: unknown): void {
  const friends = getFriendUids(uid);
  for (const fUid of friends) {
    sendToUser(fUid, event, payload);
  }
}

function notifyListenersUpdate(hostUid: string): void {
  const listeners = getFriendUids(hostUid)
    .map((fUid) => db.users[fUid])
    .filter((f): f is ServerUser => Boolean(f && f.listeningHostUid === hostUid && isOnline(f.uid)))
    .map((f) => toPublicUser(f, false));

  sendToUser(hostUid, 'listeners:update', { listeners });
  broadcastToFriends(hostUid, 'friend:updated', {
    user: toPublicUser(db.users[hostUid], true),
  });
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const uid = getAuthenticatedUid(req);
  if (!uid) {
    res.status(401).json({ error: 'Inicia sesión para continuar.' });
    return;
  }
  (req as Request & { authUid: string }).authUid = uid;
  next();
}

async function startServer(): Promise<void> {
  await loadDatabase();

  const app = express();
  app.set('trust proxy', 1);

  app.use('/api/social', applySocialCors);

  // Raw audio upload endpoint MUST come before express.json()
  app.post(
    '/api/social/shared-audio',
    verifyMutationOrigin,
    requireAuth,
    express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '12mb' }),
    (req: Request, res: Response) => {
      const uid = (req as Request & { authUid: string }).authUid;
      const rawMime = (req.headers['content-type'] || 'audio/mpeg').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_AUDIO_MIMES.has(rawMime)) {
        res.status(400).json({ error: 'Formato de audio no compatible para transmisión en vivo.' });
        return;
      }
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        res.status(400).json({ error: 'Archivo de audio vacío.' });
        return;
      }
      if (buf.length > MAX_SINGLE_AUDIO_BYTES) {
        res.status(413).json({ error: 'El audio supera el límite de 12 MB para compartir en vivo.' });
        return;
      }

      // Evict oldest cached audio entries if cache exceeds limit
      while (sharedAudioTotalBytes + buf.length > MAX_SHARED_AUDIO_BYTES && sharedAudioCache.size > 0) {
        const oldestKey = sharedAudioCache.keys().next().value;
        if (!oldestKey) break;
        const removed = sharedAudioCache.get(oldestKey);
        if (removed) sharedAudioTotalBytes -= removed.buffer.length;
        sharedAudioCache.delete(oldestKey);
      }

      const id = crypto.randomUUID();
      sharedAudioCache.set(id, {
        id,
        ownerUid: uid,
        mimeType: rawMime,
        buffer: buf,
        createdAt: Date.now(),
      });
      sharedAudioTotalBytes += buf.length;

      res.json({ sharedAudioUrl: `/api/social/shared-audio/${id}` });
    }
  );

  app.get('/api/social/shared-audio/:audioId', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const audioId = cleanText(req.params.audioId, 80);
    const entry = sharedAudioCache.get(audioId);
    if (!entry) {
      res.status(404).json({ error: 'Audio en vivo no disponible.' });
      return;
    }
    if (entry.ownerUid !== uid && !areFriends(uid, entry.ownerUid)) {
      res.status(403).json({ error: 'Solo los amigos pueden escuchar este audio.' });
      return;
    }
    res.setHeader('Content-Type', entry.mimeType);
    res.setHeader('Content-Length', String(entry.buffer.length));
    res.setHeader('Accept-Ranges', 'none');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.send(entry.buffer);
  });

  app.use(express.json({ limit: '512kb' }));
  app.use('/api/social', verifyMutationOrigin);

  app.get('/api/social/health', (_req: Request, res: Response) => {
    res.json({ ok: true, users: Object.keys(db.users).length });
  });

  app.post('/api/social/register', (req: Request, res: Response) => {
    const firstName = cleanText(req.body?.firstName, 40) || 'Yuuki';
    const lastName = cleanText(req.body?.lastName, 40) || 'Listener';
    const rawUsername = cleanText(req.body?.username, 32);
    const username = normalizeUsername(rawUsername);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const bio = cleanText(req.body?.bio, 120) || 'Feel the music, live the moment.';
    const avatarUrl = sanitizeAvatarDataUrl(req.body?.avatarUrl);

    if (!username || username.length < 3) {
      res.status(400).json({ error: 'El nombre de usuario debe tener al menos 2 letras.' });
      return;
    }
    if (password.length < 4 || password.length > 100) {
      res.status(400).json({ error: 'La contraseña debe tener entre 4 y 100 caracteres.' });
      return;
    }

    const usernameLower = username.toLowerCase();
    const conflict = Object.values(db.users).find((u) => u.usernameLower === usernameLower);
    if (conflict) {
      res.status(409).json({ error: `El usuario ${username} ya existe. Inicia sesión o elige otro.` });
      return;
    }

    const uid = crypto.randomUUID();
    const { hash, salt } = hashPassword(password);
    const user: ServerUser = {
      uid,
      username,
      usernameLower,
      friendCode: generateFriendCode(),
      firstName,
      lastName,
      bio,
      avatarUrl,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: Date.now(),
      lastSeenAt: Date.now(),
      broadcastPlayback: true,
      listeningHostUid: null,
      nowPlaying: null,
    };

    db.users[uid] = user;
    scheduleSave();

    const token = signSessionToken(uid);
    setSessionCookie(req, res, token);

    const bootstrap = buildBootstrapPayload(uid);
    res.status(201).json({ ...bootstrap, token });
  });

  app.post('/api/social/login', (req: Request, res: Response) => {
    const identifier = cleanText(req.body?.identifier, 40);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Ingresa tu usuario o código y tu contraseña.' });
      return;
    }

    const idUpper = identifier.toUpperCase();
    const idUserLower = normalizeUsername(identifier).toLowerCase();

    const user = Object.values(db.users).find(
      (u) => u.friendCode.toUpperCase() === idUpper || u.usernameLower === idUserLower
    );

    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Usuario/código o contraseña incorrectos.' });
      return;
    }

    user.lastSeenAt = Date.now();
    scheduleSave();

    const token = signSessionToken(user.uid);
    setSessionCookie(req, res, token);

    const bootstrap = buildBootstrapPayload(user.uid);
    res.json({ ...bootstrap, token });
  });

  app.post('/api/social/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/social/me', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const bootstrap = buildBootstrapPayload(uid);
    if (!bootstrap) {
      res.status(404).json({ error: 'Cuenta no encontrada.' });
      return;
    }
    const token = signSessionToken(uid);
    res.json({ ...bootstrap, token });
  });

  app.post('/api/social/ws-ticket', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const ticket = crypto.randomBytes(24).toString('hex');
    wsTickets.set(ticket, { uid, expiresAt: Date.now() + 60_000 });
    res.json({ ticket });
  });

  app.patch('/api/social/profile', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const user = db.users[uid];
    if (!user) {
      res.status(404).json({ error: 'Cuenta no encontrada.' });
      return;
    }

    if (typeof req.body?.firstName === 'string') {
      user.firstName = cleanText(req.body.firstName, 40) || user.firstName;
    }
    if (typeof req.body?.lastName === 'string') {
      user.lastName = cleanText(req.body.lastName, 40) || user.lastName;
    }
    if (typeof req.body?.bio === 'string') {
      user.bio = cleanText(req.body.bio, 120) || 'Feel the music, live the moment.';
    }
    if (typeof req.body?.username === 'string') {
      const nextUsername = normalizeUsername(req.body.username);
      if (nextUsername.length >= 3) {
        const lower = nextUsername.toLowerCase();
        const conflict = Object.values(db.users).find(
          (u) => u.uid !== uid && u.usernameLower === lower
        );
        if (conflict) {
          res.status(409).json({ error: `El usuario ${nextUsername} ya está en uso.` });
          return;
        }
        user.username = nextUsername;
        user.usernameLower = lower;
      }
    }
    if (req.body?.avatarUrl === null) {
      user.avatarUrl = null;
    } else if (typeof req.body?.avatarUrl === 'string') {
      const sanitized = sanitizeAvatarDataUrl(req.body.avatarUrl);
      if (sanitized) user.avatarUrl = sanitized;
    }
    if (typeof req.body?.broadcastPlayback === 'boolean') {
      user.broadcastPlayback = req.body.broadcastPlayback;
    }

    scheduleSave();
    const publicMe = toPublicUser(user, true);
    broadcastToFriends(uid, 'friend:updated', { user: publicMe });
    res.json({ me: { ...publicMe, nowPlaying: user.nowPlaying } });
  });

  app.get('/api/social/search', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const rawQuery = cleanText(req.query.q, 60).toLowerCase();
    const normalizedHandle = rawQuery.replace(/^@+/, '');

    const matches = Object.values(db.users)
      .filter((u) => {
        if (u.uid === uid) return false;
        if (!rawQuery) return true;
        return (
          u.friendCode.toLowerCase().includes(rawQuery) ||
          u.usernameLower.includes(normalizedHandle) ||
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(rawQuery)
        );
      })
      .slice(0, 20)
      .map((u) => {
        let relationship: 'friend' | 'pending_sent' | 'pending_received' | 'none' = 'none';
        let pendingRequestId: string | undefined;

        if (areFriends(uid, u.uid)) {
          relationship = 'friend';
        } else {
          const sent = db.friendRequests.find(
            (r) => r.fromUid === uid && r.toUid === u.uid && r.status === 'pending'
          );
          if (sent) {
            relationship = 'pending_sent';
            pendingRequestId = sent.id;
          } else {
            const received = db.friendRequests.find(
              (r) => r.fromUid === u.uid && r.toUid === uid && r.status === 'pending'
            );
            if (received) {
              relationship = 'pending_received';
              pendingRequestId = received.id;
            }
          }
        }

        return {
          ...toPublicUser(u, false),
          relationship,
          pendingRequestId,
        };
      });

    res.json({ results: matches });
  });

  app.post('/api/social/friends/request', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const targetUid = cleanText(req.body?.targetUid, 80);
    const codeOrUsername = cleanText(req.body?.codeOrUsername, 40);

    let target: ServerUser | undefined = targetUid ? db.users[targetUid] : undefined;
    if (!target && codeOrUsername) {
      const upper = codeOrUsername.toUpperCase();
      const handleLower = normalizeUsername(codeOrUsername).toLowerCase();
      target = Object.values(db.users).find(
        (u) => u.friendCode.toUpperCase() === upper || u.usernameLower === handleLower
      );
    }

    if (!target) {
      res.status(404).json({ error: 'No se encontró ningún usuario con ese código o usuario.' });
      return;
    }
    if (target.uid === uid) {
      res.status(400).json({ error: 'No puedes agregarte a ti mismo.' });
      return;
    }
    if (areFriends(uid, target.uid)) {
      res.status(409).json({ error: 'Ya son amigos.' });
      return;
    }

    // Check if target already sent us a pending request -> auto accept!
    const reversePending = db.friendRequests.find(
      (r) => r.fromUid === target!.uid && r.toUid === uid && r.status === 'pending'
    );
    if (reversePending) {
      reversePending.status = 'accepted';
      reversePending.updatedAt = Date.now();
      const relId = pairId(uid, target.uid);
      db.friendships[relId] = {
        id: relId,
        users: uid < target.uid ? [uid, target.uid] : [target.uid, uid],
        createdAt: Date.now(),
      };
      scheduleSave();

      const meBootstrap = buildBootstrapPayload(uid);
      const targetBootstrap = buildBootstrapPayload(target.uid);
      sendToUser(target.uid, 'sync:refresh', targetBootstrap);
      sendToUser(uid, 'sync:refresh', meBootstrap);
      res.json({ status: 'accepted', bootstrap: meBootstrap });
      return;
    }

    const existing = db.friendRequests.find(
      (r) => r.fromUid === uid && r.toUid === target!.uid && r.status === 'pending'
    );
    if (existing) {
      res.status(409).json({ error: 'Ya enviaste una solicitud a este usuario.' });
      return;
    }

    const requestRecord: FriendRequestRecord = {
      id: crypto.randomUUID(),
      fromUid: uid,
      toUid: target.uid,
      status: 'pending',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    db.friendRequests.unshift(requestRecord);
    scheduleSave();

    const populated = {
      ...requestRecord,
      fromUser: toPublicUser(db.users[uid], false),
      toUser: toPublicUser(target, false),
    };

    sendToUser(target.uid, 'friend:request', { request: populated });
    sendToUser(uid, 'friend:request_sent', { request: populated });
    res.status(201).json({ status: 'pending', request: populated });
  });

  app.post('/api/social/friends/respond', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const requestId = cleanText(req.body?.requestId, 80);
    const action = req.body?.action === 'accept' ? 'accept' : 'decline';

    const record = db.friendRequests.find((r) => r.id === requestId);
    if (!record || record.toUid !== uid || record.status !== 'pending') {
      res.status(404).json({ error: 'Solicitud no encontrada o ya respondida.' });
      return;
    }

    record.status = action === 'accept' ? 'accepted' : 'declined';
    record.updatedAt = Date.now();

    if (action === 'accept') {
      const relId = pairId(record.fromUid, record.toUid);
      if (!db.friendships[relId]) {
        db.friendships[relId] = {
          id: relId,
          users:
            record.fromUid < record.toUid
              ? [record.fromUid, record.toUid]
              : [record.toUid, record.fromUid],
          createdAt: Date.now(),
        };
      }
    }

    scheduleSave();

    const myPayload = buildBootstrapPayload(uid);
    const otherPayload = buildBootstrapPayload(record.fromUid);
    sendToUser(record.fromUid, 'sync:refresh', otherPayload);
    sendToUser(uid, 'sync:refresh', myPayload);

    res.json({ ok: true, action, bootstrap: myPayload });
  });

  app.delete('/api/social/friends/:friendUid', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const friendUid = cleanText(req.params.friendUid, 80);
    const relId = pairId(uid, friendUid);

    if (!db.friendships[relId]) {
      res.status(404).json({ error: 'Amistad no encontrada.' });
      return;
    }

    delete db.friendships[relId];
    if (db.users[uid]?.listeningHostUid === friendUid) {
      db.users[uid].listeningHostUid = null;
    }
    if (db.users[friendUid]?.listeningHostUid === uid) {
      db.users[friendUid].listeningHostUid = null;
    }
    scheduleSave();

    sendToUser(friendUid, 'sync:refresh', buildBootstrapPayload(friendUid));
    sendToUser(uid, 'sync:refresh', buildBootstrapPayload(uid));
    res.json({ ok: true });
  });

  app.get('/api/social/chats/:friendUid', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const friendUid = cleanText(req.params.friendUid, 80);

    if (!areFriends(uid, friendUid)) {
      res.status(403).json({ error: 'Solo puedes ver chats de tus amigos.' });
      return;
    }

    const chatId = pairId(uid, friendUid);
    if (db.unreadByUser[uid]) {
      db.unreadByUser[uid][friendUid] = 0;
      scheduleSave();
    }

    res.json({
      chatId,
      messages: db.messages[chatId] ?? [],
    });
  });

  app.post('/api/social/chats/:friendUid/read', requireAuth, (req: Request, res: Response) => {
    const uid = (req as Request & { authUid: string }).authUid;
    const friendUid = cleanText(req.params.friendUid, 80);
    if (db.unreadByUser[uid]) {
      db.unreadByUser[uid][friendUid] = 0;
      scheduleSave();
    }
    res.json({ ok: true });
  });

  // Frontend Vite middleware in dev, static dist in production (or when vite is omitted)
  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(distIndex);
    });
  } else {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch {
      if (fs.existsSync(distIndex)) {
        app.use(express.static(distDir));
        app.get('*', (_req: Request, res: Response) => {
          res.sendFile(distIndex);
        });
      }
    }
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (reqUrl.pathname !== '/ws') {
      socket.destroy();
      return;
    }

    let uid: string | null = null;
    const ticket = reqUrl.searchParams.get('ticket');
    if (ticket) {
      const entry = wsTickets.get(ticket);
      wsTickets.delete(ticket);
      if (entry && entry.expiresAt >= Date.now() && db.users[entry.uid]) {
        uid = entry.uid;
      }
    }

    if (!uid) {
      const cookies = parseCookies(req.headers.cookie);
      uid = verifySessionToken(cookies[SESSION_COOKIE]);
    }

    if (!uid) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, uid);
    });
  });

  wss.on('connection', (ws: WebSocket, uid: string) => {
    const user = db.users[uid];
    if (!user) {
      ws.close();
      return;
    }

    let userSet = activeSockets.get(uid);
    const wasOffline = !userSet || userSet.size === 0;
    if (!userSet) {
      userSet = new Set<WebSocket>();
      activeSockets.set(uid, userSet);
    }
    userSet.add(ws);
    user.lastSeenAt = Date.now();

    // Send initial full state
    const bootstrap = buildBootstrapPayload(uid);
    if (bootstrap) {
      ws.send(JSON.stringify({ event: 'sync:init', payload: bootstrap }));
    }

    if (wasOffline) {
      broadcastToFriends(uid, 'friend:presence', {
        uid,
        online: true,
        lastSeenAt: user.lastSeenAt,
      });
    }

    ws.on('message', (rawData) => {
      let msg: { event?: string; payload?: Record<string, unknown> };
      try {
        msg = JSON.parse(String(rawData)) as { event?: string; payload?: Record<string, unknown> };
      } catch {
        return;
      }

      const eventName = msg.event;
      const payload = msg.payload ?? {};
      const currentUser = db.users[uid];
      if (!currentUser) return;

      if (eventName === 'playback:update') {
        const snap = sanitizeNowPlaying(payload.nowPlaying);
        currentUser.nowPlaying = snap;
        currentUser.lastSeenAt = Date.now();
        scheduleSave();

        const effective = currentUser.broadcastPlayback ? snap : null;
        broadcastToFriends(uid, 'friend:playback', {
          uid,
          nowPlaying: effective,
        });
        return;
      }

      if (eventName === 'playback:toggle-broadcast') {
        const enabled = Boolean(payload.enabled);
        currentUser.broadcastPlayback = enabled;
        scheduleSave();
        sendToUser(uid, 'me:broadcast', { broadcastPlayback: enabled });
        broadcastToFriends(uid, 'friend:playback', {
          uid,
          nowPlaying: enabled ? currentUser.nowPlaying : null,
        });
        return;
      }

      if (eventName === 'listen:join') {
        const hostUid = cleanText(payload.hostUid, 80);
        if (!hostUid || !areFriends(uid, hostUid)) return;
        const host = db.users[hostUid];
        if (!host) return;

        const prevHost = currentUser.listeningHostUid;
        currentUser.listeningHostUid = hostUid;
        scheduleSave();

        if (prevHost && prevHost !== hostUid) {
          notifyListenersUpdate(prevHost);
        }
        notifyListenersUpdate(hostUid);

        sendToUser(uid, 'listen:host-state', {
          hostUid,
          nowPlaying: host.broadcastPlayback ? host.nowPlaying : null,
          hostName: `${host.firstName} ${host.lastName}`,
        });
        return;
      }

      if (eventName === 'listen:leave') {
        const prevHost = currentUser.listeningHostUid;
        currentUser.listeningHostUid = null;
        scheduleSave();
        if (prevHost) {
          notifyListenersUpdate(prevHost);
        }
        return;
      }

      if (eventName === 'chat:send') {
        const toUid = cleanText(payload.toUid, 80);
        if (!toUid || !areFriends(uid, toUid)) return;
        const text = cleanText(payload.text, 1000);
        const trackSnapshot = sanitizeChatTrackSnapshot(payload.trackSnapshot);
        if (!text && !trackSnapshot) return;

        const clientMsgId = cleanText(payload.id, 80) || crypto.randomUUID();
        const chatId = pairId(uid, toUid);
        const list = db.messages[chatId] ?? (db.messages[chatId] = []);

        if (list.some((m) => m.id === clientMsgId)) {
          return;
        }

        const record: ChatMessageRecord = {
          id: clientMsgId,
          chatId,
          senderUid: uid,
          recipientUid: toUid,
          text,
          trackSnapshot,
          createdAt: Date.now(),
        };

        list.push(record);
        if (list.length > 250) {
          db.messages[chatId] = list.slice(-250);
        }

        if (!db.unreadByUser[toUid]) db.unreadByUser[toUid] = {};
        db.unreadByUser[toUid][uid] = (db.unreadByUser[toUid][uid] ?? 0) + 1;

        scheduleSave();
        sendToUser(uid, 'chat:message', { message: record });
        sendToUser(toUid, 'chat:message', { message: record });
        return;
      }

      if (eventName === 'chat:typing') {
        const toUid = cleanText(payload.toUid, 80);
        if (!toUid || !areFriends(uid, toUid)) return;
        sendToUser(toUid, 'chat:typing', {
          fromUid: uid,
          isTyping: Boolean(payload.isTyping),
        });
        return;
      }

      if (eventName === 'listen:invite') {
        const toUid = cleanText(payload.toUid, 80);
        if (!toUid || !areFriends(uid, toUid)) return;
        const snap = currentUser.nowPlaying;
        if (!snap) return;

        const chatId = pairId(uid, toUid);
        const list = db.messages[chatId] ?? (db.messages[chatId] = []);
        const record: ChatMessageRecord = {
          id: crypto.randomUUID(),
          chatId,
          senderUid: uid,
          recipientUid: toUid,
          text: `${currentUser.firstName} te invitó a escuchar "${snap.title}" juntos en vivo.`,
          trackSnapshot: {
            trackId: snap.trackId,
            title: snap.title,
            artist: snap.artist,
            coverUrl: snap.coverUrl,
            accentColor: snap.accentColor,
            synthPreset: snap.synthPreset,
            sourceType: snap.sourceType,
            sharedAudioUrl: snap.sharedAudioUrl,
            duration: snap.duration,
            isLiveInvite: true,
          },
          createdAt: Date.now(),
        };

        list.push(record);
        if (list.length > 250) db.messages[chatId] = list.slice(-250);
        if (!db.unreadByUser[toUid]) db.unreadByUser[toUid] = {};
        db.unreadByUser[toUid][uid] = (db.unreadByUser[toUid][uid] ?? 0) + 1;
        scheduleSave();

        sendToUser(uid, 'chat:message', { message: record });
        sendToUser(toUid, 'chat:message', { message: record });
        sendToUser(toUid, 'listen:invited', {
          fromUser: toPublicUser(currentUser, true),
          message: record,
        });
      }
    });

    ws.on('close', () => {
      const set = activeSockets.get(uid);
      if (set) {
        set.delete(ws);
        if (set.size === 0) {
          activeSockets.delete(uid);
          const u = db.users[uid];
          if (u) {
            u.lastSeenAt = Date.now();
            const prevHost = u.listeningHostUid;
            u.listeningHostUid = null;
            scheduleSave();
            if (prevHost) {
              notifyListenersUpdate(prevHost);
            }
            broadcastToFriends(uid, 'friend:presence', {
              uid,
              online: false,
              lastSeenAt: u.lastSeenAt,
            });
          }
        }
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Yuuki Song] HTTP + WebSocket server running at http://0.0.0.0:${PORT}`);
  });
}

void startServer();
