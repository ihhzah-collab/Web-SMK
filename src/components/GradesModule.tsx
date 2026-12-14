import { FileText, Printer, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  GradeRecord,
  KELAS_LIST,
  KelasOption,
  MATA_PELAJARAN_LIST,
  SchoolProfile,
  Student,
} from '../types/sisko';
import { computeFinalScore, getPredikat } from '../utils/formatters';

interface GradesModuleProps {
  profile: SchoolProfile;
  students: Student[];
  grades: GradeRecord[];
  studentScopeId?: string;
  onUpsertGrade: (
    studentId: string,
    kelas: KelasOption,
    mataPelajaran: string,
    semester: string,
    scores: { tugas: number; uts: number; uas: number }
  ) => void;
}

const SEMESTER_OPTIONS = ['Ganjil 2026/2027', 'Genap 2026/2027'];

export function GradesModule({
  profile,
  students,
  grades,
  studentScopeId,
  onUpsertGrade,
}: GradesModuleProps) {
  const [selectedKelas, setSelectedKelas] = useState<KelasOption>('X TKR 1');
  const [selectedMapel, setSelectedMapel] = useState<string>(
    'Pemeliharaan Mesin Kendaraan Ringan'
  );
  const [selectedSemester, setSelectedSemester] = useState<string>('Ganjil 2026/2027');
  const [raporStudent, setRaporStudent] = useState<Student | null>(null);

  const scopedStudent = useMemo(
    () => (studentScopeId ? students.find((s) => s.id === studentScopeId) ?? null : null),
    [studentScopeId, students]
  );

  const classStudents = useMemo(
    () => students.filter((s) => s.kelas === selectedKelas && s.status === 'Aktif'),
    [students, selectedKelas]
  );

  const getScore = (studentId: string) => {
    return (
      grades.find(
        (g) =>
          g.studentId === studentId &&
          g.mataPelajaran === selectedMapel &&
          g.semester === selectedSemester
      ) ?? { tugas: 0, uts: 0, uas: 0 }
    );
  };

  const handleNumericChange = (
    studentId: string,
    field: 'tugas' | 'uts' | 'uas',
    rawValue: string
  ) => {
    const parsed = Math.max(0, Math.min(100, Number(rawValue) || 0));
    const current = getScore(studentId);
    onUpsertGrade(studentId, selectedKelas, selectedMapel, selectedSemester, {
      tugas: current.tugas,
      uts: current.uts,
      uas: current.uas,
      [field]: parsed,
    });
  };

  const activeRaporTarget = scopedStudent ?? raporStudent;

  const raporRows = useMemo(() => {
    if (!activeRaporTarget) return [];
    return MATA_PELAJARAN_LIST.map((mapel) => {
      const rec = grades.find(
        (g) =>
          g.studentId === activeRaporTarget.id &&
          g.mataPelajaran === mapel &&
          g.semester === selectedSemester
      );
      const nilaiAkhir = rec ? computeFinalScore(rec.tugas, rec.uts, rec.uas) : null;
      return {
        mapel,
        rec,
        nilaiAkhir,
        predikat: nilaiAkhir !== null ? getPredikat(nilaiAkhir) : null,
      };
    });
  }, [activeRaporTarget, grades, selectedSemester]);

  // Student personal report view
  if (scopedStudent) {
    return (
      <div className="space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              aria-label="Pilih Semester"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              {SEMESTER_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-500">
              {scopedStudent.nama} · Kelas {scopedStudent.kelas}
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" />
            Cetak Rapor
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="border-b border-slate-900 pb-4 text-center">
            <h2 className="text-lg font-bold text-slate-900">{profile.namaSekolah}</h2>
            <p className="text-xs text-slate-600">
              {profile.alamat} · NPSN {profile.npsn}
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              LAPORAN HASIL BELAJAR SISWA ({selectedSemester.toUpperCase()})
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-500">Nama Siswa:</span>{' '}
              <strong className="text-slate-900">{scopedStudent.nama}</strong>
            </div>
            <div>
              <span className="text-slate-500">Kelas:</span>{' '}
              <strong className="text-slate-900">{scopedStudent.kelas}</strong>
            </div>
            <div>
              <span className="text-slate-500">NIS / NISN:</span>{' '}
              <strong className="font-mono text-slate-900">
                {scopedStudent.nis} / {scopedStudent.nisn}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">KKM Sekolah:</span>{' '}
              <strong className="font-mono text-slate-900">{profile.kkmDefault}</strong>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse border border-slate-200 text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-700">
                  <th className="border border-slate-200 px-3 py-2.5 text-left">Mata Pelajaran</th>
                  <th className="border border-slate-200 px-3 py-2.5 text-right">Tugas</th>
                  <th className="border border-slate-200 px-3 py-2.5 text-right">UTS</th>
                  <th className="border border-slate-200 px-3 py-2.5 text-right">UAS</th>
                  <th className="border border-slate-200 px-3 py-2.5 text-right">Nilai Akhir</th>
                  <th className="border border-slate-200 px-3 py-2.5 text-left">Predikat</th>
                </tr>
              </thead>
              <tbody>
                {raporRows.map((row) => (
                  <tr key={row.mapel}>
                    <td className="border border-slate-200 px-3 py-2.5 font-medium text-slate-900">
                      {row.mapel}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-right font-mono tabular-nums">
                      {row.rec ? row.rec.tugas : '-'}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-right font-mono tabular-nums">
                      {row.rec ? row.rec.uts : '-'}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-right font-mono tabular-nums">
                      {row.rec ? row.rec.uas : '-'}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                      {row.nilaiAkhir ?? '-'}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5">
                      {row.predikat
                        ? `${row.predikat.huruf} (${row.predikat.keterangan})`
                        : 'Belum dinilai'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedKelas}
            onChange={(e) => setSelectedKelas(e.target.value as KelasOption)}
            aria-label="Pilih Kelas"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            {KELAS_LIST.map((k) => (
              <option key={k} value={k}>
                Kelas {k}
              </option>
            ))}
          </select>

          <select
            value={selectedMapel}
            onChange={(e) => setSelectedMapel(e.target.value)}
            aria-label="Pilih Mata Pelajaran"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            {MATA_PELAJARAN_LIST.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            aria-label="Pilih Semester"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            {SEMESTER_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-slate-500">
          Bobot Nilai: Tugas <span className="font-mono">30%</span> · UTS{' '}
          <span className="font-mono">30%</span> · UAS <span className="font-mono">40%</span> · KKM{' '}
          <span className="font-mono font-semibold text-slate-800">{profile.kkmDefault}</span>
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-4 py-3">NIS</th>
                <th className="px-4 py-3">Nama Siswa</th>
                <th className="px-4 py-3 text-right">Tugas (30%)</th>
                <th className="px-4 py-3 text-right">UTS (30%)</th>
                <th className="px-4 py-3 text-right">UAS (40%)</th>
                <th className="px-4 py-3 text-right">Nilai Akhir</th>
                <th className="px-4 py-3">Predikat & Ketuntasan</th>
                <th className="px-4 py-3 text-right">Rapor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    Belum ada siswa aktif pada kelas {selectedKelas}.
                  </td>
                </tr>
              ) : (
                classStudents.map((student) => {
                  const score = getScore(student.id);
                  const finalScore = computeFinalScore(score.tugas, score.uts, score.uas);
                  const hasAny = score.tugas > 0 || score.uts > 0 || score.uas > 0;
                  const pred = getPredikat(finalScore);
                  const tuntas = finalScore >= profile.kkmDefault;

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {student.nis}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {student.nama}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={score.tugas || ''}
                          placeholder="0"
                          onChange={(e) => handleNumericChange(student.id, 'tugas', e.target.value)}
                          aria-label={`Nilai Tugas ${student.nama}`}
                          className="w-20 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={score.uts || ''}
                          placeholder="0"
                          onChange={(e) => handleNumericChange(student.id, 'uts', e.target.value)}
                          aria-label={`Nilai UTS ${student.nama}`}
                          className="w-20 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={score.uas || ''}
                          placeholder="0"
                          onChange={(e) => handleNumericChange(student.id, 'uas', e.target.value)}
                          aria-label={`Nilai UAS ${student.nama}`}
                          className="w-20 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {hasAny ? finalScore : '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {!hasAny ? (
                          <span className="text-xs text-slate-400">Belum dinilai</span>
                        ) : (
                          <span
                            className={`text-xs font-semibold ${
                              tuntas ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {pred.huruf} · {tuntas ? 'Tuntas' : 'Remedial'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setRaporStudent(student)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Lihat Rapor
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {raporStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="no-print flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="text-base font-semibold text-slate-900">Pratinjau Rapor Siswa</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak Rapor
                </button>
                <button
                  type="button"
                  onClick={() => setRaporStudent(null)}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div className="border-b border-slate-900 pb-4 text-center">
                <h2 className="text-lg font-bold text-slate-900">{profile.namaSekolah}</h2>
                <p className="text-xs text-slate-600">
                  {profile.alamat} · NPSN {profile.npsn}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  LAPORAN HASIL BELAJAR SISWA ({selectedSemester.toUpperCase()})
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Nama Siswa:</span>{' '}
                  <strong className="text-slate-900">{raporStudent.nama}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Kelas:</span>{' '}
                  <strong className="text-slate-900">{raporStudent.kelas}</strong>
                </div>
                <div>
                  <span className="text-slate-500">NIS / NISN:</span>{' '}
                  <strong className="font-mono text-slate-900">
                    {raporStudent.nis} / {raporStudent.nisn}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">KKM Sekolah:</span>{' '}
                  <strong className="font-mono text-slate-900">{profile.kkmDefault}</strong>
                </div>
              </div>

              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-700">
                    <th className="border border-slate-300 px-3 py-2 text-left">Mata Pelajaran</th>
                    <th className="border border-slate-300 px-3 py-2 text-right">Tugas</th>
                    <th className="border border-slate-300 px-3 py-2 text-right">UTS</th>
                    <th className="border border-slate-300 px-3 py-2 text-right">UAS</th>
                    <th className="border border-slate-300 px-3 py-2 text-right">Nilai Akhir</th>
                    <th className="border border-slate-300 px-3 py-2 text-left">Predikat</th>
                  </tr>
                </thead>
                <tbody>
                  {raporRows.map((row) => (
                    <tr key={row.mapel}>
                      <td className="border border-slate-300 px-3 py-2 font-medium text-slate-900">
                        {row.mapel}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">
                        {row.rec ? row.rec.tugas : '-'}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">
                        {row.rec ? row.rec.uts : '-'}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono tabular-nums">
                        {row.rec ? row.rec.uas : '-'}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono font-semibold tabular-nums">
                        {row.nilaiAkhir ?? '-'}
                      </td>
                      <td className="border border-slate-300 px-3 py-2">
                        {row.predikat
                          ? `${row.predikat.huruf} (${row.predikat.keterangan})`
                          : 'Belum dinilai'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-between pt-6 text-xs text-slate-700">
                <div>
                  <p>Mengetahui,</p>
                  <p>Orang Tua / Wali</p>
                  <p className="mt-12 font-medium text-slate-900">{raporStudent.namaWali}</p>
                </div>
                <div className="text-right">
                  <p>Kepala Sekolah,</p>
                  <p>{profile.namaSekolah}</p>
                  <p className="mt-12 font-medium text-slate-900">{profile.kepalaSekolah}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
