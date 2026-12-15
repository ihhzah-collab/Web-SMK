export type UserRole = 'admin' | 'guru' | 'bendahara' | 'siswa';

export interface UserAccount {
  id: string;
  username: string;
  nama: string;
  role: UserRole;
  passwordHash: string;
  linkedStudentId?: string;
  linkedTeacherId?: string;
  aktif: boolean;
}

export type NavTab =
  | 'ringkasan'
  | 'berita'
  | 'siswa'
  | 'guru'
  | 'absensi'
  | 'nilai'
  | 'keuangan'
  | 'jadwal'
  | 'pengaturan';

export type KelasOption =
  | 'X TKR 1'
  | 'X DPB 1'
  | 'XI TKR 1'
  | 'XI DPB 1'
  | 'XII TKR 1'
  | 'XII DPB 1';

export const KELAS_LIST: KelasOption[] = [
  'X TKR 1',
  'X DPB 1',
  'XI TKR 1',
  'XI DPB 1',
  'XII TKR 1',
  'XII DPB 1',
];

export const MATA_PELAJARAN_LIST = [
  'Pemeliharaan Mesin Kendaraan Ringan',
  'Pemeliharaan Sasis & Pemindah Tenaga',
  'Pemeliharaan Kelistrikan Kendaraan Ringan',
  'Desain & Pembuatan Pola Busana',
  'Teknik Menjahit & Produksi Busana',
  'Matematika',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Pendidikan Agama Islam',
  'Produk Kreatif & Kewirausahaan',
] as const;

export type AttendanceStatus = 'Hadir' | 'Sakit' | 'Izin' | 'Alfa';

export type StudentStatus = 'Aktif' | 'Cuti' | 'Lulus';

export interface SchoolProfile {
  namaSekolah: string;
  npsn: string;
  alamat: string;
  kepalaSekolah: string;
  tahunAjaran: string;
  semesterAktif: 'Ganjil' | 'Genap';
  kkmDefault: number;
  nominalSpp: number;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
  kelas: KelasOption;
  tanggalLahir: string;
  namaWali: string;
  noHpWali: string;
  alamat: string;
  status: StudentStatus;
}

export interface Teacher {
  id: string;
  nip: string;
  nama: string;
  mataPelajaran: string;
  waliKelas: KelasOption | '-';
  statusKepegawaian: 'PNS' | 'PPPK' | 'GTY';
  noHp: string;
  email: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  studentId: string;
  kelas: KelasOption;
  status: AttendanceStatus;
  catatan?: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  kelas: KelasOption;
  mataPelajaran: string;
  semester: string;
  tugas: number;
  uts: number;
  uas: number;
}

export type TuitionStatus = 'Lunas' | 'Belum Bayar' | 'Menunggak';
export type PaymentMethod = 'Transfer Bank' | 'Tunai TU' | 'QRIS';

export interface TuitionBill {
  id: string;
  studentId: string;
  bulan: string;
  nominal: number;
  status: TuitionStatus;
  tanggalBayar?: string;
  metodeBayar?: PaymentMethod;
  nomorKwitansi?: string;
}

export type HariSekolah = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat';

export interface ScheduleSlot {
  id: string;
  hari: HariSekolah;
  jamMulai: string;
  jamSelesai: string;
  kelas: KelasOption;
  mataPelajaran: string;
  guruNama: string;
  ruang: string;
}

export type AnnouncementCategory = 'Akademik' | 'Kesiswaan' | 'Keuangan' | 'Umum';

export interface Announcement {
  id: string;
  judul: string;
  isi: string;
  kategori: AnnouncementCategory;
  tanggal: string;
  penulis: string;
  dipin: boolean;
}

export type NewsCategory = 'Berita' | 'Prestasi' | 'Agenda' | 'PPDB';

export interface NewsAttachment {
  id: string;
  nama: string;
  tipe: string;
  ukuran: number;
  dataUrl: string;
}

export interface SchoolNews {
  id: string;
  judul: string;
  ringkasan: string;
  konten: string;
  kategori: NewsCategory;
  tanggal: string;
  penulis: string;
  gambarUrl: string;
  videoUrl?: string;
  lampiran?: NewsAttachment[];
  unggulan: boolean;
  terbit: boolean;
}

export interface SiskoDatabase {
  profile: SchoolProfile;
  students: Student[];
  teachers: Teacher[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  tuitions: TuitionBill[];
  schedules: ScheduleSlot[];
  announcements: Announcement[];
  news: SchoolNews[];
}
