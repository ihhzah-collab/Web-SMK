import { INITIAL_SISKO_DATA } from '../src/data/seedData';
import { D1Database } from './types';

let schemaReadyPromise: Promise<void> | null = null;

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS school_profile (
    id TEXT PRIMARY KEY,
    nama_sekolah TEXT NOT NULL,
    npsn TEXT NOT NULL,
    alamat TEXT NOT NULL,
    kepala_sekolah TEXT NOT NULL,
    tahun_ajaran TEXT NOT NULL,
    semester_aktif TEXT NOT NULL,
    kkm_default INTEGER NOT NULL DEFAULT 75,
    nominal_spp INTEGER NOT NULL DEFAULT 250000
  )`,
  `CREATE TABLE IF NOT EXISTS users (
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
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)`,
  `CREATE TABLE IF NOT EXISTS students (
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
  )`,
  `CREATE TABLE IF NOT EXISTS teachers (
    id TEXT PRIMARY KEY,
    nip TEXT NOT NULL,
    nama TEXT NOT NULL,
    mata_pelajaran TEXT NOT NULL,
    wali_kelas TEXT NOT NULL,
    status_kepegawaian TEXT NOT NULL CHECK (status_kepegawaian IN ('PNS', 'PPPK', 'GTY')),
    no_hp TEXT NOT NULL,
    email TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS attendance (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    student_id TEXT NOT NULL,
    kelas TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Hadir', 'Sakit', 'Izin', 'Alfa')),
    catatan TEXT,
    UNIQUE(date, student_id)
  )`,
  `CREATE TABLE IF NOT EXISTS grades (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    kelas TEXT NOT NULL,
    mata_pelajaran TEXT NOT NULL,
    semester TEXT NOT NULL,
    tugas REAL NOT NULL DEFAULT 0,
    uts REAL NOT NULL DEFAULT 0,
    uas REAL NOT NULL DEFAULT 0,
    UNIQUE(student_id, mata_pelajaran, semester)
  )`,
  `CREATE TABLE IF NOT EXISTS tuitions (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    bulan TEXT NOT NULL,
    nominal INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Lunas', 'Belum Bayar', 'Menunggak')),
    tanggal_bayar TEXT,
    metode_bayar TEXT,
    nomor_kwitansi TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS schedules (
    id TEXT PRIMARY KEY,
    hari TEXT NOT NULL,
    jam_mulai TEXT NOT NULL,
    jam_selesai TEXT NOT NULL,
    kelas TEXT NOT NULL,
    mata_pelajaran TEXT NOT NULL,
    guru_nama TEXT NOT NULL,
    ruang TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    judul TEXT NOT NULL,
    isi TEXT NOT NULL,
    kategori TEXT NOT NULL,
    tanggal TEXT NOT NULL,
    penulis TEXT NOT NULL,
    dipin INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS news (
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
  )`,
];

export async function seedInitialSchoolData(db: D1Database, resetExisting = false): Promise<void> {
  const statements = [];

  if (resetExisting) {
    statements.push(
      db.prepare('DELETE FROM school_profile'),
      db.prepare('DELETE FROM students'),
      db.prepare('DELETE FROM teachers'),
      db.prepare('DELETE FROM attendance'),
      db.prepare('DELETE FROM grades'),
      db.prepare('DELETE FROM tuitions'),
      db.prepare('DELETE FROM schedules'),
      db.prepare('DELETE FROM announcements'),
      db.prepare('DELETE FROM news')
    );
  }

  const p = INITIAL_SISKO_DATA.profile;
  statements.push(
    db
      .prepare(
        `INSERT OR REPLACE INTO school_profile
        (id, nama_sekolah, npsn, alamat, kepala_sekolah, tahun_ajaran, semester_aktif, kkm_default, nominal_spp)
        VALUES ('main', ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        p.namaSekolah,
        p.npsn,
        p.alamat,
        p.kepalaSekolah,
        p.tahunAjaran,
        p.semesterAktif,
        p.kkmDefault,
        p.nominalSpp
      )
  );

  for (const s of INITIAL_SISKO_DATA.students) {
    statements.push(
      db
        .prepare(
          `INSERT INTO students (id, nis, nisn, nama, jenis_kelamin, kelas, tanggal_lahir, nama_wali, no_hp_wali, alamat, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          s.id,
          s.nis,
          s.nisn,
          s.nama,
          s.jenisKelamin,
          s.kelas,
          s.tanggalLahir,
          s.namaWali,
          s.noHpWali,
          s.alamat,
          s.status
        )
    );
  }

  for (const t of INITIAL_SISKO_DATA.teachers) {
    statements.push(
      db
        .prepare(
          `INSERT INTO teachers (id, nip, nama, mata_pelajaran, wali_kelas, status_kepegawaian, no_hp, email)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          t.id,
          t.nip,
          t.nama,
          t.mataPelajaran,
          t.waliKelas,
          t.statusKepegawaian,
          t.noHp,
          t.email
        )
    );
  }

  for (const a of INITIAL_SISKO_DATA.attendance) {
    statements.push(
      db
        .prepare(
          `INSERT INTO attendance (id, date, student_id, kelas, status, catatan)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(a.id, a.date, a.studentId, a.kelas, a.status, a.catatan ?? '')
    );
  }

  for (const g of INITIAL_SISKO_DATA.grades) {
    statements.push(
      db
        .prepare(
          `INSERT INTO grades (id, student_id, kelas, mata_pelajaran, semester, tugas, uts, uas)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(g.id, g.studentId, g.kelas, g.mataPelajaran, g.semester, g.tugas, g.uts, g.uas)
    );
  }

  for (const b of INITIAL_SISKO_DATA.tuitions) {
    statements.push(
      db
        .prepare(
          `INSERT INTO tuitions (id, student_id, bulan, nominal, status, tanggal_bayar, metode_bayar, nomor_kwitansi)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          b.id,
          b.studentId,
          b.bulan,
          b.nominal,
          b.status,
          b.tanggalBayar ?? null,
          b.metodeBayar ?? null,
          b.nomorKwitansi ?? null
        )
    );
  }

  for (const sch of INITIAL_SISKO_DATA.schedules) {
    statements.push(
      db
        .prepare(
          `INSERT INTO schedules (id, hari, jam_mulai, jam_selesai, kelas, mata_pelajaran, guru_nama, ruang)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          sch.id,
          sch.hari,
          sch.jamMulai,
          sch.jamSelesai,
          sch.kelas,
          sch.mataPelajaran,
          sch.guruNama,
          sch.ruang
        )
    );
  }

  for (const ann of INITIAL_SISKO_DATA.announcements) {
    statements.push(
      db
        .prepare(
          `INSERT INTO announcements (id, judul, isi, kategori, tanggal, penulis, dipin)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(ann.id, ann.judul, ann.isi, ann.kategori, ann.tanggal, ann.penulis, ann.dipin ? 1 : 0)
    );
  }

  for (const n of INITIAL_SISKO_DATA.news) {
    statements.push(
      db
        .prepare(
          `INSERT INTO news (id, judul, ringkasan, konten, kategori, tanggal, penulis, gambar_url, video_url, lampiran_json, unggulan, terbit)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          n.id,
          n.judul,
          n.ringkasan,
          n.konten,
          n.kategori,
          n.tanggal,
          n.penulis,
          n.gambarUrl,
          n.videoUrl ?? null,
          JSON.stringify(n.lampiran ?? []),
          n.unggulan ? 1 : 0,
          n.terbit ? 1 : 0
        )
    );
  }

  await db.batch(statements);
}

export async function ensureD1Ready(db: D1Database): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
      const existing = await db
        .prepare('SELECT COUNT(*) as total FROM school_profile')
        .first<{ total: number }>();
      if (!existing || existing.total === 0) {
        await seedInitialSchoolData(db, false);
      }
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}
