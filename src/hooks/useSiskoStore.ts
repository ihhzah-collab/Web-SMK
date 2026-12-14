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
} from '../types/sisko';
import { INITIAL_SISKO_DATA, TODAY_ISO } from '../data/seedData';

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

export function useSiskoStore() {
  const [db, setDb] = useState<SiskoDatabase>(loadInitialData);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [db]);

  const updateProfile = useCallback((profile: SchoolProfile) => {
    setDb((prev) => ({ ...prev, profile }));
  }, []);

  const resetDemoData = useCallback(() => {
    setDb(INITIAL_SISKO_DATA);
  }, []);

  // Students CRUD
  const addStudent = useCallback((student: Omit<Student, 'id'>) => {
    const id = `std-${Date.now()}`;
    setDb((prev) => ({
      ...prev,
      students: [{ ...student, id }, ...prev.students],
    }));
  }, []);

  const updateStudent = useCallback((id: string, patch: Partial<Student>) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  const deleteStudent = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      attendance: prev.attendance.filter((a) => a.studentId !== id),
      grades: prev.grades.filter((g) => g.studentId !== id),
      tuitions: prev.tuitions.filter((t) => t.studentId !== id),
    }));
  }, []);

  // Teachers CRUD
  const addTeacher = useCallback((teacher: Omit<Teacher, 'id'>) => {
    const id = `tch-${Date.now()}`;
    setDb((prev) => ({
      ...prev,
      teachers: [{ ...teacher, id }, ...prev.teachers],
    }));
  }, []);

  const updateTeacher = useCallback((id: string, patch: Partial<Teacher>) => {
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteTeacher = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== id),
    }));
  }, []);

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
    },
    []
  );

  const markClassAllPresent = useCallback((date: string, kelas: KelasOption) => {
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
  }, []);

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
    },
    []
  );

  // Tuition operations
  const payTuition = useCallback((billId: string, metodeBayar: PaymentMethod) => {
    setDb((prev) => ({
      ...prev,
      tuitions: prev.tuitions.map((bill) => {
        if (bill.id !== billId) return bill;
        const receiptSuffix = String(Math.floor(1000 + Math.random() * 9000));
        return {
          ...bill,
          status: 'Lunas',
          tanggalBayar: TODAY_ISO,
          metodeBayar,
          nomorKwitansi: `KW-2026-${receiptSuffix}`,
        };
      }),
    }));
  }, []);

  const generateMonthlyBills = useCallback((bulan: string, kelas: KelasOption | 'SEMUA') => {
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
  }, []);

  // Schedule CRUD
  const addSchedule = useCallback((slot: Omit<ScheduleSlot, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      schedules: [...prev.schedules, { ...slot, id: `sch-${Date.now()}` }],
    }));
  }, []);

  const deleteSchedule = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((s) => s.id !== id),
    }));
  }, []);

  // Announcements CRUD
  const addAnnouncement = useCallback((ann: Omit<Announcement, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      announcements: [{ ...ann, id: `ann-${Date.now()}` }, ...prev.announcements],
    }));
  }, []);

  const deleteAnnouncement = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
  }, []);

  // School News CRUD
  const addNews = useCallback((item: Omit<SchoolNews, 'id'>) => {
    const newId = `news-${Date.now()}`;
    setDb((prev) => ({
      ...prev,
      news: [
        { ...item, id: newId },
        ...prev.news.map((n) => (item.unggulan ? { ...n, unggulan: false } : n)),
      ],
    }));
  }, []);

  const updateNews = useCallback((id: string, patch: Partial<SchoolNews>) => {
    setDb((prev) => ({
      ...prev,
      news: prev.news.map((n) => {
        if (n.id === id) return { ...n, ...patch };
        if (patch.unggulan) return { ...n, unggulan: false };
        return n;
      }),
    }));
  }, []);

  const deleteNews = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      news: prev.news.filter((n) => n.id !== id),
    }));
  }, []);

  return {
    db,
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
