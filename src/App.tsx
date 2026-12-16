import {
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Settings,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AttendanceModule } from './components/AttendanceModule';
import { GradesModule } from './components/GradesModule';
import { LoginModal } from './components/LoginModal';
import { NewsModule } from './components/NewsModule';
import { OverviewModule } from './components/OverviewModule';
import { PublicHomeView } from './components/PublicHomeView';
import { ScheduleModule } from './components/ScheduleModule';
import { SettingsModule } from './components/SettingsModule';
import { StudentsModule } from './components/StudentsModule';
import { TeachersModule } from './components/TeachersModule';
import { TuitionModule } from './components/TuitionModule';
import { useAuthStore } from './hooks/useAuthStore';
import { useSiskoStore } from './hooks/useSiskoStore';
import { NavTab } from './types/sisko';
import { ROLE_ALLOWED_TABS, ROLE_LABELS } from './utils/auth';

const CREST_SRC = '/assets/aistudio/logo_smk_kecil_4d4fbca1.png';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'berita', label: 'Berita & Info', icon: Newspaper },
  { id: 'siswa', label: 'Data Siswa', icon: Users },
  { id: 'guru', label: 'Guru & Staf', icon: UserCheck },
  { id: 'absensi', label: 'Absensi Harian', icon: ClipboardCheck },
  { id: 'nilai', label: 'Nilai & Rapor', icon: BookOpenCheck },
  { id: 'keuangan', label: 'Keuangan & SPP', icon: CreditCard },
  { id: 'jadwal', label: 'Jadwal & Info', icon: CalendarDays },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  ringkasan: {
    title: 'Ringkasan Operasional',
    subtitle: 'Pantauan harian kesiswaan, presensi, akademik, dan keuangan sekolah',
  },
  berita: {
    title: 'Berita & Informasi Sekolah',
    subtitle: 'Kelola artikel berita, prestasi, agenda, dan info PPDB untuk halaman depan',
  },
  siswa: {
    title: 'Direktori Siswa',
    subtitle: 'Pengelolaan data induk peserta didik dan kontak wali murid',
  },
  guru: {
    title: 'Direktori Guru & Staf',
    subtitle: 'Daftar tenaga pendidik, mata pelajaran pengampu, dan wali kelas',
  },
  absensi: {
    title: 'Absensi Harian Siswa',
    subtitle: 'Pencatatan dan riwayat kehadiran siswa per tanggal ajar',
  },
  nilai: {
    title: 'Penilaian & Rapor Akademik',
    subtitle: 'Rekapitulasi nilai tugas, UTS, UAS, dan pencetakan rapor semester',
  },
  keuangan: {
    title: 'Administrasi Keuangan & SPP',
    subtitle: 'Tagihan bulanan, pencatatan pembayaran, dan kwitansi resmi sekolah',
  },
  jadwal: {
    title: 'Jadwal Pelajaran & Pengumuman',
    subtitle: 'Susunan jam mengajar mingguan dan papan informasi resmi sekolah',
  },
  pengaturan: {
    title: 'Pengaturan & Akun Pengguna',
    subtitle: 'Profil institusi, tahun ajaran aktif, dan manajemen akun multi-login',
  },
};

export default function App() {
  const {
    authReady,
    d1Available,
    needsAdminSetup,
    users,
    currentUser,
    setRemoteUsers,
    bootstrapAdmin,
    login,
    logout,
    addUser,
    toggleUserActive,
    deleteUser,
    resetUsersToDefault,
  } = useAuthStore();

  const {
    db,
    publicStats,
    syncError,
    clearSyncError,
    updateProfile,
    resetDemoData,
    addStudent,
    updateStudent,
    deleteStudent,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    upsertAttendance,
    markClassAllPresent,
    upsertGrade,
    payTuition,
    generateMonthlyBills,
    addSchedule,
    deleteSchedule,
    addAnnouncement,
    deleteAnnouncement,
    addNews,
    updateNews,
    deleteNews,
  } = useSiskoStore({
    authReady,
    d1Available,
    currentUserId: currentUser?.id ?? null,
    onRemoteUsersLoaded: setRemoteUsers,
  });

  const [activeTab, setActiveTab] = useState<NavTab>('ringkasan');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [crestError, setCrestError] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [showPublicPreview, setShowPublicPreview] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      setActiveTab('ringkasan');
      setShowPublicPreview(false);
      return;
    }
    const allowed = ROLE_ALLOWED_TABS[currentUser.role];
    if (!allowed.includes(activeTab)) {
      setActiveTab('ringkasan');
    }
  }, [currentUser, activeTab]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Memuat portal SISKO...
      </div>
    );
  }

  // Public front page (default when signed out, or when signed-in user previews front page)
  if (!currentUser || showPublicPreview) {
    return (
      <>
        <PublicHomeView
          db={db}
          publicStats={publicStats}
          currentUser={currentUser}
          onOpenLogin={() => setLoginModalOpen(true)}
          onEnterDashboard={() => setShowPublicPreview(false)}
        />
        {loginModalOpen && (
          <LoginModal
            profile={db.profile}
            d1Available={d1Available}
            needsAdminSetup={needsAdminSetup}
            onClose={() => setLoginModalOpen(false)}
            onLogin={async (u, p) => {
              const res = await login(u, p);
              if (res.ok) {
                setShowPublicPreview(false);
              }
              return res;
            }}
            onBootstrapAdmin={async (input) => {
              const res = await bootstrapAdmin(input);
              if (res.ok) {
                setShowPublicPreview(false);
              }
              return res;
            }}
          />
        )}
      </>
    );
  }

  const allowedTabs = ROLE_ALLOWED_TABS[currentUser.role];
  const visibleNavItems = NAV_ITEMS.filter((item) => allowedTabs.includes(item.id));
  const currentMeta = TAB_TITLES[activeTab];

  const isAdmin = currentUser.role === 'admin';
  const isGuru = currentUser.role === 'guru';
  const isSiswa = currentUser.role === 'siswa';
  const linkedStudent = isSiswa
    ? db.students.find((s) => s.id === currentUser.linkedStudentId) ?? db.students[0]
    : undefined;

  const handleNavClick = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    setShowPublicPreview(false);
    logout();
  };

  const topBarAction: { label: string; target: NavTab } =
    activeTab === 'ringkasan'
      ? isAdmin
        ? { label: 'Kelola Berita', target: 'berita' }
        : allowedTabs.includes('keuangan')
          ? { label: 'Kelola SPP', target: 'keuangan' }
          : { label: 'Input Absensi', target: 'absensi' }
      : { label: 'Ke Ringkasan', target: 'ringkasan' };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="no-print fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <button
            type="button"
            onClick={() => handleNavClick('ringkasan')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            {!crestError ? (
              <img
                src={CREST_SRC}
                alt="Logo SISKO"
                referrerPolicy="no-referrer"
                onError={() => setCrestError(true)}
                className="h-8 w-8 rounded-md object-contain"
              />
            ) : (
              <GraduationCap className="h-6 w-6 text-blue-700" />
            )}
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              SISKO Akademik
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigasi utama">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-200 p-4">
          <div className="mb-2">
            <p className="truncate text-xs font-semibold text-slate-900">{currentUser.nama}</p>
            <p className="mt-0.5 text-xs text-slate-500">{ROLE_LABELS[currentUser.role]}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowPublicPreview(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            <Globe className="h-3.5 w-3.5" />
            Halaman Depan
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar Akun
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka navigasi"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline">SISKO</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <h1 className="truncate font-display text-base font-semibold text-slate-900">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab(topBarAction.target)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {topBarAction.label}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6 lg:p-8">
          <div className="no-print mb-6">
            <p className="text-sm text-slate-500">{currentMeta.subtitle}</p>
          </div>

          {syncError && (
            <div
              role="alert"
              className="no-print mb-5 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
            >
              <span>{syncError}</span>
              <button
                type="button"
                onClick={clearSyncError}
                className="rounded px-2 py-0.5 text-red-700 hover:bg-red-100"
              >
                Tutup
              </button>
            </div>
          )}

          {activeTab === 'ringkasan' && (
            <OverviewModule db={db} currentUser={currentUser} onNavigate={setActiveTab} />
          )}

          {activeTab === 'berita' && isAdmin && (
            <NewsModule
              news={db.news}
              onAdd={addNews}
              onUpdate={updateNews}
              onDelete={deleteNews}
              onPreviewPublic={() => setShowPublicPreview(true)}
            />
          )}

          {activeTab === 'siswa' && allowedTabs.includes('siswa') && (
            <StudentsModule
              students={db.students}
              readOnly={!isAdmin}
              onAdd={addStudent}
              onUpdate={updateStudent}
              onDelete={deleteStudent}
            />
          )}

          {activeTab === 'guru' && allowedTabs.includes('guru') && (
            <TeachersModule
              teachers={db.teachers}
              onAdd={addTeacher}
              onUpdate={updateTeacher}
              onDelete={deleteTeacher}
            />
          )}

          {activeTab === 'absensi' && allowedTabs.includes('absensi') && (
            <AttendanceModule
              students={db.students}
              attendance={db.attendance}
              studentScopeId={linkedStudent?.id}
              onUpsert={upsertAttendance}
              onMarkAllPresent={markClassAllPresent}
            />
          )}

          {activeTab === 'nilai' && allowedTabs.includes('nilai') && (
            <GradesModule
              profile={db.profile}
              students={db.students}
              grades={db.grades}
              studentScopeId={linkedStudent?.id}
              onUpsertGrade={upsertGrade}
            />
          )}

          {activeTab === 'keuangan' && allowedTabs.includes('keuangan') && (
            <TuitionModule
              profile={db.profile}
              students={db.students}
              tuitions={db.tuitions}
              studentScopeId={linkedStudent?.id}
              onPayBill={payTuition}
              onGenerateBills={generateMonthlyBills}
            />
          )}

          {activeTab === 'jadwal' && allowedTabs.includes('jadwal') && (
            <ScheduleModule
              schedules={db.schedules}
              announcements={db.announcements}
              teachers={db.teachers}
              canManageSchedule={isAdmin}
              canManageAnnouncements={isAdmin || isGuru}
              defaultKelas={linkedStudent?.kelas}
              onAddSchedule={addSchedule}
              onDeleteSchedule={deleteSchedule}
              onAddAnnouncement={addAnnouncement}
              onDeleteAnnouncement={deleteAnnouncement}
            />
          )}

          {activeTab === 'pengaturan' && isAdmin && (
            <SettingsModule
              profile={db.profile}
              students={db.students}
              users={users}
              currentUserId={currentUser.id}
              d1Available={d1Available}
              onUpdateProfile={updateProfile}
              onResetData={resetDemoData}
              onAddUser={addUser}
              onToggleUserActive={toggleUserActive}
              onDeleteUser={deleteUser}
              onResetUsers={resetUsersToDefault}
            />
          )}
        </main>
      </div>
    </div>
  );
}
