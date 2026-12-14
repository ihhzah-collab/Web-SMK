import { Eye, EyeOff, Newspaper, Pencil, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { TODAY_ISO } from '../data/seedData';
import { NewsCategory, SchoolNews } from '../types/sisko';
import { formatTanggalIndo } from '../utils/formatters';

interface NewsModuleProps {
  news: SchoolNews[];
  onAdd: (item: Omit<SchoolNews, 'id'>) => void;
  onUpdate: (id: string, patch: Partial<SchoolNews>) => void;
  onDelete: (id: string) => void;
  onPreviewPublic: () => void;
}

const IMAGE_PRESETS = [
  {
    label: 'Penghargaan & Prestasi Siswa',
    url: '/src/assets/images/news_sports_ceremony_1797261765844.jpg',
  },
  {
    label: 'Kegiatan Laboratorium Sains',
    url: '/src/assets/images/news_science_olympiad_1797261765730.jpg',
  },
  {
    label: 'Perpustakaan & Literasi Sekolah',
    url: '/src/assets/images/news_library_study_1797261766961.jpg',
  },
  {
    label: 'Gedung Utama Kampus Sekolah',
    url: '/src/assets/images/sisko_campus_banner_1797260640953.jpg',
  },
];

const EMPTY_FORM: Omit<SchoolNews, 'id'> = {
  judul: '',
  ringkasan: '',
  konten: '',
  kategori: 'Berita',
  tanggal: TODAY_ISO,
  penulis: 'Humas Sekolah',
  gambarUrl: IMAGE_PRESETS[0].url,
  unggulan: false,
  terbit: true,
};

export function NewsModule({
  news,
  onAdd,
  onUpdate,
  onDelete,
  onPreviewPublic,
}: NewsModuleProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<NewsCategory | 'SEMUA'>('SEMUA');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<SchoolNews, 'id'>>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<SchoolNews | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return news.filter((item) => {
      const matchSearch =
        !q ||
        item.judul.toLowerCase().includes(q) ||
        item.ringkasan.toLowerCase().includes(q) ||
        item.penulis.toLowerCase().includes(q);
      const matchCat = catFilter === 'SEMUA' || item.kategori === catFilter;
      return matchSearch && matchCat;
    });
  }, [news, search, catFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, tanggal: TODAY_ISO });
    setModalOpen(true);
  };

  const openEdit = (item: SchoolNews) => {
    setEditingId(item.id);
    setForm({
      judul: item.judul,
      ringkasan: item.ringkasan,
      konten: item.konten,
      kategori: item.kategori,
      tanggal: item.tanggal,
      penulis: item.penulis,
      gambarUrl: item.gambarUrl,
      unggulan: item.unggulan,
      terbit: item.terbit,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.judul.trim() || !form.ringkasan.trim()) return;
    if (editingId) {
      onUpdate(editingId, form);
    } else {
      onAdd(form);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau penulis berita..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['SEMUA', 'Berita', 'Prestasi', 'Agenda', 'PPDB'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  catFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'SEMUA' ? 'Semua' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onPreviewPublic}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Eye className="h-4 w-4" />
            Lihat Halaman Depan
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Tulis Berita
          </button>
        </div>
      </div>

      {/* News List Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-4 py-3">Berita & Informasi</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Status Tayang</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500">
                    Belum ada berita sekolah yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                          {item.gambarUrl ? (
                            <img
                              src={item.gambarUrl}
                              alt={item.judul}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Newspaper className="h-5 w-5 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-md">
                          <p className="font-medium text-slate-900">
                            {item.judul}
                            {item.unggulan && (
                              <span className="ml-2 text-xs font-semibold text-blue-700">
                                · Berita Utama
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {item.ringkasan}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {item.kategori}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatTanggalIndo(item.tanggal)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onUpdate(item.id, { terbit: !item.terbit })}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          item.terbit ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {item.terbit ? (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Tayang
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Draf
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onUpdate(item.id, { unggulan: true, terbit: true })}
                          title="Jadikan berita utama di halaman depan"
                          aria-label={`Jadikan utama ${item.judul}`}
                          className={`rounded-md p-2 transition-colors ${
                            item.unggulan
                              ? 'text-amber-600 bg-amber-50'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-amber-600'
                          }`}
                        >
                          <Star className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.judul}`}
                          className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Hapus ${item.judul}`}
                          className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit News Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {editingId ? 'Ubah Berita Sekolah' : 'Tulis Berita & Informasi Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Judul Berita / Informasi
                </label>
                <input
                  required
                  value={form.judul}
                  onChange={(e) => setForm({ ...form, judul: e.target.value })}
                  placeholder="Contoh: Jadwal Pembagian Rapor Semester Ganjil..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Kategori</label>
                  <select
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value as NewsCategory })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Berita">Berita</option>
                    <option value="Prestasi">Prestasi</option>
                    <option value="Agenda">Agenda</option>
                    <option value="PPDB">PPDB</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={form.tanggal}
                    onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Penulis</label>
                  <input
                    required
                    value={form.penulis}
                    onChange={(e) => setForm({ ...form, penulis: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Foto Sampul Berita
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setForm({ ...form, gambarUrl: preset.url })}
                      className={`overflow-hidden rounded-lg border text-left transition-colors ${
                        form.gambarUrl === preset.url
                          ? 'border-blue-600 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="h-14 w-full object-cover"
                      />
                      <span className="block truncate px-2 py-1 text-[11px] font-medium text-slate-700">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Ringkasan Singkat (ditampilkan di kartu halaman depan)
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.ringkasan}
                  onChange={(e) => setForm({ ...form, ringkasan: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Isi Berita Lengkap
                </label>
                <textarea
                  required
                  rows={5}
                  value={form.konten}
                  onChange={(e) => setForm({ ...form, konten: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.terbit}
                    onChange={(e) => setForm({ ...form, terbit: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  Terbitkan langsung di halaman depan
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.unggulan}
                    onChange={(e) => setForm({ ...form, unggulan: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  Jadikan Berita Utama (Hero)
                </label>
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
                  {editingId ? 'Simpan Perubahan' : 'Publikasikan Berita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-semibold text-slate-900">Hapus Berita?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Berita <strong>{deleteTarget.judul}</strong> akan dihapus dari portal publik sekolah.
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
