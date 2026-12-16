import {
  ArrowRight,
  BookOpen,
  Download,
  FileText,
  GraduationCap,
  LogIn,
  MapPin,
  Newspaper,
  Search,
  Video,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { NewsCategory, SchoolNews, SiskoDatabase, UserAccount } from '../types/sisko';
import { formatFileSize, formatTanggalIndo, parseVideoSource } from '../utils/formatters';

interface PublicHomeViewProps {
  db: SiskoDatabase;
  publicStats?: { activeStudentsCount: number; teachersCount: number } | null;
  currentUser: UserAccount | null;
  onOpenLogin: () => void;
  onEnterDashboard: () => void;
}

const CREST_SRC = '/assets/aistudio/logo_smk_kecil_4d4fbca1.png';
const CAMPUS_SRC = '/src/assets/images/sisko_campus_banner_1797260640953.jpg';

export function PublicHomeView({
  db,
  publicStats,
  currentUser,
  onOpenLogin,
  onEnterDashboard,
}: PublicHomeViewProps) {
  const [catFilter, setCatFilter] = useState<NewsCategory | 'SEMUA'>('SEMUA');
  const [search, setSearch] = useState('');
  const [selectedNews, setSelectedNews] = useState<SchoolNews | null>(null);
  const [crestError, setCrestError] = useState(false);

  const publishedNews = useMemo(
    () =>
      db.news
        .filter((n) => n.terbit)
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    [db.news]
  );

  const leadNews = useMemo(
    () => publishedNews.find((n) => n.unggulan) ?? publishedNews[0] ?? null,
    [publishedNews]
  );

  const filteredNews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedNews.filter((item) => {
      const matchCat = catFilter === 'SEMUA' || item.kategori === catFilter;
      const matchSearch =
        !q ||
        item.judul.toLowerCase().includes(q) ||
        item.ringkasan.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [publishedNews, catFilter, search]);

  const activeStudentsCount =
    publicStats?.activeStudentsCount ?? db.students.filter((s) => s.status === 'Aktif').length;
  const teachersCount = publicStats?.teachersCount ?? db.teachers.length;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar Contract: Brand — 4 Clean Links — 1 Compact Login Button in Top Right */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand */}
          <a
            href="#beranda"
            className="flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0"
          >
            {!crestError ? (
              <img
                src={CREST_SRC}
                alt="Lambang Sekolah"
                referrerPolicy="no-referrer"
                onError={() => setCrestError(true)}
                className="h-7 w-7 object-contain"
              />
            ) : (
              <GraduationCap className="h-6 w-6 text-blue-700" />
            )}
            <span className="font-display text-base font-bold tracking-tight">
              {db.profile.namaSekolah}
            </span>
          </a>

          {/* Zone 2: Clean Nav Links */}
          <nav
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
            aria-label="Navigasi halaman depan"
          >
            <a
              href="#beranda"
              className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Beranda
            </a>
            <a
              href="#berita"
              className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Berita Sekolah
            </a>
            <a
              href="#pengumuman"
              className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Pengumuman
            </a>
            <a
              href="#profil"
              className="transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Profil
            </a>
          </nav>

          {/* Zone 3: Small Login Button at Top-Right */}
          <div className="flex items-center shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={onEnterDashboard}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-slate-900 hover:bg-slate-900 hover:text-white whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5" />
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section: Featured School Story + Campus Visual */}
      <section id="beranda" className="border-b border-slate-200 bg-slate-50/70">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-14">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium text-blue-700">
              {leadNews
                ? `${leadNews.kategori} Utama · ${formatTanggalIndo(leadNews.tanggal)}`
                : `Portal Resmi · Tahun Ajaran ${db.profile.tahunAjaran}`}
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 [text-wrap:balance] sm:text-4xl">
              {leadNews
                ? leadNews.judul
                : `Portal Informasi Resmi ${db.profile.namaSekolah}`}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {leadNews
                ? leadNews.ringkasan
                : 'Media informasi resmi seputar prestasi siswa, agenda akademik, pengumuman kurikulum, dan layanan administrasi sekolah.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              {leadNews ? (
                <button
                  type="button"
                  onClick={() => setSelectedNews(leadNews)}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  {leadNews.videoUrl ? 'Tonton Video & Baca' : 'Baca Selengkapnya'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <a
                  href="#berita"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  Lihat Informasi Sekolah
                  <ArrowRight className="h-4 w-4" />
                </a>
              )}
              <a
                href="#pengumuman"
                className="text-sm font-medium text-slate-700 hover:text-blue-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Agenda & Pengumuman
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:h-80 lg:h-full lg:min-h-[340px]">
              <img
                src={leadNews?.gambarUrl || CAMPUS_SRC}
                alt={leadNews?.judul || db.profile.namaSekolah}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                <p className="text-xs text-slate-200">
                  {db.profile.namaSekolah} · Tahun Ajaran {db.profile.tahunAjaran}
                </p>
                {leadNews && (
                  <p className="mt-1 text-sm font-medium text-white">
                    Ditulis oleh {leadNews.penulis}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Institutional Facts Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-slate-200 px-4 sm:grid-cols-4 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
          <div className="py-5 sm:pr-6">
            <p className="text-xs text-slate-500">Peserta Didik Aktif</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {activeStudentsCount}
            </p>
          </div>
          <div className="py-5 sm:px-6">
            <p className="text-xs text-slate-500">Tenaga Pendidik</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {teachersCount}
            </p>
          </div>
          <div className="py-5 sm:px-6">
            <p className="text-xs text-slate-500">Berita & Informasi</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {publishedNews.length}
            </p>
          </div>
          <div className="py-5 sm:pl-6">
            <p className="text-xs text-slate-500">NPSN Sekolah</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {db.profile.npsn}
            </p>
          </div>
        </div>
      </section>

      {/* School News & Updates Grid */}
      <section id="berita" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Berita & Informasi Sekolah
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Kabar terbaru seputar kegiatan belajar, prestasi siswa, dan agenda sekolah.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari berita..."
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
        </div>

        {filteredNews.length === 0 ? (
          <div className="py-16 text-center">
            <Newspaper className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-900">
              Belum ada berita untuk kategori ini
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Coba pilih kategori lain atau reset kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredNews.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-blue-300"
              >
                <button
                  type="button"
                  onClick={() => setSelectedNews(item)}
                  className="flex flex-1 flex-col text-left"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    {item.gambarUrl ? (
                      <img
                        src={item.gambarUrl}
                        alt={item.judul}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : item.videoUrl ? (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-900 text-slate-200">
                        <Video className="h-8 w-8 text-blue-400" />
                        <span className="text-xs font-medium">Video Berita</span>
                      </div>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
                        <BookOpen className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs text-slate-500">
                      {item.kategori} · {formatTanggalIndo(item.tanggal)} · {item.penulis}
                      {item.videoUrl && ' · Video'}
                      {item.lampiran && item.lampiran.length > 0 && ` · ${item.lampiran.length} lampiran`}
                    </p>
                    <h3 className="mt-2 font-display text-base font-semibold leading-snug text-slate-900 group-hover:text-blue-700">
                      {item.judul}
                    </h3>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
                      {item.ringkasan}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                      Baca berita
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Announcements & School Profile Split */}
      <section className="border-t border-slate-200 bg-slate-50/70">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          {/* Announcements */}
          <div id="pengumuman" className="lg:col-span-7">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Pengumuman Resmi Sekolah
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Informasi administrasi akademik, kegiatan siswa, dan tata usaha.
            </p>
            <div className="mt-5 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {db.announcements.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">Belum ada pengumuman.</p>
              ) : (
                db.announcements.map((ann) => (
                  <article key={ann.id} className="p-5">
                    <p className="text-xs text-slate-500">
                      {ann.kategori} · {formatTanggalIndo(ann.tanggal)} · {ann.penulis}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">{ann.judul}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{ann.isi}</p>
                  </article>
                ))
              )}
            </div>
          </div>

          {/* School Profile & Contact */}
          <div id="profil" className="lg:col-span-5">
            <h2 className="font-display text-xl font-bold text-slate-900">Profil Sekolah</h2>
            <p className="mt-1 text-sm text-slate-500">
              Identitas resmi dan layanan informasi institusi.
            </p>
            <div className="mt-5 rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <img
                  src={CREST_SRC}
                  alt="Lambang Sekolah"
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 object-contain"
                />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {db.profile.namaSekolah}
                  </h3>
                  <p className="font-mono text-xs text-slate-500 tabular-nums">
                    NPSN {db.profile.npsn}
                  </p>
                </div>
              </div>

              <dl className="mt-4 divide-y divide-slate-100 text-sm">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-500">Kepala Sekolah</dt>
                  <dd className="text-right font-medium text-slate-900">
                    {db.profile.kepalaSekolah}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-500">Tahun Ajaran</dt>
                  <dd className="font-mono text-slate-900 tabular-nums">
                    {db.profile.tahunAjaran} ({db.profile.semesterAktif})
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-500">Program Keahlian</dt>
                  <dd className="text-right font-medium text-slate-900">
                    Teknik Kendaraan Ringan · Desain dan Produksi Busana
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-500">Layanan Tata Usaha</dt>
                  <dd className="text-right text-slate-900">Senin–Jumat, 07.00–15.00 WIB</dd>
                </div>
                <div className="py-3">
                  <dt className="flex items-center gap-1.5 text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    Alamat Kampus
                  </dt>
                  <dd className="mt-1 text-slate-900">{db.profile.alamat}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>
            © 2026 {db.profile.namaSekolah} Guntur Demak · NPSN {db.profile.npsn}
          </p>
          <div className="flex items-center gap-5">
            <a href="#berita" className="hover:text-slate-900">
              Berita
            </a>
            <a href="#pengumuman" className="hover:text-slate-900">
              Pengumuman
            </a>
            {!currentUser && (
              <button
                type="button"
                onClick={onOpenLogin}
                className="font-medium text-blue-700 hover:underline"
              >
                Login Portal
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Article Reader Modal */}
      {selectedNews && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <article className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white">
            {selectedNews.gambarUrl ? (
              <div className="relative h-64 w-full bg-slate-100 sm:h-72">
                <img
                  src={selectedNews.gambarUrl}
                  alt={selectedNews.judul}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  aria-label="Tutup berita"
                  className="absolute right-4 top-4 rounded-lg bg-white/95 p-2 text-slate-700 shadow-xs hover:bg-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <span className="text-xs font-medium text-slate-500">Detail Berita Sekolah</span>
                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  aria-label="Tutup berita"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
            <div className="p-6 sm:p-8">
              <p className="text-xs font-medium text-blue-700">
                {selectedNews.kategori} · {formatTanggalIndo(selectedNews.tanggal)} ·{' '}
                {selectedNews.penulis}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold leading-snug text-slate-900">
                {selectedNews.judul}
              </h2>
              <p className="mt-3 text-sm font-medium text-slate-700">{selectedNews.ringkasan}</p>

              {(() => {
                const parsedVideo = parseVideoSource(selectedNews.videoUrl);
                if (!parsedVideo) return null;
                return (
                  <div className="mt-5">
                    <p className="mb-2 text-xs font-semibold text-slate-900">Video Berita</p>
                    <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
                      {parsedVideo.kind === 'iframe' ? (
                        <iframe
                          src={parsedVideo.embedUrl}
                          title={selectedNews.judul}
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
                  </div>
                );
              })()}

              <div className="mt-5 space-y-4 border-t border-slate-100 pt-5 text-sm leading-relaxed text-slate-600">
                {selectedNews.konten.split('\n\n').map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              {selectedNews.lampiran && selectedNews.lampiran.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="text-xs font-semibold text-slate-900">
                    Lampiran Dokumen ({selectedNews.lampiran.length})
                  </h3>
                  <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/70">
                    {selectedNews.lampiran.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-blue-700" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-900">{att.nama}</p>
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {formatFileSize(att.ukuran)}
                            </p>
                          </div>
                        </div>
                        {att.dataUrl.startsWith('data:') &&
                          !/^data:(text\/html|image\/svg\+xml)/i.test(att.dataUrl) && (
                            <a
                              href={att.dataUrl}
                              download={att.nama}
                              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Unduh
                            </a>
                          )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
