import { Database, RotateCcw, Save, Trash2, UserPlus, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { SchoolProfile, Student, UserAccount, UserRole } from '../types/sisko';
import { ROLE_LABELS } from '../utils/auth';

interface SettingsModuleProps {
  profile: SchoolProfile;
  students: Student[];
  users: UserAccount[];
  currentUserId: string;
  d1Available: boolean;
  onUpdateProfile: (profile: SchoolProfile) => void;
  onResetData: () => void;
  onAddUser: (input: {
    username: string;
    nama: string;
    role: UserRole;
    password: string;
    linkedStudentId?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onToggleUserActive: (id: string) => void;
  onDeleteUser: (id: string) => void;
  onResetUsers: () => Promise<void>;
}

export function SettingsModule({
  profile,
  students,
  users,
  currentUserId,
  d1Available,
  onUpdateProfile,
  onResetData,
  onAddUser,
  onToggleUserActive,
  onDeleteUser,
  onResetUsers,
}: SettingsModuleProps) {
  const [form, setForm] = useState<SchoolProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState<{
    username: string;
    nama: string;
    role: UserRole;
    password: string;
    linkedStudentId: string;
  }>({
    username: '',
    nama: '',
    role: 'guru',
    password: '',
    linkedStudentId: students[0]?.id ?? '',
  });
  const [userError, setUserError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onUpdateProfile(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setUserError('');
    const res = await onAddUser({
      username: userForm.username,
      nama: userForm.nama,
      role: userForm.role,
      password: userForm.password,
      linkedStudentId: userForm.role === 'siswa' ? userForm.linkedStudentId : undefined,
    });
    if (!res.ok) {
      setUserError(res.error ?? 'Gagal menambahkan akun.');
      return;
    }
    setUserForm({
      username: '',
      nama: '',
      role: 'guru',
      password: '',
      linkedStudentId: students[0]?.id ?? '',
    });
    setUserModalOpen(false);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
              d1Available ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            <Database className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">
              {d1Available
                ? 'Basis Data: Terhubung ke Cloudflare D1'
                : 'Basis Data: Penyimpanan Lokal Browser'}
            </p>
            <p className="text-xs text-slate-500">
              {d1Available
                ? 'Seluruh perubahan data sekolah dan akun pengguna tersimpan terpusat di SQLite Cloudflare D1.'
                : 'Untuk sinkronisasi lintas perangkat, deploy ke Cloudflare Workers dan hubungkan binding D1 (DB).'}
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="border-b border-slate-100 pb-4">
          <h3 className="text-base font-semibold text-slate-900">Identitas & Parameter Sekolah</h3>
          <p className="mt-1 text-xs text-slate-500">
            Informasi ini digunakan pada kop rapor siswa, kwitansi SPP, dan halaman masuk.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Nama Sekolah</label>
            <input
              required
              value={form.namaSekolah}
              onChange={(e) => setForm({ ...form, namaSekolah: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">NPSN</label>
            <input
              required
              value={form.npsn}
              onChange={(e) => setForm({ ...form, npsn: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Alamat Lengkap</label>
          <input
            required
            value={form.alamat}
            onChange={(e) => setForm({ ...form, alamat: e.target.value })}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Kepala Sekolah</label>
            <input
              required
              value={form.kepalaSekolah}
              onChange={(e) => setForm({ ...form, kepalaSekolah: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Tahun Ajaran</label>
              <input
                required
                value={form.tahunAjaran}
                onChange={(e) => setForm({ ...form, tahunAjaran: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Semester</label>
              <select
                value={form.semesterAktif}
                onChange={(e) =>
                  setForm({ ...form, semesterAktif: e.target.value as 'Ganjil' | 'Genap' })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">KKM Default</label>
            <input
              type="number"
              min={50}
              max={95}
              value={form.kkmDefault}
              onChange={(e) => setForm({ ...form, kkmDefault: Number(e.target.value) || 75 })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nominal SPP Bulanan (IDR)
            </label>
            <input
              type="number"
              min={0}
              step={10000}
              value={form.nominalSpp}
              onChange={(e) => setForm({ ...form, nominalSpp: Number(e.target.value) || 0 })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-xs font-medium text-emerald-700">
            {savedNotice ? 'Pengaturan sekolah berhasil disimpan.' : ''}
          </span>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            <Save className="h-4 w-4" />
            Simpan Pengaturan
          </button>
        </div>
      </form>

      {/* Multi-Login User Management */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Manajemen Akun Multi-Login
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Kelola akun pengguna dan hak akses peran (Admin, Guru, Bendahara, Siswa).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setUserError('');
              setUserModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            Tambah Akun
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Nama Pengguna</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelf = u.id === currentUserId;
                const linkedStudent = u.linkedStudentId
                  ? students.find((s) => s.id === u.linkedStudentId)
                  : null;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">
                      {u.username}
                    </td>
                    <td className="px-4 py-3 text-slate-800">
                      <span>{u.nama}</span>
                      {linkedStudent && (
                        <span className="block text-xs text-slate-400">
                          Terhubung ke: {linkedStudent.nama} ({linkedStudent.kelas})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {ROLE_LABELS[u.role]}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          u.aktif ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {u.aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {isSelf ? (
                        <span className="text-xs text-slate-400">Sedang masuk</span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleUserActive(u.id)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteUser(u.id)}
                            aria-label={`Hapus akun ${u.username}`}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Pulihkan Data Awal Sekolah</h3>
          <p className="mt-1 text-xs text-slate-500">
            {d1Available
              ? 'Mengembalikan data siswa, guru, absensi, nilai, dan tagihan ke data awal (akun pengguna tetap dipertahankan).'
              : 'Mengembalikan seluruh data siswa, guru, absensi, nilai, tagihan, dan akun bawaan.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Data Demo
        </button>
      </div>

      {/* Add User Modal */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">Tambah Akun Pengguna</h3>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Username</label>
                <input
                  required
                  value={userForm.username}
                  onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                  placeholder="Contoh: wali_xa"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nama Lengkap
                </label>
                <input
                  required
                  value={userForm.nama}
                  onChange={(e) => setUserForm({ ...userForm, nama: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Peran</label>
                  <select
                    value={userForm.role}
                    onChange={(e) =>
                      setUserForm({ ...userForm, role: e.target.value as UserRole })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="admin">Administrator TU</option>
                    <option value="guru">Guru / Wali Kelas</option>
                    <option value="bendahara">Bendahara Sekolah</option>
                    <option value="siswa">Siswa / Orang Tua</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Kata Sandi
                  </label>
                  <input
                    required
                    type="password"
                    minLength={4}
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    placeholder="Min. 4 karakter"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {userForm.role === 'siswa' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Hubungkan ke Data Siswa
                  </label>
                  <select
                    value={userForm.linkedStudentId}
                    onChange={(e) =>
                      setUserForm({ ...userForm, linkedStudentId: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama} ({s.kelas} · NIS {s.nis})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {userError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {userError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">Konfirmasi Reset Data</h3>
            <p className="mt-2 text-sm text-slate-600">
              {d1Available
                ? 'Seluruh data akademik dan keuangan di Cloudflare D1 akan dikembalikan ke setelan awal. Akun login pengguna tidak dihapus.'
                : 'Semua perubahan lokal termasuk data sekolah dan akun pengguna akan dikembalikan ke setelan awal.'}
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  onResetData();
                  await onResetUsers();
                  setConfirmResetOpen(false);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Ya, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
