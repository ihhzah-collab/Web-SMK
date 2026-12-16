-- Cloudflare D1 Schema for SISKO SMK Al Hikmah Guntur Demak
-- Jalankan dengan: npx wrangler d1 migrations apply sisko-alhikmah-db --remote

CREATE TABLE IF NOT EXISTS school_profile (
  id TEXT PRIMARY KEY,
  nama_sekolah TEXT NOT NULL,
  npsn TEXT NOT NULL,
  alamat TEXT NOT NULL,
  kepala_sekolah TEXT NOT NULL,
  tahun_ajaran TEXT NOT NULL,
  semester_aktif TEXT NOT NULL,
  kkm_default INTEGER NOT NULL DEFAULT 75,
  nominal_spp INTEGER NOT NULL DEFAULT 250000
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'guru', 'bendahara', 'siswa')),
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  linked_student_id TEXT,
  linked_teacher_id TEXT,
  aktif INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  nis TEXT NOT NULL,
  nisn TEXT NOT NULL,
  nama TEXT NOT NULL,
  jenis_kelamin TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  kelas TEXT NOT NULL,
  tanggal_lahir TEXT NOT NULL,
  nama_wali TEXT NOT NULL,
  no_hp_wali TEXT NOT NULL,
  alamat TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Aktif', 'Cuti', 'Lulus'))
);

CREATE TABLE IF NOT EXISTS teachers (
  id TEXT PRIMARY KEY,
  nip TEXT NOT NULL,
  nama TEXT NOT NULL,
  mata_pelajaran TEXT NOT NULL,
  wali_kelas TEXT NOT NULL,
  status_kepegawaian TEXT NOT NULL CHECK (status_kepegawaian IN ('PNS', 'PPPK', 'GTY')),
  no_hp TEXT NOT NULL,
  email TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  student_id TEXT NOT NULL,
  kelas TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Hadir', 'Sakit', 'Izin', 'Alfa')),
  catatan TEXT,
  UNIQUE(date, student_id)
);

CREATE TABLE IF NOT EXISTS grades (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  kelas TEXT NOT NULL,
  mata_pelajaran TEXT NOT NULL,
  semester TEXT NOT NULL,
  tugas REAL NOT NULL DEFAULT 0,
  uts REAL NOT NULL DEFAULT 0,
  uas REAL NOT NULL DEFAULT 0,
  UNIQUE(student_id, mata_pelajaran, semester)
);

CREATE TABLE IF NOT EXISTS tuitions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  bulan TEXT NOT NULL,
  nominal INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Lunas', 'Belum Bayar', 'Menunggak')),
  tanggal_bayar TEXT,
  metode_bayar TEXT,
  nomor_kwitansi TEXT
);

CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY,
  hari TEXT NOT NULL,
  jam_mulai TEXT NOT NULL,
  jam_selesai TEXT NOT NULL,
  kelas TEXT NOT NULL,
  mata_pelajaran TEXT NOT NULL,
  guru_nama TEXT NOT NULL,
  ruang TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  isi TEXT NOT NULL,
  kategori TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  penulis TEXT NOT NULL,
  dipin INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS news (
  id TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  ringkasan TEXT NOT NULL,
  konten TEXT NOT NULL,
  kategori TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  penulis TEXT NOT NULL,
  gambar_url TEXT NOT NULL,
  video_url TEXT,
  lampiran_json TEXT,
  unggulan INTEGER NOT NULL DEFAULT 0,
  terbit INTEGER NOT NULL DEFAULT 1
);
