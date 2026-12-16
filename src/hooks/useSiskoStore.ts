import { useState, useEffect, useCallback } from 'react';
import {
  Announcement,
  AttendanceRecord,
  AttendanceStatus,
  GradeRecord,
  KelasOption,
  PaymentMethod,
  ScheduleSlot,
  SchoolNews,
  SchoolProfile,
  SiskoDatabase,
  Student,
  Teacher,
  TuitionBill,
  UserAccount,
} from '../types/sisko';
import { INITIAL_SISKO_DATA, TODAY_ISO } from '../data/seedData';
import {
  fetchDashboardBootstrap,
  fetchPublicFeed,
  remoteApi,
} from '../services/api';

const STORAGE_KEY = 'sisko_alhikmah_demak_db_v3';

function loadInitialData(): SiskoDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SISKO_DATA;
    const parsed = JSON.parse(raw) as Partial<SiskoDatabase>;
    return {
      profile: parsed.profile ?? INITIAL_SISKO_DATA.profile,
      students: parsed.students ?? INITIAL_SISKO_DATA.students,
      teachers: parsed.teachers ?? INITIAL_SISKO_DATA.teachers,
      attendance: parsed.attendance ?? INITIAL_SISKO_DATA.attendance,
      grades: parsed.grades ?? INITIAL_SISKO_DATA.grades,
      tuitions: parsed.tuitions ?? INITIAL_SISKO_DATA.tuitions,
      schedules: parsed.schedules ?? INITIAL_SISKO_DATA.schedules,
      announcements: parsed.announcements ?? INITIAL_SISKO_DATA.announcements,
      news: parsed.news ?? INITIAL_SISKO_DATA.news,
    };
  } catch {
    return INITIAL_SISKO_DATA;
  }
}

interface UseSiskoStoreOptions {
  authReady: boolean;
  d1Available: boolean;
  currentUserId: string | null;
  onRemoteUsersLoaded?: (users: Omit<UserAccount, 'passwordHash'>[]) => void;
}

export function useSiskoStore({
  authReady,
  d1Available,
  currentUserId,
  onRemoteUsersLoaded,
}: UseSiskoStoreOptions) {
  const [db, setDb] = useState<SiskoDatabase>(loadInitialData);
  const [publicStats, setPublicStats] = useState<{
    activeStudentsCount: number;
    teachersCount: number;
  } | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Sync from Cloudflare D1 when active
  useEffect(() => {
    if (!authReady || !d1Available) return;
    let cancelled = false;

    async function sync() {
      try {
        if (!currentUserId) {
          const feed = await fetchPublicFeed();
          if (cancelled) return;
          setPublicStats({
            activeStudentsCount: feed.activeStudentsCount,
            teachersCount: feed.teachersCount,
          });
          setDb((prev) => ({
            ...prev,
            profile: feed.profile,
            news: feed.news,
            announcements: feed.announcements,
          }));
        } else {
          const res = await fetchDashboardBootstrap();
          if (cancelled) return;
          setDb(res.db);
          setPublicStats({
            activeStudentsCount: res.db.students.filter((s) => s.status === 'Aktif').length,
            teachersCount: res.db.teachers.length,
          });
          onRemoteUsersLoaded?.(res.users);
        }
        setSyncError(null);
      } catch (err) {
        if (!cancelled) {
          setSyncError(err instanceof Error ? err.message : 'Gagal menyinkronkan data D1.');
        }
      }
    }

    sync();
    return () => {
      cancelled = true;
    };
  }, [authReady, d1Available, currentUserId, onRemoteUsersLoaded]);

  // Persist to localStorage only in local fallback mode
  useEffect(() => {
    if (!authReady || d1Available) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [db, authReady, d1Available]);

  const reportError = useCallback((err: unknown) => {
    setSyncError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan ke D1.');
  }, []);

  const updateProfile = useCallback(
    (profile: SchoolProfile) => {
      setDb((prev) => ({ ...prev, profile }));
      if (d1Available) {
        void remoteApi.updateProfile(profile).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const resetDemoData = useCallback(() => {
    if (d1Available) {
      void remoteApi
        .resetSchoolData()
        .then(() => fetchDashboardBootstrap())
        .then((res) => {
          setDb(res.db);
          onRemoteUsersLoaded?.(res.users);
        })
        .catch(reportError);
      return;
    }
    setDb(INITIAL_SISKO_DATA);
  }, [d1Available, onRemoteUsersLoaded, reportError]);

  // Students CRUD
  const addStudent = useCallback(
    (student: Omit<Student, 'id'>) => {
      const tempId = `std-${Date.now()}`;
      setDb((prev) => ({
        ...prev,
        students: [{ ...student, id: tempId }, ...prev.students],
      }));
      if (d1Available) {
        void remoteApi
          .addStudent(student)
          .then(({ id }) => {
            setDb((prev) => ({
              ...prev,
              students: prev.students.map((s) => (s.id === tempId ? { ...s, id } : s)),
            }));
          })
          .catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const updateStudent = useCallback(
    (id: string, patch: Partial<Student>) => {
      setDb((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
      if (d1Available) {
        void remoteApi.updateStudent(id, patch).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const deleteStudent = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        attendance: prev.attendance.filter((a) => a.studentId !== id),
        grades: prev.grades.filter((g) => g.studentId !== id),
        tuitions: prev.tuitions.filter((t) => t.studentId !== id),
      }));
      if (d1Available) {
        void remoteApi.deleteStudent(id).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  // Teachers CRUD
  const addTeacher = useCallback(
    (teacher: Omit<Teacher, 'id'>) => {
      const tempId = `tch-${Date.now()}`;
      setDb((prev) => ({
        ...prev,
        teachers: [{ ...teacher, id: tempId }, ...prev.teachers],
      }));
      if (d1Available) {
        void remoteApi
          .addTeacher(teacher)
          .then(({ id }) => {
            setDb((prev) => ({
              ...prev,
              teachers: prev.teachers.map((t) => (t.id === tempId ? { ...t, id } : t)),
            }));
          })
          .catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const updateTeacher = useCallback(
    (id: string, patch: Partial<Teacher>) => {
      setDb((prev) => ({
        ...prev,
        teachers: prev.teachers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
      if (d1Available) {
        void remoteApi.updateTeacher(id, patch).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const deleteTeacher = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== id),
      }));
      if (d1Available) {
        void remoteApi.deleteTeacher(id).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  // Attendance operations
  const upsertAttendance = useCallback(
    (date: string, studentId: string, kelas: KelasOption, status: AttendanceStatus, catatan?: string) => {
      setDb((prev) => {
        const idx = prev.attendance.findIndex((a) => a.date === date && a.studentId === studentId);
        if (idx >= 0) {
          const updated = [...prev.attendance];
          updated[idx] = { ...updated[idx], status, catatan: catatan ?? updated[idx].catatan };
          return { ...prev, attendance: updated };
        }
        const newRec: AttendanceRecord = {
          id: `att-${date}-${studentId}`,
          date,
          studentId,
          kelas,
          status,
          catatan: catatan ?? '',
        };
        return { ...prev, attendance: [...prev.attendance, newRec] };
      });
      if (d1Available) {
        void remoteApi.upsertAttendance({ date, studentId, kelas, status, catatan }).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const markClassAllPresent = useCallback(
    (date: string, kelas: KelasOption) => {
      setDb((prev) => {
        const targetStudents = prev.students.filter((s) => s.kelas === kelas && s.status === 'Aktif');
        const nextAttendance = [...prev.attendance];
        targetStudents.forEach((student) => {
          const idx = nextAttendance.findIndex((a) => a.date === date && a.studentId === student.id);
          if (idx >= 0) {
            nextAttendance[idx] = { ...nextAttendance[idx], status: 'Hadir', catatan: '' };
          } else {
            nextAttendance.push({
              id: `att-${date}-${student.id}`,
              date,
              studentId: student.id,
              kelas,
              status: 'Hadir',
              catatan: '',
            });
          }
        });
        return { ...prev, attendance: nextAttendance };
      });
      if (d1Available) {
        void remoteApi.markClassAllPresent(date, kelas).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  // Grades operations
  const upsertGrade = useCallback(
    (
      studentId: string,
      kelas: KelasOption,
      mataPelajaran: string,
      semester: string,
      scores: { tugas: number; uts: number; uas: number }
    ) => {
      setDb((prev) => {
        const idx = prev.grades.findIndex(
          (g) =>
            g.studentId === studentId &&
            g.mataPelajaran === mataPelajaran &&
            g.semester === semester
        );
        if (idx >= 0) {
          const next = [...prev.grades];
          next[idx] = { ...next[idx], ...scores };
          return { ...prev, grades: next };
        }
        const newGrade: GradeRecord = {
          id: `grd-${Date.now()}-${studentId}`,
          studentId,
          kelas,
          mataPelajaran,
          semester,
          ...scores,
        };
        return { ...prev, grades: [...prev.grades, newGrade] };
      });
      if (d1Available) {
        void remoteApi
          .upsertGrade({ studentId, kelas, mataPelajaran, semester, ...scores })
          .catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  // Tuition operations
  const payTuition = useCallback(
    (billId: string, metodeBayar: PaymentMethod) => {
      const receiptSuffix = String(Math.floor(1000 + Math.random() * 9000));
      const optimisticKwitansi = `KW-2026-${receiptSuffix}`;
      setDb((prev) => ({
        ...prev,
        tuitions: prev.tuitions.map((bill) => {
          if (bill.id !== billId) return bill;
          return {
            ...bill,
            status: 'Lunas',
            tanggalBayar: TODAY_ISO,
            metodeBayar,
            nomorKwitansi: optimisticKwitansi,
          };
        }),
      }));
      if (d1Available) {
        void remoteApi
          .payTuition(billId, metodeBayar)
          .then(({ nomorKwitansi }) => {
            setDb((prev) => ({
              ...prev,
              tuitions: prev.tuitions.map((bill) =>
                bill.id === billId ? { ...bill, nomorKwitansi } : bill
              ),
            }));
          })
          .catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const generateMonthlyBills = useCallback(
    (bulan: string, kelas: KelasOption | 'SEMUA') => {
      setDb((prev) => {
        const activeStudents = prev.students.filter(
          (s) => s.status === 'Aktif' && (kelas === 'SEMUA' || s.kelas === kelas)
        );
        const newBills: TuitionBill[] = [];
        activeStudents.forEach((student) => {
          const exists = prev.tuitions.some(
            (t) => t.studentId === student.id && t.bulan.toLowerCase() === bulan.toLowerCase()
          );
          if (!exists) {
            newBills.push({
              id: `spp-${Date.now()}-${student.id}`,
              studentId: student.id,
              bulan,
              nominal: prev.profile.nominalSpp,
              status: 'Belum Bayar',
            });
          }
        });
        return { ...prev, tuitions: [...newBills, ...prev.tuitions] };
      });
      if (d1Available) {
        void remoteApi
          .generateMonthlyBills(bulan, kelas)
          .then(() => fetchDashboardBootstrap())
          .then((res) => setDb(res.db))
          .catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  // Schedule CRUD
  const addSchedule = useCallback(
    (slot: Omit<ScheduleSlot, 'id'>) => {
      const tempId = `sch-${Date.now()}`;
      setDb((prev) => ({
        ...prev,
        schedules: [...prev.schedules, { ...slot, id: tempId }],
      }));
      if (d1Available) {
        void remoteApi
          .addSchedule(slot)
          .then(({ id }) => {
            setDb((prev) => ({
              ...prev,
              schedules: prev.schedules.map((s) => (s.id === tempId ? { ...s, id } : s)),
            }));
          })
          .catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const deleteSchedule = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        schedules: prev.schedules.filter((s) => s.id !== id),
      }));
      if (d1Available) {
        void remoteApi.deleteSchedule(id).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  // Announcements CRUD
  const addAnnouncement = useCallback(
    (ann: Omit<Announcement, 'id'>) => {
      const tempId = `ann-${Date.now()}`;
      setDb((prev) => ({
        ...prev,
        announcements: [{ ...ann, id: tempId }, ...prev.announcements],
      }));
      if (d1Available) {
        void remoteApi
          .addAnnouncement(ann)
          .then(({ id }) => {
            setDb((prev) => ({
              ...prev,
              announcements: prev.announcements.map((a) => (a.id === tempId ? { ...a, id } : a)),
            }));
          })
          .catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const deleteAnnouncement = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        announcements: prev.announcements.filter((a) => a.id !== id),
      }));
      if (d1Available) {
        void remoteApi.deleteAnnouncement(id).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  // School News CRUD
  const addNews = useCallback(
    (item: Omit<SchoolNews, 'id'>) => {
      const tempId = `news-${Date.now()}`;
      setDb((prev) => ({
        ...prev,
        news: [
          { ...item, id: tempId },
          ...prev.news.map((n) => (item.unggulan ? { ...n, unggulan: false } : n)),
        ],
      }));
      if (d1Available) {
        void remoteApi
          .addNews(item)
          .then(({ id }) => {
            setDb((prev) => ({
              ...prev,
              news: prev.news.map((n) => (n.id === tempId ? { ...n, id } : n)),
            }));
          })
          .catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const updateNews = useCallback(
    (id: string, patch: Partial<SchoolNews>) => {
      setDb((prev) => ({
        ...prev,
        news: prev.news.map((n) => {
          if (n.id === id) return { ...n, ...patch };
          if (patch.unggulan) return { ...n, unggulan: false };
          return n;
        }),
      }));
      if (d1Available) {
        void remoteApi.updateNews(id, patch).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  const deleteNews = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        news: prev.news.filter((n) => n.id !== id),
      }));
      if (d1Available) {
        void remoteApi.deleteNews(id).catch(reportError);
      }
    },
    [d1Available, reportError]
  );

  return {
    db,
    publicStats,
    syncError,
    clearSyncError: useCallback(() => setSyncError(null), []),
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
  };
}
