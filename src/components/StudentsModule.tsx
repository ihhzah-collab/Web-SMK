import { Download, Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { KELAS_LIST, KelasOption, Student, StudentStatus } from '../types/sisko';
import { exportToCsv, formatTanggalIndo } from '../utils/formatters';

interface StudentsModuleProps {
  students: Student[];
  readOnly?: boolean;
  onAdd: (student: Omit<Student, 'id'>) => void;
  onUpdate: (id: string, patch: Partial<Student>) => void;
  onDelete: (id: string) => void;
}

const EMPTY_FORM: Omit<Student, 'id'> = {
  nis: '',
  nisn: '',
  nama: '',
  jenisKelamin: 'L',
  kelas: 'X TKR 1',
  tanggalLahir: '2010-01-15',
  namaWali: '',
  noHpWali: '',
  alamat: '',
  status: 'Aktif',
};

export function StudentsModule({
  students,
  readOnly = false,
  onAdd,
  onUpdate,
  onDelete,
}: StudentsModuleProps) {
  const [search, setSearch] = useState('');
  const [kelasFilter, setKelasFilter] = useState<KelasOption | 'SEMUA'>('SEMUA');
  const [statusFilter, setStatusFilter] = useState<StudentStatus | 'SEMUA'>('SEMUA');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Student, 'id'>>(EMPTY_FORM);
  const [detailStudent, setDetailStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchSearch =
        !q ||
        s.nama.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q);
      const matchKelas = kelasFilter === 'SEMUA' || s.kelas === kelasFilter;
      const matchStatus = statusFilter === 'SEMUA' || s.status === statusFilter;
      return matchSearch && matchKelas && matchStatus;
    });
  }, [students, search, kelasFilter, statusFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingId(student.id);
    setForm({
      nis: student.nis,
      nisn: student.nisn,
      nama: student.nama,
      jenisKelamin: student.jenisKelamin,
      kelas: student.kelas,
      tanggalLahir: student.tanggalLahir,
      namaWali: student.namaWali,
      noHpWali: student.noHpWali,
      alamat: student.alamat,
      status: student.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.nis.trim()) return;
    if (editingId) {
      onUpdate(editingId, form);
    } else {
      onAdd(form);
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    exportToCsv(
      'data-siswa-sisko.csv',
      ['NIS', 'NISN', 'Nama Lengkap', 'L/P', 'Kelas', 'Tanggal Lahir', 'Wali Murid', 'No HP Wali', 'Status'],
      filtered.map((s) => [
        s.nis,
        s.nisn,
        s.nama,
        s.jenisKelamin,
        s.kelas,
        s.tanggalLahir,
        s.namaWali,
        s.noHpWali,
        s.status,
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIS, atau NISN..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={kelasFilter}
            onChange={(e) => setKelasFilter(e.target.value as KelasOption | 'SEMUA')}
            aria-label="Filter Kelas"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="SEMUA">Semua Kelas</option>
            {KELAS_LIST.map((k) => (
              <option key={k} value={k}>
                Kelas {k}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['SEMUA', 'Aktif', 'Cuti', 'Lulus'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'SEMUA' ? 'Semua' : status}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            Unduh CSV
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Tambah Siswa
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-4 py-3">NIS / NISN</th>
                <th className="px-4 py-3">Nama Lengkap</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">L/P</th>
                <th className="px-4 py-3">Wali Murid</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <p className="text-sm font-medium text-slate-900">
                      Tidak ada data siswa yang sesuai
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ubah kata kunci pencarian atau tambahkan siswa baru.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((student) => (
                  <tr key={student.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      <span className="font-medium text-slate-900">{student.nis}</span> ·{' '}
                      {student.nisn}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{student.nama}</td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{student.kelas}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {student.jenisKelamin}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <span>{student.namaWali}</span>
                      <span className="block font-mono text-xs text-slate-400 tabular-nums">
                        {student.noHpWali}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          student.status === 'Aktif'
                            ? 'text-emerald-700'
                            : student.status === 'Cuti'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {student.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailStudent(student)}
                          title="Lihat detail"
                          aria-label={`Detail ${student.nama}`}
                          className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {!readOnly && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              title="Ubah data"
                              aria-label={`Edit ${student.nama}`}
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-700"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(student)}
                              title="Hapus siswa"
                              aria-label={`Hapus ${student.nama}`}
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
          <span>
            Menampilkan <strong className="font-mono text-slate-800">{filtered.length}</strong> dari{' '}
            <strong className="font-mono text-slate-800">{students.length}</strong> siswa
          </span>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {editingId ? 'Ubah Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">NIS</label>
                  <input
                    required
                    value={form.nis}
                    onChange={(e) => setForm({ ...form, nis: e.target.value })}
                    placeholder="Contoh: 260109"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">NISN</label>
                  <input
                    required
                    value={form.nisn}
                    onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                    placeholder="Contoh: 0094128409"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama Lengkap</label>
                <input
                  required
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Nama lengkap sesuai ijazah"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Kelas</label>
                  <select
                    value={form.kelas}
                    onChange={(e) => setForm({ ...form, kelas: e.target.value as KelasOption })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {KELAS_LIST.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Jenis Kelamin
                  </label>
                  <select
                    value={form.jenisKelamin}
                    onChange={(e) =>
                      setForm({ ...form, jenisKelamin: e.target.value as 'L' | 'P' })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as StudentStatus })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Lulus">Lulus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={form.tanggalLahir}
                    onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nama Orang Tua / Wali
                  </label>
                  <input
                    required
                    value={form.namaWali}
                    onChange={(e) => setForm({ ...form, namaWali: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">No. HP Wali</label>
                <input
                  required
                  value={form.noHpWali}
                  onChange={(e) => setForm({ ...form, noHpWali: e.target.value })}
                  placeholder="0812xxxxxxxx"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Alamat</label>
                <textarea
                  rows={2}
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  {editingId ? 'Simpan Perubahan' : 'Simpan Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  NIS {detailStudent.nis} · NISN {detailStudent.nisn}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  {detailStudent.nama}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailStudent(null)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Kelas</dt>
                <dd className="font-medium text-slate-900">{detailStudent.kelas}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Jenis Kelamin</dt>
                <dd className="font-medium text-slate-900">
                  {detailStudent.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Tanggal Lahir</dt>
                <dd className="font-mono text-slate-900">
                  {formatTanggalIndo(detailStudent.tanggalLahir)}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Orang Tua / Wali</dt>
                <dd className="font-medium text-slate-900">{detailStudent.namaWali}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Kontak Wali</dt>
                <dd className="font-mono text-slate-900">{detailStudent.noHpWali}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-slate-500">Alamat</dt>
                <dd className="mt-1 text-slate-900">{detailStudent.alamat || '-'}</dd>
              </div>
            </dl>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailStudent(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">Hapus Data Siswa?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Data siswa <strong>{deleteTarget.nama}</strong> beserta catatan absensi, nilai, dan
              tagihan SPP terkait akan dihapus permanen.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
