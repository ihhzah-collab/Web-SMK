import { D1Database } from './types';
import { UserRole } from '../src/types/sisko';

const PBKDF2_ITERATIONS = 100000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam

export interface DbUserRow {
  id: string;
  username: string;
  nama: string;
  role: UserRole;
  password_hash: string;
  salt: string;
  linked_student_id: string | null;
  linked_teacher_id: string | null;
  aktif: number;
  created_at: string;
}

export interface SafeUser {
  id: string;
  username: string;
  nama: string;
  role: UserRole;
  linkedStudentId?: string;
  linkedTeacherId?: string;
  aktif: boolean;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function randomHex(byteLength = 32): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPasswordPbkdf2(password: string, saltHex?: string): Promise<{ hash: string; salt: string }> {
  const salt = saltHex ?? randomHex(16);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(salt);
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return {
    hash: bytesToHex(new Uint8Array(derived)),
    salt,
  };
}

export async function verifyPasswordPbkdf2(
  password: string,
  expectedHash: string,
  saltHex: string
): Promise<boolean> {
  const { hash } = await hashPasswordPbkdf2(password, saltHex);
  return timingSafeEqualHex(hash, expectedHash);
}

export function toSafeUser(row: DbUserRow): SafeUser {
  return {
    id: row.id,
    username: row.username,
    nama: row.nama,
    role: row.role,
    linkedStudentId: row.linked_student_id ?? undefined,
    linkedTeacherId: row.linked_teacher_id ?? undefined,
    aktif: row.aktif === 1,
  };
}

export async function createSession(db: D1Database, userId: string): Promise<string> {
  const token = randomHex(32);
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  await db
    .prepare('DELETE FROM sessions WHERE expires_at < ?')
    .bind(now)
    .run();
  await db
    .prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(token, userId, expiresAt, new Date(now).toISOString())
    .run();
  return token;
}

export async function getSessionUser(db: D1Database, request: Request): Promise<SafeUser | null> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  const now = Date.now();
  const row = await db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ? AND u.aktif = 1`
    )
    .bind(token, now)
    .first<DbUserRow>();

  if (!row) return null;
  return toSafeUser(row);
}

export async function revokeSession(db: D1Database, request: Request): Promise<void> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return;
  await db.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
}
