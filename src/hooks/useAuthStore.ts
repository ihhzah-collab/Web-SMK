import { useCallback, useEffect, useState } from 'react';
import { UserAccount, UserRole } from '../types/sisko';
import { hashPassword } from '../utils/auth';

const USERS_KEY = 'sisko_alhikmah_users_v3';
const SESSION_KEY = 'sisko_alhikmah_session_v3';

export interface DemoAccountPreset {
  username: string;
  defaultPass: string;
  nama: string;
  role: UserRole;
  linkedStudentId?: string;
  linkedTeacherId?: string;
}

export const DEFAULT_USER_PRESETS: DemoAccountPreset[] = [
  {
    username: 'admin',
    defaultPass: 'admin123',
    nama: 'Hendra Wijaya (Admin TU)',
    role: 'admin',
  },
  {
    username: 'guru',
    defaultPass: 'guru123',
    nama: 'Dra. Ratna Kusumawati, M.Pd.',
    role: 'guru',
    linkedTeacherId: 'tch-01',
  },
  {
    username: 'bendahara',
    defaultPass: 'bendahara123',
    nama: 'Siti Rahayu, S.E.',
    role: 'bendahara',
  },
  {
    username: 'siswa',
    defaultPass: 'siswa123',
    nama: 'Aulia Putri Maharani (X DPB 1)',
    role: 'siswa',
    linkedStudentId: 'std-01',
  },
];

async function buildInitialUsers(): Promise<UserAccount[]> {
  const results: UserAccount[] = [];
  for (let i = 0; i < DEFAULT_USER_PRESETS.length; i++) {
    const preset = DEFAULT_USER_PRESETS[i];
    results.push({
      id: `usr-0${i + 1}`,
      username: preset.username,
      nama: preset.nama,
      role: preset.role,
      passwordHash: await hashPassword(preset.defaultPass),
      linkedStudentId: preset.linkedStudentId,
      linkedTeacherId: preset.linkedTeacherId,
      aktif: true,
    });
  }
  return results;
}

export function useAuthStore() {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const raw = localStorage.getItem(USERS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as UserAccount[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            if (!cancelled) {
              setUsers(parsed);
              setAuthReady(true);
            }
            return;
          }
        }
      } catch {
        // Fallback to seed accounts
      }
      const seeded = await buildInitialUsers();
      if (!cancelled) {
        setUsers(seeded);
        try {
          localStorage.setItem(USERS_KEY, JSON.stringify(seeded));
        } catch {
          // Ignore quota error
        }
        setAuthReady(true);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch {
      // Ignore storage errors
    }
  }, [users, authReady]);

  const currentUser =
    users.find((u) => u.id === currentUserId && u.aktif) ?? null;

  const login = useCallback(
    async (
      username: string,
      password: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const normalized = username.trim().toLowerCase();
      const target = users.find((u) => u.username.toLowerCase() === normalized);
      if (!target) {
        return { ok: false, error: 'Username tidak ditemukan.' };
      }
      if (!target.aktif) {
        return { ok: false, error: 'Akun ini sedang dinonaktifkan oleh administrator.' };
      }
      const hashed = await hashPassword(password);
      if (hashed !== target.passwordHash) {
        return { ok: false, error: 'Kata sandi tidak sesuai.' };
      }
      setCurrentUserId(target.id);
      try {
        localStorage.setItem(SESSION_KEY, target.id);
      } catch {
        // Ignore storage errors
      }
      return { ok: true };
    },
    [users]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const addUser = useCallback(
    async (input: {
      username: string;
      nama: string;
      role: UserRole;
      password: string;
      linkedStudentId?: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const normalized = input.username.trim().toLowerCase();
      if (!normalized || !input.nama.trim() || input.password.length < 4) {
        return { ok: false, error: 'Lengkapi username, nama, dan kata sandi minimal 4 karakter.' };
      }
      if (users.some((u) => u.username.toLowerCase() === normalized)) {
        return { ok: false, error: 'Username sudah terdaftar.' };
      }
      const passwordHash = await hashPassword(input.password);
      const newUser: UserAccount = {
        id: `usr-${Date.now()}`,
        username: normalized,
        nama: input.nama.trim(),
        role: input.role,
        passwordHash,
        linkedStudentId: input.role === 'siswa' ? input.linkedStudentId : undefined,
        aktif: true,
      };
      setUsers((prev) => [newUser, ...prev]);
      return { ok: true };
    },
    [users]
  );

  const toggleUserActive = useCallback((id: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== id) return u;
        return { ...u, aktif: !u.aktif };
      })
    );
  }, []);

  const deleteUser = useCallback((id: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== id));
  }, []);

  const resetUsersToDefault = useCallback(async () => {
    const seeded = await buildInitialUsers();
    setUsers(seeded);
  }, []);

  return {
    authReady,
    users,
    currentUser,
    login,
    logout,
    addUser,
    toggleUserActive,
    deleteUser,
    resetUsersToDefault,
  };
}
