import {
  Download,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  Newspaper,
  Paperclip,
  Pencil,
  Plus,
  RotateCw,
  Search,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { TODAY_ISO } from '../data/seedData';
import { NewsAttachment, NewsCategory, SchoolNews } from '../types/sisko';
import { formatFileSize, formatTanggalIndo, parseVideoSource } from '../utils/formatters';

interface NewsModuleProps {
  news: SchoolNews[];
  onAdd: (item: Omit<SchoolNews, 'id'>) => void;
  onUpdate: (id: string, patch: Partial<SchoolNews>) => void;
  onDelete: (id: string) => void;
  onPreviewPublic: () => void;
}

const IMAGE_PRESETS = [
  {
    label: 'Bengkel Teknik Kendaraan Ringan',
    url: '/src/assets/images/tkr_workshop_practice_1797264944868.jpg',
  },
  {
    label: 'Studio Desain & Produksi Busana',
    url: '/src/assets/images/busana_fashion_studio_1797264945270.jpg',
  },
  {
    label: 'Perpustakaan & Literasi',
    url: '/src/assets/images/news_library_study_1797261766961.jpg',
  },
  {
    label: 'Kampus SMK Al Hikmah',
    url: '/src/assets/images/sisko_campus_banner_1797260640953.jpg',
  },
];

const MAX_ATTACHMENT_BYTES = 750 * 1024; // 750 KB per file agar aman untuk batas row Cloudflare D1
const MAX_VIDEO_BYTES = 750 * 1024; // 750 KB per video unggahan; gunakan tautan YouTube/MP4 untuk video panjang

const EMPTY_FORM: Omit<SchoolNews, 'id'> = {
  judul: '',
  ringkasan: '',
  konten: '',
  kategori: 'Berita',
  tanggal: TODAY_ISO,
  penulis: 'Humas SMK Al Hikmah',
  gambarUrl: IMAGE_PRESETS[0].url,
  videoUrl: '',
  lampiran: [],
  unggulan: false,
  terbit: true,
};

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal membaca file gambar.'));
    };
    img.src = objectUrl;
  });
}

function rotateImage90(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.height;
        canvas.height = img.width;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia'));
          return;
        }
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((90 * Math.PI) / 180);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        reject(new Error('Gambar eksternal tidak dapat diputar langsung. Unggah foto dari perangkat untuk mengeditnya.'));
      }
    };
    img.onerror = () => {
      reject(new Error('Gagal memuat gambar untuk diputar.'));
    };
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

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
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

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
    setPhotoError(null);
    setVideoError(null);
    setAttachmentError(null);
    setForm({ ...EMPTY_FORM, tanggal: TODAY_ISO, lampiran: [], videoUrl: '' });
    setModalOpen(true);
  };

  const openEdit = (item: SchoolNews) => {
    setEditingId(item.id);
    setPhotoError(null);
    setVideoError(null);
    setAttachmentError(null);
    setForm({
      judul: item.judul,
      ringkasan: item.ringkasan,
      konten: item.konten,
      kategori: item.kategori,
      tanggal: item.tanggal,
      penulis: item.penulis,
      gambarUrl: item.gambarUrl,
      videoUrl: item.videoUrl ?? '',
      lampiran: item.lampiran ? [...item.lampiran] : [],
      unggulan: item.unggulan,
      terbit: item.terbit,
    });
    setModalOpen(true);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const dataUrl = await compressImageFile(file);
      setForm((prev) => ({ ...prev, gambarUrl: dataUrl }));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRotatePhoto = async () => {
    if (!form.gambarUrl) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const rotated = await rotateImage90(form.gambarUrl);
      setForm((prev) => ({ ...prev, gambarUrl: rotated }));
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Foto ini tidak dapat diputar langsung. Silakan unggah ulang foto.'
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleAttachmentUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setAttachmentError(null);

    const added: NewsAttachment[] = [];
    for (const file of files) {
      if (/(html|svg|javascript)/i.test(file.type) || /\.(html?|svg)$/i.test(file.name)) {
        setAttachmentError(`Tipe file "${file.name}" tidak diizinkan demi keamanan.`);
        continue;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setAttachmentError(
          `Ukuran file "${file.name}" (${formatFileSize(file.size)}) melebihi batas maksimal 750 KB.`
        );
        continue;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        added.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          nama: file.name,
          tipe: file.type || 'application/octet-stream',
          ukuran: file.size,
          dataUrl,
        });
      } catch {
        setAttachmentError(`Gagal membaca file "${file.name}".`);
      }
    }

    if (added.length > 0) {
      setForm((prev) => ({
        ...prev,
        lampiran: [...(prev.lampiran ?? []), ...added],
      }));
    }
  };

  const handleRenameAttachment = (id: string, namaBaru: string) => {
    setForm((prev) => ({
      ...prev,
      lampiran: (prev.lampiran ?? []).map((att) =>
        att.id === id ? { ...att, nama: namaBaru } : att
      ),
    }));
  };

  const handleRemoveAttachment = (id: string) => {
    setForm((prev) => ({
      ...prev,
      lampiran: (prev.lampiran ?? []).filter((att) => att.id !== id),
    }));
  };

  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setVideoError('Pilih file video (MP4, WebM, atau MOV).');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setVideoError(
        `Ukuran video (${formatFileSize(file.size)}) melebihi batas unggah 750 KB. Untuk video lebih panjang, tempel tautan YouTube atau URL MP4.`
      );
      return;
    }
    setVideoError(null);
    setVideoBusy(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setForm((prev) => ({ ...prev, videoUrl: dataUrl }));
    } catch {
      setVideoError('Gagal membaca file video.');
    } finally {
      setVideoBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.judul.trim() || !form.ringkasan.trim()) return;
    const cleanedAttachments = (form.lampiran ?? []).filter((att) => att.nama.trim().length > 0);
    const payload: Omit<SchoolNews, 'id'> = {
      ...form,
      videoUrl: form.videoUrl?.trim() || undefined,
      lampiran: cleanedAttachments,
    };
    if (editingId) {
      onUpdate(editingId, payload);
    } else {
      onAdd(payload);
    }
    setModalOpen(false);
  };

  const attachments = form.lampiran ?? [];
  const parsedVideo = parseVideoSource(form.videoUrl);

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
                filtered.map((item) => {
                  const attCount = item.lampiran?.length ?? 0;
                  return (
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
                              {item.videoUrl && (
                                <span className="ml-1.5 font-medium text-blue-700">· Video</span>
                              )}
                              {attCount > 0 && (
                                <span className="ml-1.5 font-medium text-slate-700">
                                  · {attCount} lampiran
                                </span>
                              )}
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit News Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6">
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

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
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

              {/* Photo Add / Edit Section */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Foto Sampul Berita (Tambah atau Edit)
                    </p>
                    <p className="text-xs text-slate-500">
                      Unggah foto baru dari perangkat, putar orientasi, tempel URL, atau pilih galeri
                    </p>
                  </div>
                </div>

                {/* Photo Preview */}
                <div className="relative h-48 w-full overflow-hidden rounded-lg border border-slate-200 bg-white">
                  {form.gambarUrl ? (
                    <img
                      src={form.gambarUrl}
                      alt="Pratinjau foto berita"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                      <ImagePlus className="h-7 w-7" />
                      <span className="text-xs">Belum ada foto sampul dipilih</span>
                    </div>
                  )}
                </div>

                {/* Photo Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    {photoBusy
                      ? 'Memproses...'
                      : form.gambarUrl
                        ? 'Ganti Foto'
                        : 'Tambah Foto'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      disabled={photoBusy}
                      className="sr-only"
                    />
                  </label>

                  {form.gambarUrl && (
                    <>
                      <button
                        type="button"
                        onClick={handleRotatePhoto}
                        disabled={photoBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 disabled:opacity-50"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        Putar 90°
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoError(null);
                          setForm((prev) => ({ ...prev, gambarUrl: '' }));
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus Foto
                      </button>
                    </>
                  )}
                </div>

                {photoError && (
                  <p className="text-xs font-medium text-red-600">{photoError}</p>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Atau edit / tempel URL foto secara manual
                  </label>
                  <input
                    type="text"
                    value={form.gambarUrl.startsWith('data:') ? '' : form.gambarUrl}
                    onChange={(e) => {
                      setPhotoError(null);
                      setForm({ ...form, gambarUrl: e.target.value });
                    }}
                    placeholder={
                      form.gambarUrl.startsWith('data:')
                        ? 'Menggunakan foto unggahan perangkat (ketik URL untuk mengganti)'
                        : 'https://... atau /src/assets/...'
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-slate-600">
                    Atau pilih cepat dari galeri sekolah:
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setPhotoError(null);
                          setForm({ ...form, gambarUrl: preset.url });
                        }}
                        className={`overflow-hidden rounded-lg border bg-white text-left transition-colors ${
                          form.gambarUrl === preset.url
                            ? 'border-blue-600 ring-2 ring-blue-600/20'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="h-12 w-full object-cover"
                        />
                        <span className="block truncate px-2 py-1 text-[11px] font-medium text-slate-700">
                          {preset.label}
                        </span>
                      </button>
                    ))}
                  </div>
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

              {/* Video Section */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Video Berita (Opsional)
                    </p>
                    <p className="text-xs text-slate-500">
                      Tempel tautan YouTube / Vimeo / URL MP4, atau unggah video singkat (maks. 750 KB)
                    </p>
                  </div>
                </div>

                {parsedVideo && (
                  <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
                    {parsedVideo.kind === 'iframe' ? (
                      <iframe
                        src={parsedVideo.embedUrl}
                        title="Pratinjau video berita"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="h-full w-full"
                      />
                    ) : (
                      <video
                        src={parsedVideo.src}
                        controls
                        className="h-full w-full object-contain"
                      />
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0">
                    <Video className="h-3.5 w-3.5" />
                    {videoBusy
                      ? 'Memproses video...'
                      : form.videoUrl
                        ? 'Ganti File Video'
                        : 'Unggah Video (MP4/WebM)'}
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/ogg,video/quicktime"
                      onChange={handleVideoUpload}
                      disabled={videoBusy}
                      className="sr-only"
                    />
                  </label>

                  {form.videoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setVideoError(null);
                        setForm((prev) => ({ ...prev, videoUrl: '' }));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus Video
                    </button>
                  )}
                </div>

                {videoError && (
                  <p className="text-xs font-medium text-red-600">{videoError}</p>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Tautan Video (YouTube, Vimeo, atau URL .mp4)
                  </label>
                  <input
                    type="text"
                    value={form.videoUrl?.startsWith('data:') ? '' : form.videoUrl ?? ''}
                    onChange={(e) => {
                      setVideoError(null);
                      setForm({ ...form, videoUrl: e.target.value });
                    }}
                    placeholder={
                      form.videoUrl?.startsWith('data:')
                        ? 'Menggunakan video unggahan perangkat (ketik URL untuk mengganti)'
                        : 'https://www.youtube.com/watch?v=... atau https://.../video.mp4'
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* File Attachments Section */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Lampiran File Berita (Opsional)
                    </p>
                    <p className="text-xs text-slate-500">
                      Sematkan edaran PDF, jadwal, formulir PPDB, atau dokumen pendukung (maks. 750 KB/file)
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0">
                    <Paperclip className="h-3.5 w-3.5" />
                    Tambah Lampiran File
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,image/*"
                      onChange={handleAttachmentUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                {attachmentError && (
                  <p className="text-xs font-medium text-red-600">{attachmentError}</p>
                )}

                {attachments.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-400">
                    Belum ada file dilampirkan. Pengunjung dapat mengunduh lampiran saat membaca berita.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                    {attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:flex-nowrap"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-blue-700" />
                          <input
                            type="text"
                            value={att.nama}
                            onChange={(e) => handleRenameAttachment(att.id, e.target.value)}
                            aria-label="Nama tampilan file lampiran"
                            className="w-full min-w-0 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs font-medium text-slate-800 hover:border-slate-200 focus:border-blue-600 focus:bg-slate-50 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {formatFileSize(att.ukuran)}
                          </span>
                          {att.dataUrl.startsWith('data:') &&
                            !/^data:(text\/html|image\/svg\+xml)/i.test(att.dataUrl) && (
                              <a
                                href={att.dataUrl}
                                download={att.nama}
                                title={`Unduh ${att.nama}`}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </a>
                            )}
                          <button
                            type="button"
                            onClick={() => handleRemoveAttachment(att.id)}
                            aria-label={`Hapus lampiran ${att.nama}`}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
                  disabled={photoBusy || videoBusy}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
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
