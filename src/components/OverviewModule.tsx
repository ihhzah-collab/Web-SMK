import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  GraduationCap,
  Megaphone,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { TODAY_ISO } from '../data/seedData';
import { NavTab, SiskoDatabase, UserAccount } from '../types/sisko';
import { ROLE_ALLOWED_TABS, ROLE_LABELS } from '../utils/auth';
import { computeFinalScore, formatRupiah, formatTanggalIndo } from '../utils/formatters';

interface OverviewModuleProps {
  db: SiskoDatabase;
  currentUser: UserAccount;
  onNavigate: (tab: NavTab) => void;
}

const CREST_SRC = '/src/assets/images/sisko_school_crest_1797260639564.jpg';
const CAMPUS_SRC = '/src/assets/images/sisko_campus_banner_1797260640953.jpg';

export function OverviewModule({ db, currentUser, onNavigate }: OverviewModuleProps) {
  const [bannerError, setBannerError] = useState(false);
  const [crestError, setCrestError] = useState(false);

  const allowedTabs = ROLE_ALLOWED_TABS[currentUser.role];
  const canSeeTuition = allowedTabs.includes('keuangan');
  const canSeeAttendance = allowedTabs.includes('absensi');
  const canSeeGrades = allowedTabs.includes('nilai');
  const canSeeStudents = allowedTabs.includes('siswa');

  // Student-scoped view for Siswa / Orang Tua role
  if (currentUser.role === 'siswa') {
    const student = db.students.find((s) => s.id === currentUser.linkedStudentId) ?? db.students[0];
    const myAttendance = db.attendance.filter((a) => a.studentId === student?.id);
    const hadirCount = myAttendance.filter((a) => a.status === 'Hadir').length;
    const myGrades = db.grades.filter((g) => g.studentId === student?.id);
    const myAvg =
      myGrades.length > 0
        ? (
            myGrades.reduce((sum, g) => sum + computeFinalScore(g.tugas, g.uts, g.uas), 0) /
            myGrades.length
          ).toFixed(1)
        : '-';
    const myUnpaid = db.tuitions.filter(
      (t) => t.studentId === student?.id && t.status !== 'Lunas'
    );
    const mySchedules = db.schedules.filter((s) => s.kelas === student?.kelas && s.hari === 'Senin');

    return (
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900 text-white">
          {!bannerError ? (
            <img
              src={CAMPUS_SRC}
              alt="Lingkungan kampus sekolah"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900" />
          )}
          <div className="relative flex flex-col justify-between gap-6 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/50 p-6 sm:flex-row sm:items-center lg:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-white">
                {!crestError ? (
                  <img
                    src={CREST_SRC}
                    alt="Lambang Sekolah"
                    referrerPolicy="no-referrer"
                    onError={() => setCrestError(true)}
                    className="h-12 w-12 object-contain"
                  />
                ) : (
                  <GraduationCap className="h-7 w-7 text-blue-700" />
                )}
              </div>
              <div>
                <p className="text-xs font-medium text-blue-200">
                  Portal {ROLE_LABELS[currentUser.role]} · Kelas {student?.kelas} · NIS{' '}
                  <span className="font-mono tabular-nums">{student?.nis}</span>
                </p>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {student?.nama ?? currentUser.nama}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  {db.profile.namaSekolah} · TA {db.profile.tahunAjaran}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('nilai')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              Lihat Rapor Saya
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate('absensi')}
            className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-blue-300"
          >
            <p className="text-xs font-medium text-slate-500">Rekam Kehadiran Saya</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
              {hadirCount}/{myAttendance.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Hari tercatat hadir semester ini</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('nilai')}
            className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-blue-300"
          >
            <p className="text-xs font-medium text-slate-500">Rata-rata Nilai Saya</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {myAvg}
            </p>
            <p className="mt-1 text-xs text-slate-500">Dari {myGrades.length} mata pelajaran</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('keuangan')}
            className="rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-blue-300"
          >
            <p className="text-xs font-medium text-slate-500">Tagihan SPP Tertunda</p>
            <p
              className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
                myUnpaid.length === 0 ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {myUnpaid.length === 0
                ? 'Lunas'
                : formatRupiah(myUnpaid.reduce((sum, b) => sum + b.nominal, 0))}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {myUnpaid.length === 0 ? 'Semua tagihan terbayar' : `${myUnpaid.length} bulan belum dibayar`}
            </p>
          </button>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">
                Jadwal Kelas {student?.kelas} (Senin)
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('jadwal')}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Lihat Penuh
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {mySchedules.map((slot) => (
                <div key={slot.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{slot.mataPelajaran}</p>
                    <p className="text-xs text-slate-500">
                      {slot.guruNama} · {slot.ruang}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {slot.jamMulai} – {slot.jamSelesai}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">Pengumuman Sekolah</h3>
              <button
                type="button"
                onClick={() => onNavigate('jadwal')}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Semua Info
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {db.announcements.slice(0, 3).map((ann) => (
                <article key={ann.id} className="py-3.5 last:pb-0">
                  <p className="text-xs text-slate-500">
                    {ann.kategori} · {formatTanggalIndo(ann.tanggal)}
                  </p>
                  <h4 className="mt-1 text-sm font-semibold text-slate-900">{ann.judul}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{ann.isi}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // Staff / Admin / Guru / Bendahara Dashboard
  const activeStudents = db.students.filter((s) => s.status === 'Aktif');
  const todayAttendance = db.attendance.filter((a) => a.date === TODAY_ISO);
  const hadirCount = todayAttendance.filter((a) => a.status === 'Hadir').length;
  const attendancePct =
    todayAttendance.length > 0 ? Math.round((hadirCount / todayAttendance.length) * 100) : 0;

  const decemberBills = db.tuitions.filter((t) => t.bulan === 'Desember 2026');
  const paidBills = decemberBills.filter((t) => t.status === 'Lunas');
  const totalCollected = paidBills.reduce((sum, b) => sum + b.nominal, 0);
  const sppPct =
    decemberBills.length > 0 ? Math.round((paidBills.length / decemberBills.length) * 100) : 0;

  const avgScore =
    db.grades.length > 0
      ? (
          db.grades.reduce((sum, g) => sum + computeFinalScore(g.tugas, g.uts, g.uas), 0) /
          db.grades.length
        ).toFixed(1)
      : '0.0';

  const classBreakdown = Array.from(new Set(activeStudents.map((s) => s.kelas))).map((kelas) => {
    const studentsInClass = activeStudents.filter((s) => s.kelas === kelas);
    const attInClass = todayAttendance.filter((a) => a.kelas === kelas);
    const hadir = attInClass.filter((a) => a.status === 'Hadir').length;
    const total = studentsInClass.length || 1;
    const pct = Math.round((hadir / total) * 100);
    return { kelas, hadir, total: studentsInClass.length, pct };
  });

  const overdueBills = db.tuitions
    .filter((t) => t.status !== 'Lunas')
    .slice(0, 5)
    .map((bill) => ({
      ...bill,
      student: db.students.find((s) => s.id === bill.studentId),
    }));

  const mondaySchedules = db.schedules.filter((s) => s.hari === 'Senin').slice(0, 5);

  const primaryCtaTarget: NavTab = canSeeAttendance
    ? 'absensi'
    : canSeeTuition
      ? 'keuangan'
      : 'jadwal';
  const primaryCtaLabel = canSeeAttendance
    ? 'Catat Absensi Hari Ini'
    : canSeeTuition
      ? 'Kelola Pembayaran SPP'
      : 'Lihat Jadwal';

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900 text-white">
        {!bannerError ? (
          <img
            src={CAMPUS_SRC}
            alt="Lingkungan kampus sekolah"
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900" />
        )}
        <div className="relative flex flex-col justify-between gap-6 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/50 p-6 sm:flex-row sm:items-center lg:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-white">
              {!crestError ? (
                <img
                  src={CREST_SRC}
                  alt="Lambang Sekolah"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestError(true)}
                  className="h-12 w-12 object-contain"
                />
              ) : (
                <GraduationCap className="h-7 w-7 text-blue-700" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-blue-200">
                Masuk sebagai {ROLE_LABELS[currentUser.role]} · TA {db.profile.tahunAjaran} · NPSN{' '}
                <span className="font-mono tabular-nums">{db.profile.npsn}</span>
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
                {db.profile.namaSekolah}
              </h2>
              <p className="mt-1 text-sm text-slate-300">{db.profile.alamat}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(primaryCtaTarget)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              {primaryCtaLabel}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => canSeeStudents && onNavigate('siswa')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Siswa Aktif</span>
            <Users className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {activeStudents.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Dari {db.students.length} siswa terdaftar · {db.teachers.length} guru
          </p>
        </button>

        <button
          type="button"
          onClick={() => canSeeAttendance && onNavigate('absensi')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Kehadiran Hari Ini</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {attendancePct}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hadirCount} dari {todayAttendance.length} siswa tercatat hadir
          </p>
        </button>

        <button
          type="button"
          onClick={() => canSeeTuition && onNavigate('keuangan')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">SPP Desember Terkumpul</span>
            <CreditCard className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatRupiah(totalCollected)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {paidBills.length} lunas · {sppPct}% tingkat pelunasan
          </p>
        </button>

        <button
          type="button"
          onClick={() => canSeeGrades && onNavigate('nilai')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Rata-rata Nilai Akademik</span>
            <GraduationCap className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {avgScore}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            KKM Sekolah: <span className="font-mono tabular-nums">{db.profile.kkmDefault}</span> ·{' '}
            {db.grades.length} entri nilai
          </p>
        </button>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Rekap Kehadiran per Kelas
                </h3>
                <p className="text-xs text-slate-500">
                  Data presensi tanggal {formatTanggalIndo(TODAY_ISO)}
                </p>
              </div>
              {canSeeAttendance && (
                <button
                  type="button"
                  onClick={() => onNavigate('absensi')}
                  className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
                >
                  Kelola Absensi
                </button>
              )}
            </div>
            <div className="mt-4 space-y-3">
              {classBreakdown.map((item) => (
                <div key={item.kelas} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">{item.kelas}</span>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {item.hadir}/{item.total} hadir ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-100">
                    <div
                      className="h-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400" />
                <h3 className="text-base font-semibold text-slate-900">
                  Jadwal Pelajaran Hari Senin
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('jadwal')}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Lihat Semua Jadwal
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {mondaySchedules.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {slot.mataPelajaran}{' '}
                      <span className="font-normal text-slate-500">· Kelas {slot.kelas}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {slot.guruNama} · {slot.ruang}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs text-slate-600 tabular-nums shrink-0">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {slot.jamMulai} – {slot.jamSelesai}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-slate-400" />
                <h3 className="text-base font-semibold text-slate-900">Pengumuman Sekolah</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('jadwal')}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Lihat Semua
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {db.announcements.slice(0, 3).map((ann) => (
                <article key={ann.id} className="py-3.5 first:pt-4 last:pb-0">
                  <p className="text-xs text-slate-500">
                    {ann.kategori} · {formatTanggalIndo(ann.tanggal)} · {ann.penulis}
                  </p>
                  <h4 className="mt-1 text-sm font-semibold text-slate-900">{ann.judul}</h4>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {ann.isi}
                  </p>
                </article>
              ))}
            </div>
          </div>

          {canSeeTuition && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Tagihan SPP Tertunda</h3>
                  <p className="text-xs text-slate-500">Perlu konfirmasi pembayaran</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('keuangan')}
                  className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
                >
                  Buka Keuangan
                </button>
              </div>
              {overdueBills.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Seluruh tagihan SPP telah lunas.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {overdueBills.map((bill) => (
                    <div key={bill.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {bill.student?.nama ?? 'Siswa'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {bill.student?.kelas} · {bill.bulan}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                          {formatRupiah(bill.nominal)}
                        </p>
                        <p
                          className={`text-xs font-medium ${
                            bill.status === 'Menunggak' ? 'text-red-600' : 'text-amber-700'
                          }`}
                        >
                          {bill.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
