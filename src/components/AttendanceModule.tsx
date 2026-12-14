import { CheckCheck, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TODAY_ISO } from '../data/seedData';
import {
  AttendanceRecord,
  AttendanceStatus,
  KELAS_LIST,
  KelasOption,
  Student,
} from '../types/sisko';
import { exportToCsv, formatTanggalIndo } from '../utils/formatters';

interface AttendanceModuleProps {
  students: Student[];
  attendance: AttendanceRecord[];
  studentScopeId?: string;
  onUpsert: (
    date: string,
    studentId: string,
    kelas: KelasOption,
    status: AttendanceStatus,
    catatan?: string
  ) => void;
  onMarkAllPresent: (date: string, kelas: KelasOption) => void;
}

const STATUS_OPTIONS: AttendanceStatus[] = ['Hadir', 'Sakit', 'Izin', 'Alfa'];

export function AttendanceModule({
  students,
  attendance,
  studentScopeId,
  onUpsert,
  onMarkAllPresent,
}: AttendanceModuleProps) {
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);
  const [selectedKelas, setSelectedKelas] = useState<KelasOption>('X TKR 1');

  // Student personal attendance history view
  const scopedStudent = useMemo(
    () => (studentScopeId ? students.find((s) => s.id === studentScopeId) ?? null : null),
    [studentScopeId, students]
  );

  const personalRecords = useMemo(() => {
    if (!scopedStudent) return [];
    return attendance
      .filter((a) => a.studentId === scopedStudent.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [attendance, scopedStudent]);

  const classStudents = useMemo(
    () => students.filter((s) => s.kelas === selectedKelas && s.status === 'Aktif'),
    [students, selectedKelas]
  );

  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    attendance
      .filter((a) => a.date === selectedDate && a.kelas === selectedKelas)
      .forEach((a) => map.set(a.studentId, a));
    return map;
  }, [attendance, selectedDate, selectedKelas]);

  const summary = useMemo(() => {
    let hadir = 0;
    let sakit = 0;
    let izin = 0;
    let alfa = 0;
    let belum = 0;
    classStudents.forEach((s) => {
      const rec = recordMap.get(s.id);
      if (!rec) belum++;
      else if (rec.status === 'Hadir') hadir++;
      else if (rec.status === 'Sakit') sakit++;
      else if (rec.status === 'Izin') izin++;
      else if (rec.status === 'Alfa') alfa++;
    });
    return { hadir, sakit, izin, alfa, belum };
  }, [classStudents, recordMap]);

  if (scopedStudent) {
    const counts = {
      hadir: personalRecords.filter((r) => r.status === 'Hadir').length,
      sakit: personalRecords.filter((r) => r.status === 'Sakit').length,
      izin: personalRecords.filter((r) => r.status === 'Izin').length,
      alfa: personalRecords.filter((r) => r.status === 'Alfa').length,
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs text-slate-500">Hadir</p>
            <p className="mt-1 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
              {counts.hadir}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs text-slate-500">Sakit</p>
            <p className="mt-1 font-mono text-xl font-semibold text-amber-700 tabular-nums">
              {counts.sakit}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs text-slate-500">Izin</p>
            <p className="mt-1 font-mono text-xl font-semibold text-blue-700 tabular-nums">
              {counts.izin}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs text-slate-500">Alfa</p>
            <p className="mt-1 font-mono text-xl font-semibold text-red-600 tabular-nums">
              {counts.alfa}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            Riwayat Kehadiran · <strong className="text-slate-900">{scopedStudent.nama}</strong> ·
            Kelas {scopedStudent.kelas}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-white text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {personalRecords.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-10 text-center text-sm text-slate-500">
                      Belum ada riwayat presensi tercatat.
                    </td>
                  </tr>
                ) : (
                  personalRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                        {formatTanggalIndo(rec.date)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold ${
                            rec.status === 'Hadir'
                              ? 'text-emerald-700'
                              : rec.status === 'Sakit'
                                ? 'text-amber-700'
                                : rec.status === 'Izin'
                                  ? 'text-blue-700'
                                  : 'text-red-600'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{rec.catatan || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  const handleExport = () => {
    exportToCsv(
      `absensi-${selectedKelas}-${selectedDate}.csv`,
      ['Tanggal', 'Kelas', 'NIS', 'Nama Siswa', 'Status', 'Catatan'],
      classStudents.map((s) => {
        const rec = recordMap.get(s.id);
        return [
          selectedDate,
          selectedKelas,
          s.nis,
          s.nama,
          rec?.status ?? 'Belum Dicatat',
          rec?.catatan ?? '',
        ];
      })
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="sr-only" htmlFor="att-date">
              Tanggal Presensi
            </label>
            <input
              id="att-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {KELAS_LIST.map((kelas) => (
              <button
                key={kelas}
                type="button"
                onClick={() => setSelectedKelas(kelas)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedKelas === kelas
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {kelas}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => onMarkAllPresent(selectedDate, selectedKelas)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <CheckCheck className="h-4 w-4" />
            Tandai Semua Hadir
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Hadir</p>
          <p className="mt-1 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
            {summary.hadir}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Sakit</p>
          <p className="mt-1 font-mono text-xl font-semibold text-amber-700 tabular-nums">
            {summary.sakit}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Izin</p>
          <p className="mt-1 font-mono text-xl font-semibold text-blue-700 tabular-nums">
            {summary.izin}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Alfa</p>
          <p className="mt-1 font-mono text-xl font-semibold text-red-600 tabular-nums">
            {summary.alfa}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Belum Diisi</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-700 tabular-nums">
            {summary.belum}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          Daftar Presensi Kelas <strong className="text-slate-900">{selectedKelas}</strong> ·{' '}
          {formatTanggalIndo(selectedDate)}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-xs font-medium text-slate-500">
                <th className="px-4 py-3">NIS</th>
                <th className="px-4 py-3">Nama Siswa</th>
                <th className="px-4 py-3">Status Kehadiran</th>
                <th className="px-4 py-3">Catatan / Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                    Belum ada siswa aktif pada kelas {selectedKelas}.
                  </td>
                </tr>
              ) : (
                classStudents.map((student) => {
                  const rec = recordMap.get(student.id);
                  const currentStatus = rec?.status;
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {student.nis}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {student.nama}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                          {STATUS_OPTIONS.map((status) => {
                            const active = currentStatus === status;
                            let activeStyle = 'bg-white text-slate-900 shadow-xs';
                            if (active && status === 'Hadir') {
                              activeStyle = 'bg-emerald-600 text-white';
                            } else if (active && status === 'Sakit') {
                              activeStyle = 'bg-amber-600 text-white';
                            } else if (active && status === 'Izin') {
                              activeStyle = 'bg-blue-600 text-white';
                            } else if (active && status === 'Alfa') {
                              activeStyle = 'bg-red-600 text-white';
                            }
                            return (
                              <button
                                key={status}
                                type="button"
                                onClick={() =>
                                  onUpsert(
                                    selectedDate,
                                    student.id,
                                    selectedKelas,
                                    status,
                                    rec?.catatan ?? ''
                                  )
                                }
                                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                  active
                                    ? activeStyle
                                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                                }`}
                              >
                                {status}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={rec?.catatan ?? ''}
                          onChange={(e) =>
                            onUpsert(
                              selectedDate,
                              student.id,
                              selectedKelas,
                              currentStatus ?? 'Hadir',
                              e.target.value
                            )
                          }
                          placeholder="Tambahkan keterangan..."
                          className="w-full min-w-[200px] rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
