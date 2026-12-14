import { Calendar, Megaphone, Plus, Trash2, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { TODAY_ISO } from '../data/seedData';
import {
  Announcement,
  AnnouncementCategory,
  HariSekolah,
  KELAS_LIST,
  KelasOption,
  MATA_PELAJARAN_LIST,
  ScheduleSlot,
  Teacher,
} from '../types/sisko';
import { formatTanggalIndo } from '../utils/formatters';

interface ScheduleModuleProps {
  schedules: ScheduleSlot[];
  announcements: Announcement[];
  teachers: Teacher[];
  canManageSchedule?: boolean;
  canManageAnnouncements?: boolean;
  defaultKelas?: KelasOption;
  onAddSchedule: (slot: Omit<ScheduleSlot, 'id'>) => void;
  onDeleteSchedule: (id: string) => void;
  onAddAnnouncement: (ann: Omit<Announcement, 'id'>) => void;
  onDeleteAnnouncement: (id: string) => void;
}

const HARI_LIST: HariSekolah[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

export function ScheduleModule({
  schedules,
  announcements,
  teachers,
  canManageSchedule = true,
  canManageAnnouncements = true,
  defaultKelas = 'X TKR 1',
  onAddSchedule,
  onDeleteSchedule,
  onAddAnnouncement,
  onDeleteAnnouncement,
}: ScheduleModuleProps) {
  const [selectedKelas, setSelectedKelas] = useState<KelasOption>(defaultKelas);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [annModalOpen, setAnnModalOpen] = useState(false);

  const [slotForm, setSlotForm] = useState<Omit<ScheduleSlot, 'id'>>({
    hari: 'Senin',
    jamMulai: '07:15',
    jamSelesai: '08:45',
    kelas: 'X TKR 1',
    mataPelajaran: 'Pemeliharaan Mesin Kendaraan Ringan',
    guruNama: teachers[0]?.nama ?? 'H. Eko Prasetyo, S.T.',
    ruang: 'Bengkel TKR 1',
  });

  const [annForm, setAnnForm] = useState<Omit<Announcement, 'id'>>({
    judul: '',
    isi: '',
    kategori: 'Akademik',
    tanggal: TODAY_ISO,
    penulis: 'Tata Usaha',
    dipin: false,
  });

  const filteredSchedules = useMemo(
    () =>
      schedules
        .filter((s) => s.kelas === selectedKelas)
        .sort((a, b) => a.jamMulai.localeCompare(b.jamMulai)),
    [schedules, selectedKelas]
  );

  const handleAddSlot = (e: FormEvent) => {
    e.preventDefault();
    onAddSchedule({ ...slotForm, kelas: selectedKelas });
    setScheduleModalOpen(false);
  };

  const handleAddAnn = (e: FormEvent) => {
    e.preventDefault();
    if (!annForm.judul.trim() || !annForm.isi.trim()) return;
    onAddAnnouncement(annForm);
    setAnnForm({
      judul: '',
      isi: '',
      kategori: 'Akademik',
      tanggal: TODAY_ISO,
      penulis: 'Tata Usaha',
      dipin: false,
    });
    setAnnModalOpen(false);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left: Weekly Timetable */}
      <div className="space-y-4 xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-500" />
            <h3 className="text-base font-semibold text-slate-900">Jadwal Pelajaran</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedKelas}
              onChange={(e) => setSelectedKelas(e.target.value as KelasOption)}
              aria-label="Filter Kelas Jadwal"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              {KELAS_LIST.map((k) => (
                <option key={k} value={k}>
                  Kelas {k}
                </option>
              ))}
            </select>
            {canManageSchedule && (
              <button
                type="button"
                onClick={() => {
                  setSlotForm((prev) => ({ ...prev, kelas: selectedKelas }));
                  setScheduleModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                Tambah Jadwal
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {HARI_LIST.map((hari) => {
            const slots = filteredSchedules.filter((s) => s.hari === hari);
            return (
              <div key={hari} className="rounded-xl border border-slate-200 bg-white p-4">
                <h4 className="border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
                  {hari}
                </h4>
                {slots.length === 0 ? (
                  <p className="pt-3 text-xs text-slate-400">Belum ada jadwal untuk hari {hari}.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between gap-3 py-2.5 last:pb-0"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900">{slot.mataPelajaran}</p>
                          <p className="text-xs text-slate-500">
                            {slot.guruNama} · {slot.ruang}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs text-slate-600 tabular-nums">
                            {slot.jamMulai} – {slot.jamSelesai}
                          </span>
                          {canManageSchedule && (
                            <button
                              type="button"
                              onClick={() => onDeleteSchedule(slot.id)}
                              aria-label={`Hapus jadwal ${slot.mataPelajaran}`}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Announcements */}
      <div className="space-y-4 xl:col-span-5">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-slate-500" />
            <h3 className="text-base font-semibold text-slate-900">Papan Pengumuman</h3>
          </div>
          {canManageAnnouncements && (
            <button
              type="button"
              onClick={() => setAnnModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Buat Pengumuman
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {announcements.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Belum ada pengumuman.</p>
          ) : (
            announcements.map((ann) => (
              <article key={ann.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      {ann.kategori} · {formatTanggalIndo(ann.tanggal)} · {ann.penulis}
                    </p>
                    <h4 className="mt-1 text-sm font-semibold text-slate-900">{ann.judul}</h4>
                  </div>
                  {canManageAnnouncements && (
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(ann.id)}
                      aria-label={`Hapus pengumuman ${ann.judul}`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{ann.isi}</p>
              </article>
            ))
          )}
        </div>
      </div>

      {/* Schedule Modal */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">
                Tambah Jadwal Kelas {selectedKelas}
              </h3>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddSlot} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Hari</label>
                  <select
                    value={slotForm.hari}
                    onChange={(e) =>
                      setSlotForm({ ...slotForm, hari: e.target.value as HariSekolah })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {HARI_LIST.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Mulai</label>
                  <input
                    type="time"
                    value={slotForm.jamMulai}
                    onChange={(e) => setSlotForm({ ...slotForm, jamMulai: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Selesai</label>
                  <input
                    type="time"
                    value={slotForm.jamSelesai}
                    onChange={(e) => setSlotForm({ ...slotForm, jamSelesai: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Mata Pelajaran
                </label>
                <select
                  value={slotForm.mataPelajaran}
                  onChange={(e) => setSlotForm({ ...slotForm, mataPelajaran: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {MATA_PELAJARAN_LIST.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Guru Pengampu</label>
                <select
                  value={slotForm.guruNama}
                  onChange={(e) => setSlotForm({ ...slotForm, guruNama: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.nama}>
                      {t.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Ruangan</label>
                <input
                  required
                  value={slotForm.ruang}
                  onChange={(e) => setSlotForm({ ...slotForm, ruang: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Announcement Modal */}
      {annModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">Publikasi Pengumuman</h3>
              <button
                type="button"
                onClick={() => setAnnModalOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddAnn} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Judul</label>
                <input
                  required
                  value={annForm.judul}
                  onChange={(e) => setAnnForm({ ...annForm, judul: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Kategori</label>
                  <select
                    value={annForm.kategori}
                    onChange={(e) =>
                      setAnnForm({
                        ...annForm,
                        kategori: e.target.value as AnnouncementCategory,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Akademik">Akademik</option>
                    <option value="Kesiswaan">Kesiswaan</option>
                    <option value="Keuangan">Keuangan</option>
                    <option value="Umum">Umum</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Penulis</label>
                  <input
                    required
                    value={annForm.penulis}
                    onChange={(e) => setAnnForm({ ...annForm, penulis: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Isi Pengumuman
                </label>
                <textarea
                  required
                  rows={4}
                  value={annForm.isi}
                  onChange={(e) => setAnnForm({ ...annForm, isi: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAnnModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Terbitkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
