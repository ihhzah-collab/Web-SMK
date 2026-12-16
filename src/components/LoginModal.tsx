import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, User, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { DEFAULT_USER_PRESETS } from '../hooks/useAuthStore';
import { SchoolProfile } from '../types/sisko';
import { ROLE_LABELS } from '../utils/auth';

interface LoginModalProps {
  profile: SchoolProfile;
  d1Available: boolean;
  needsAdminSetup: boolean;
  onClose: () => void;
  onLogin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onBootstrapAdmin: (input: {
    username: string;
    nama: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export function LoginModal({
  profile,
  d1Available,
  needsAdminSetup,
  onClose,
  onLogin,
  onBootstrapAdmin,
}: LoginModalProps) {
  const [username, setUsername] = useState(needsAdminSetup ? 'admin' : '');
  const [namaAdmin, setNamaAdmin] = useState('Administrator TU');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    const res =
      d1Available && needsAdminSetup
        ? await onBootstrapAdmin({ username, nama: namaAdmin, password })
        : await onLogin(username, password);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Gagal masuk ke sistem.');
      return;
    }
    onClose();
  };

  const handleQuickLogin = async (presetUsername: string, presetPass: string) => {
    setUsername(presetUsername);
    setPassword(presetPass);
    setErrorMsg('');
    setSubmitting(true);
    const res = await onLogin(presetUsername, presetPass);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Gagal masuk dengan akun demo.');
      return;
    }
    onClose();
  };

  const isFirstRunSetup = d1Available && needsAdminSetup;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {isFirstRunSetup ? 'Aktivasi Admin Pertama' : 'Masuk Portal SISKO'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{profile.namaSekolah}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela login"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isFirstRunSetup && (
          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900">
            <p className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-4 w-4 text-blue-700" />
              Cloudflare D1 Aktif — Buat Akun Administrator TU
            </p>
            <p className="mt-1 leading-relaxed text-blue-800">
              Basis data D1 siap digunakan. Tentukan kata sandi Administrator TU pertama untuk
              mengelola data sekolah dan akun Guru, Bendahara, maupun Siswa.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {isFirstRunSetup && (
            <div>
              <label htmlFor="modal-nama" className="mb-1.5 block text-xs font-medium text-slate-700">
                Nama Administrator
              </label>
              <input
                id="modal-nama"
                type="text"
                required
                value={namaAdmin}
                onChange={(e) => setNamaAdmin(e.target.value)}
                placeholder="Administrator TU"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="modal-username" className="mb-1.5 block text-xs font-medium text-slate-700">
              Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="modal-username"
                type="text"
                required
                autoFocus
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isFirstRunSetup ? 'admin' : 'admin, guru, bendahara, atau siswa'}
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="modal-password" className="mb-1.5 block text-xs font-medium text-slate-700">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="modal-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={isFirstRunSetup ? 6 : undefined}
                autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isFirstRunSetup ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting
              ? 'Memproses...'
              : isFirstRunSetup
                ? 'Aktifkan Admin & Masuk'
                : 'Masuk'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {d1Available ? (
          <div className="mt-5 border-t border-slate-200 pt-4">
            <p className="text-xs leading-relaxed text-slate-500">
              Terhubung ke basis data terpusat <span className="font-semibold text-slate-700">Cloudflare D1</span>.
              Akun Guru, Bendahara, dan Siswa dikelola oleh Administrator TU pada menu Pengaturan.
            </p>
          </div>
        ) : (
          <div className="mt-5 border-t border-slate-200 pt-4">
            <p className="text-xs font-medium text-slate-500">
              Akses Cepat Multi-Login (Mode Pratinjau Lokal)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {DEFAULT_USER_PRESETS.map((preset) => (
                <button
                  key={preset.username}
                  type="button"
                  onClick={() => handleQuickLogin(preset.username, preset.defaultPass)}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-left transition-colors hover:border-blue-400 hover:bg-blue-50/50"
                >
                  <p className="text-xs font-semibold text-slate-900">{ROLE_LABELS[preset.role]}</p>
                  <p className="mt-1 font-mono text-[11px] text-slate-600">
                    {preset.username} / {preset.defaultPass}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
