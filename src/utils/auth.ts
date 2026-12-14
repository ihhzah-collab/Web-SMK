import { NavTab, UserRole } from '../types/sisko';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator TU',
  guru: 'Guru / Wali Kelas',
  bendahara: 'Bendahara Sekolah',
  siswa: 'Siswa / Orang Tua',
};

export const ROLE_ALLOWED_TABS: Record<UserRole, NavTab[]> = {
  admin: ['ringkasan', 'berita', 'siswa', 'guru', 'absensi', 'nilai', 'keuangan', 'jadwal', 'pengaturan'],
  guru: ['ringkasan', 'siswa', 'absensi', 'nilai', 'jadwal'],
  bendahara: ['ringkasan', 'siswa', 'keuangan', 'jadwal'],
  siswa: ['ringkasan', 'absensi', 'nilai', 'keuangan', 'jadwal'],
};

export async function hashPassword(plain: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`sisko-salt:${plain}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash when subtle crypto is unavailable
  let hash = 2166136261;
  const input = `sisko-salt:${plain}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}
