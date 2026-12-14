import { CheckCircle2, Download, Plus, Printer, Receipt, Search, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  KELAS_LIST,
  KelasOption,
  PaymentMethod,
  SchoolProfile,
  Student,
  TuitionBill,
  TuitionStatus,
} from '../types/sisko';
import { exportToCsv, formatRupiah, formatTanggalIndo } from '../utils/formatters';

interface TuitionModuleProps {
  profile: SchoolProfile;
  students: Student[];
  tuitions: TuitionBill[];
  studentScopeId?: string;
  onPayBill: (billId: string, method: PaymentMethod) => void;
  onGenerateBills: (bulan: string, kelas: KelasOption | 'SEMUA') => void;
}

const BULAN_LIST = [
  'SEMUA',
  'Desember 2026',
  'November 2026',
  'Oktober 2026',
  'Januari 2027',
];

export function TuitionModule({
  profile,
  students,
  tuitions,
  studentScopeId,
  onPayBill,
  onGenerateBills,
}: TuitionModuleProps) {
  const [search, setSearch] = useState('');
  const [bulanFilter, setBulanFilter] = useState(studentScopeId ? 'SEMUA' : 'Desember 2026');
  const [statusFilter, setStatusFilter] = useState<TuitionStatus | 'SEMUA'>('SEMUA');

  const [payModalBill, setPayModalBill] = useState<(TuitionBill & { student?: Student }) | null>(
    null
  );
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Transfer Bank');
  const [receiptBill, setReceiptBill] = useState<(TuitionBill & { student?: Student }) | null>(
    null
  );
  const [generateOpen, setGenerateOpen] = useState(false);
  const [genBulan, setGenBulan] = useState('Januari 2027');
  const [genKelas, setGenKelas] = useState<KelasOption | 'SEMUA'>('SEMUA');

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tuitions
      .filter((b) => !studentScopeId || b.studentId === studentScopeId)
      .map((bill) => ({
        ...bill,
        student: students.find((s) => s.id === bill.studentId),
      }))
      .filter((item) => {
        const matchSearch =
          !q ||
          (item.student?.nama.toLowerCase().includes(q) ?? false) ||
          (item.student?.nis.toLowerCase().includes(q) ?? false);
        const matchBulan = bulanFilter === 'SEMUA' || item.bulan === bulanFilter;
        const matchStatus = statusFilter === 'SEMUA' || item.status === statusFilter;
        return matchSearch && matchBulan && matchStatus;
      });
  }, [tuitions, students, studentScopeId, search, bulanFilter, statusFilter]);

  const totals = useMemo(() => {
    const lunas = enriched
      .filter((b) => b.status === 'Lunas')
      .reduce((sum, b) => sum + b.nominal, 0);
    const tertunda = enriched
      .filter((b) => b.status !== 'Lunas')
      .reduce((sum, b) => sum + b.nominal, 0);
    return { lunas, tertunda, count: enriched.length };
  }, [enriched]);

  const handleConfirmPay = (e: FormEvent) => {
    e.preventDefault();
    if (!payModalBill) return;
    onPayBill(payModalBill.id, payMethod);
    setPayModalBill(null);
  };

  const handleGenerate = (e: FormEvent) => {
    e.preventDefault();
    if (!genBulan.trim()) return;
    onGenerateBills(genBulan.trim(), genKelas);
    setBulanFilter(genBulan.trim());
    setGenerateOpen(false);
  };

  const handleExport = () => {
    exportToCsv(
      'rekap-spp-sisko.csv',
      ['NIS', 'Nama Siswa', 'Kelas', 'Bulan', 'Nominal', 'Status', 'Tanggal Bayar', 'No Kwitansi'],
      enriched.map((b) => [
        b.student?.nis ?? '-',
        b.student?.nama ?? '-',
        b.student?.kelas ?? '-',
        b.bulan,
        b.nominal,
        b.status,
        b.tanggalBayar ?? '-',
        b.nomorKwitansi ?? '-',
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Totals Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Terbayar (Filter Aktif)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
            {formatRupiah(totals.lunas)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Belum Terbayar</p>
          <p className="mt-1 font-mono text-xl font-semibold text-red-600 tabular-nums">
            {formatRupiah(totals.tertunda)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Tarif SPP Standar</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {formatRupiah(profile.nominalSpp)}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIS siswa..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={bulanFilter}
            onChange={(e) => setBulanFilter(e.target.value)}
            aria-label="Filter Bulan SPP"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            {Array.from(new Set([...BULAN_LIST, ...tuitions.map((t) => t.bulan)])).map((b) => (
              <option key={b} value={b}>
                {b === 'SEMUA' ? 'Semua Bulan' : b}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['SEMUA', 'Lunas', 'Belum Bayar', 'Menunggak'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'SEMUA' ? 'Semua' : status}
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
          {!studentScopeId && (
            <button
              type="button"
              onClick={() => setGenerateOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Buat Tagihan
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-4 py-3">Siswa</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Periode</th>
                <th className="px-4 py-3 text-right">Nominal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Info Pembayaran</th>
                <th className="px-4 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enriched.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                    Tidak ada tagihan SPP yang sesuai filter.
                  </td>
                </tr>
              ) : (
                enriched.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {item.student?.nama ?? 'Siswa Terhapus'}
                      </p>
                      <p className="font-mono text-xs text-slate-400 tabular-nums">
                        NIS {item.student?.nis ?? '-'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {item.student?.kelas ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{item.bulan}</td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatRupiah(item.nominal)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          item.status === 'Lunas'
                            ? 'text-emerald-700'
                            : item.status === 'Menunggak'
                              ? 'text-red-600'
                              : 'text-amber-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {item.status === 'Lunas' ? (
                        <span>
                          {formatTanggalIndo(item.tanggalBayar ?? '')} · {item.metodeBayar} ·{' '}
                          <span className="font-mono">{item.nomorKwitansi}</span>
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {item.status === 'Lunas' ? (
                        <button
                          type="button"
                          onClick={() => setReceiptBill(item)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Kwitansi
                        </button>
                      ) : studentScopeId ? (
                        <span className="text-xs text-slate-400">Menunggu pembayaran di TU</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPayModalBill(item)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Catat Bayar
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pay Modal */}
      {payModalBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">Konfirmasi Pembayaran SPP</h3>
              <button
                type="button"
                onClick={() => setPayModalBill(null)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmPay} className="mt-4 space-y-4">
              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <p className="font-medium text-slate-900">{payModalBill.student?.nama}</p>
                <p className="text-xs text-slate-500">
                  Kelas {payModalBill.student?.kelas} · Periode {payModalBill.bulan}
                </p>
                <p className="mt-2 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatRupiah(payModalBill.nominal)}
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Metode Pembayaran
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="QRIS">QRIS Sekolah</option>
                  <option value="Tunai TU">Tunai Tata Usaha</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPayModalBill(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Tandai Lunas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generate Monthly Bills Modal */}
      {generateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">Buat Tagihan SPP Bulanan</h3>
              <button
                type="button"
                onClick={() => setGenerateOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleGenerate} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Periode Bulan
                </label>
                <input
                  required
                  value={genBulan}
                  onChange={(e) => setGenBulan(e.target.value)}
                  placeholder="Contoh: Januari 2027"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Target Kelas
                </label>
                <select
                  value={genKelas}
                  onChange={(e) => setGenKelas(e.target.value as KelasOption | 'SEMUA')}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="SEMUA">Semua Siswa Aktif</option>
                  {KELAS_LIST.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-slate-500">
                Nominal tagihan menggunakan tarif SPP aktif sebesar{' '}
                <strong className="font-mono text-slate-800">{formatRupiah(profile.nominalSpp)}</strong>.
                Siswa yang sudah memiliki tagihan untuk bulan ini tidak akan diduplikasi.
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setGenerateOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Terbitkan Tagihan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="no-print flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-sm font-semibold text-slate-900">Kwitansi Pembayaran</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptBill(null)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="mt-4 space-y-4">
              <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                <h4 className="font-bold text-slate-900">{profile.namaSekolah}</h4>
                <p className="text-xs text-slate-500">Bukti Pembayaran SPP Resmi</p>
                <p className="mt-1 font-mono text-xs font-semibold text-slate-800">
                  {receiptBill.nomorKwitansi}
                </p>
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Nama Siswa</dt>
                  <dd className="font-medium text-slate-900">{receiptBill.student?.nama}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">NIS / Kelas</dt>
                  <dd className="font-mono text-slate-900">
                    {receiptBill.student?.nis} / {receiptBill.student?.kelas}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Pembayaran Bulan</dt>
                  <dd className="font-medium text-slate-900">{receiptBill.bulan}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Tanggal Bayar</dt>
                  <dd className="font-mono text-slate-900">
                    {formatTanggalIndo(receiptBill.tanggalBayar ?? '')}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Metode</dt>
                  <dd className="text-slate-900">{receiptBill.metodeBayar}</dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-semibold">
                  <dt className="text-slate-900">Total Diterima</dt>
                  <dd className="font-mono text-emerald-700 tabular-nums">
                    {formatRupiah(receiptBill.nominal)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
