import { TODAY_ISO } from '../src/data/seedData';
import {
  Announcement,
  AttendanceRecord,
  GradeRecord,
  NewsAttachment,
  ScheduleSlot,
  SchoolNews,
  SchoolProfile,
  Student,
  Teacher,
  TuitionBill,
  UserRole,
} from '../src/types/sisko';
import {
  createSession,
  DbUserRow,
  getSessionUser,
  hashPasswordPbkdf2,
  revokeSession,
  SafeUser,
  toSafeUser,
  verifyPasswordPbkdf2,
} from './auth';
import { ensureD1Ready, seedInitialSchoolData } from './seed';
import { D1Database, WorkerEnv } from './types';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isSafeMediaUrl(raw: unknown, mediaKind: 'image' | 'video'): boolean {
  if (raw === undefined || raw === null || raw === '') return true;
  if (typeof raw !== 'string') return false;
  const val = raw.trim();
  if (!val) return true;
  if (val.startsWith('/') && !val.startsWith('//')) return true;
  if (mediaKind === 'image' && /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(val)) {
    return true;
  }
  if (mediaKind === 'video' && /^data:video\/(mp4|webm|ogg|quicktime);base64,/i.test(val)) {
    return true;
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeAttachments(raw: unknown): NewsAttachment[] {
  if (!Array.isArray(raw)) return [];
  const safe: NewsAttachment[] = [];
  for (const item of raw.slice(0, 10)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id : `att-${Date.now()}`;
    const nama = typeof obj.nama === 'string' ? obj.nama.trim().slice(0, 180) : '';
    const tipe = typeof obj.tipe === 'string' ? obj.tipe : 'application/octet-stream';
    const ukuran = typeof obj.ukuran === 'number' ? obj.ukuran : 0;
    const dataUrl = typeof obj.dataUrl === 'string' ? obj.dataUrl : '';
    const blockedMime = /(html|svg|javascript|script)/i.test(tipe) || /^data:(text\/html|image\/svg\+xml)/i.test(dataUrl);
    if (!nama || !dataUrl.startsWith('data:') || blockedMime) continue;
    safe.push({ id, nama, tipe, ukuran, dataUrl });
  }
  return safe;
}

async function parseJson<T = Record<string, unknown>>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function mapProfile(row: Record<string, unknown> | null): SchoolProfile {
  return {
    namaSekolah: String(row?.nama_sekolah ?? 'SMK Al Hikmah'),
    npsn: String(row?.npsn ?? '20341264'),
    alamat: String(row?.alamat ?? 'Jl. Bakalrejo No 2 Kecamatan Guntur Kabupaten Demak'),
    kepalaSekolah: String(row?.kepala_sekolah ?? 'H. Ahmad Sholeh, S.Pd., M.Pd.'),
    tahunAjaran: String(row?.tahun_ajaran ?? '2026/2027'),
    semesterAktif: row?.semester_aktif === 'Genap' ? 'Genap' : 'Ganjil',
    kkmDefault: Number(row?.kkm_default ?? 75),
    nominalSpp: Number(row?.nominal_spp ?? 250000),
  };
}

function mapStudent(row: Record<string, unknown>): Student {
  return {
    id: String(row.id),
    nis: String(row.nis),
    nisn: String(row.nisn),
    nama: String(row.nama),
    jenisKelamin: row.jenis_kelamin === 'P' ? 'P' : 'L',
    kelas: String(row.kelas) as Student['kelas'],
    tanggalLahir: String(row.tanggal_lahir),
    namaWali: String(row.nama_wali),
    noHpWali: String(row.no_hp_wali),
    alamat: String(row.alamat),
    status: (row.status as Student['status']) ?? 'Aktif',
  };
}

function mapTeacher(row: Record<string, unknown>): Teacher {
  return {
    id: String(row.id),
    nip: String(row.nip),
    nama: String(row.nama),
    mataPelajaran: String(row.mata_pelajaran),
    waliKelas: String(row.wali_kelas) as Teacher['waliKelas'],
    statusKepegawaian: (row.status_kepegawaian as Teacher['statusKepegawaian']) ?? 'GTY',
    noHp: String(row.no_hp),
    email: String(row.email),
  };
}

function mapAttendance(row: Record<string, unknown>): AttendanceRecord {
  return {
    id: String(row.id),
    date: String(row.date),
    studentId: String(row.student_id),
    kelas: String(row.kelas) as AttendanceRecord['kelas'],
    status: row.status as AttendanceRecord['status'],
    catatan: row.catatan ? String(row.catatan) : '',
  };
}

function mapGrade(row: Record<string, unknown>): GradeRecord {
  return {
    id: String(row.id),
    studentId: String(row.student_id),
    kelas: String(row.kelas) as GradeRecord['kelas'],
    mataPelajaran: String(row.mata_pelajaran),
    semester: String(row.semester),
    tugas: Number(row.tugas),
    uts: Number(row.uts),
    uas: Number(row.uas),
  };
}

function mapTuition(row: Record<string, unknown>): TuitionBill {
  return {
    id: String(row.id),
    studentId: String(row.student_id),
    bulan: String(row.bulan),
    nominal: Number(row.nominal),
    status: row.status as TuitionBill['status'],
    tanggalBayar: row.tanggal_bayar ? String(row.tanggal_bayar) : undefined,
    metodeBayar: row.metode_bayar ? (String(row.metode_bayar) as TuitionBill['metodeBayar']) : undefined,
    nomorKwitansi: row.nomor_kwitansi ? String(row.nomor_kwitansi) : undefined,
  };
}

function mapSchedule(row: Record<string, unknown>): ScheduleSlot {
  return {
    id: String(row.id),
    hari: row.hari as ScheduleSlot['hari'],
    jamMulai: String(row.jam_mulai),
    jamSelesai: String(row.jam_selesai),
    kelas: String(row.kelas) as ScheduleSlot['kelas'],
    mataPelajaran: String(row.mata_pelajaran),
    guruNama: String(row.guru_nama),
    ruang: String(row.ruang),
  };
}

function mapAnnouncement(row: Record<string, unknown>): Announcement {
  return {
    id: String(row.id),
    judul: String(row.judul),
    isi: String(row.isi),
    kategori: row.kategori as Announcement['kategori'],
    tanggal: String(row.tanggal),
    penulis: String(row.penulis),
    dipin: Number(row.dipin) === 1,
  };
}

function mapNews(row: Record<string, unknown>): SchoolNews {
  let lampiran: NewsAttachment[] = [];
  if (typeof row.lampiran_json === 'string' && row.lampiran_json) {
    try {
      lampiran = JSON.parse(row.lampiran_json) as NewsAttachment[];
    } catch {
      lampiran = [];
    }
  }
  return {
    id: String(row.id),
    judul: String(row.judul),
    ringkasan: String(row.ringkasan),
    konten: String(row.konten),
    kategori: row.kategori as SchoolNews['kategori'],
    tanggal: String(row.tanggal),
    penulis: String(row.penulis),
    gambarUrl: String(row.gambar_url ?? ''),
    videoUrl: row.video_url ? String(row.video_url) : undefined,
    lampiran,
    unggulan: Number(row.unggulan) === 1,
    terbit: Number(row.terbit) === 1,
  };
}

async function hasAnyAdmin(db: D1Database): Promise<boolean> {
  const row = await db
    .prepare(`SELECT COUNT(*) as total FROM users WHERE role = 'admin'`)
    .first<{ total: number }>();
  return Boolean(row && row.total > 0);
}

async function syncEnvAdmin(db: D1Database, adminSecret?: string): Promise<void> {
  const secret = adminSecret?.trim();
  if (!secret) return;

  const existing = await db
    .prepare(`SELECT * FROM users WHERE username = 'admin'`)
    .first<DbUserRow>();

  if (!existing) {
    const { hash, salt } = await hashPasswordPbkdf2(secret);
    await db
      .prepare(
        `INSERT INTO users (id, username, nama, role, password_hash, salt, aktif, created_at)
         VALUES ('usr-01', 'admin', 'Administrator TU', 'admin', ?, ?, 1, ?)`
      )
      .bind(hash, salt, new Date().toISOString())
      .run();
    return;
  }

  const matches = await verifyPasswordPbkdf2(secret, existing.password_hash, existing.salt);
  if (!matches) {
    const { hash, salt } = await hashPasswordPbkdf2(secret);
    await db
      .prepare(`UPDATE users SET password_hash = ?, salt = ?, aktif = 1 WHERE id = ?`)
      .bind(hash, salt, existing.id)
      .run();
  }
}

async function handleApi(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (!env.DB) {
    if (path === '/api/health') {
      return json({
        ok: true,
        d1Available: false,
        needsAdminSetup: false,
      });
    }
    return json(
      { error: 'Binding Cloudflare D1 (DB) belum dikonfigurasi pada Worker ini.' },
      503
    );
  }

  const db = env.DB;
  await ensureD1Ready(db);
  await syncEnvAdmin(db, env.ADMIN_PASSWORD);

  // Health & status
  if (path === '/api/health' && method === 'GET') {
    const adminExists = await hasAnyAdmin(db);
    return json({
      ok: true,
      d1Available: true,
      needsAdminSetup: !adminExists && !env.ADMIN_PASSWORD?.trim(),
    });
  }

  // Public front-page feed (no PII)
  if (path === '/api/public' && method === 'GET') {
    const [profileRow, newsRes, annRes, studentCountRow, teacherCountRow] = await Promise.all([
      db.prepare(`SELECT * FROM school_profile WHERE id = 'main'`).first(),
      db.prepare(`SELECT * FROM news WHERE terbit = 1 ORDER BY tanggal DESC`).all(),
      db.prepare(`SELECT * FROM announcements ORDER BY dipin DESC, tanggal DESC`).all(),
      db
        .prepare(`SELECT COUNT(*) as total FROM students WHERE status = 'Aktif'`)
        .first<{ total: number }>(),
      db.prepare(`SELECT COUNT(*) as total FROM teachers`).first<{ total: number }>(),
    ]);

    return json({
      profile: mapProfile(profileRow),
      news: newsRes.results.map(mapNews),
      announcements: annRes.results.map(mapAnnouncement),
      activeStudentsCount: Number(studentCountRow?.total ?? 0),
      teachersCount: Number(teacherCountRow?.total ?? 0),
    });
  }

  // One-time atomic first-run Admin setup (locked once any admin exists or ADMIN_PASSWORD secret is set)
  if (path === '/api/auth/bootstrap-admin' && method === 'POST') {
    if (env.ADMIN_PASSWORD?.trim()) {
      return json({ error: 'Akun admin dikelola melalui secret ADMIN_PASSWORD.' }, 409);
    }
    const adminExists = await hasAnyAdmin(db);
    if (adminExists) {
      return json({ error: 'Administrator sudah terdaftar. Silakan login.' }, 409);
    }

    const body = await parseJson<{ username?: string; nama?: string; password?: string }>(request);
    const username = (body?.username ?? 'admin').trim().toLowerCase();
    const nama = (body?.nama ?? 'Administrator TU').trim();
    const password = body?.password ?? '';

    if (!/^[a-z0-9_.-]{3,32}$/.test(username) || !nama || password.length < 6) {
      return json(
        { error: 'Isi username (3-32 karakter), nama, dan kata sandi minimal 6 karakter.' },
        400
      );
    }

    const { hash, salt } = await hashPasswordPbkdf2(password);
    const id = 'usr-admin-1';
    const insertRes = await db
      .prepare(
        `INSERT INTO users (id, username, nama, role, password_hash, salt, aktif, created_at)
         SELECT ?, ?, ?, 'admin', ?, ?, 1, ?
         WHERE NOT EXISTS (SELECT 1 FROM users WHERE role = 'admin')`
      )
      .bind(id, username, nama, hash, salt, new Date().toISOString())
      .run();

    if (!insertRes.success) {
      return json({ error: 'Gagal membuat akun administrator.' }, 500);
    }

    const created = await db.prepare(`SELECT * FROM users WHERE id = ?`).bind(id).first<DbUserRow>();
    if (!created) {
      return json({ error: 'Administrator sudah terdaftar.' }, 409);
    }

    const token = await createSession(db, created.id);
    return json({ token, user: toSafeUser(created) }, 201);
  }

  // Login
  if (path === '/api/auth/login' && method === 'POST') {
    const body = await parseJson<{ username?: string; password?: string }>(request);
    const username = (body?.username ?? '').trim().toLowerCase();
    const password = body?.password ?? '';
    if (!username || !password) {
      return json({ error: 'Username dan kata sandi wajib diisi.' }, 400);
    }

    const userRow = await db
      .prepare(`SELECT * FROM users WHERE lower(username) = ?`)
      .bind(username)
      .first<DbUserRow>();

    if (!userRow) {
      return json({ error: 'Username tidak ditemukan.' }, 401);
    }
    if (userRow.aktif !== 1) {
      return json({ error: 'Akun ini sedang dinonaktifkan oleh administrator.' }, 403);
    }

    const valid = await verifyPasswordPbkdf2(password, userRow.password_hash, userRow.salt);
    if (!valid) {
      return json({ error: 'Kata sandi tidak sesuai.' }, 401);
    }

    const token = await createSession(db, userRow.id);
    return json({ token, user: toSafeUser(userRow) });
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    await revokeSession(db, request);
    return json({ ok: true });
  }

  if (path === '/api/auth/me' && method === 'GET') {
    const user = await getSessionUser(db, request);
    if (!user) return json({ error: 'Sesi tidak valid atau berakhir.' }, 401);
    return json({ user });
  }

  // All routes below require authenticated user
  const user = await getSessionUser(db, request);
  if (!user) {
    return json({ error: 'Autentikasi diperlukan.' }, 401);
  }

  // Role-scoped full dashboard bootstrap
  if (path === '/api/sisko/bootstrap' && method === 'GET') {
    const profileRow = await db.prepare(`SELECT * FROM school_profile WHERE id = 'main'`).first();
    const profile = mapProfile(profileRow);
    const [schedulesRes, annRes, newsRes] = await Promise.all([
      db.prepare(`SELECT * FROM schedules`).all(),
      db.prepare(`SELECT * FROM announcements ORDER BY dipin DESC, tanggal DESC`).all(),
      user.role === 'admin'
        ? db.prepare(`SELECT * FROM news ORDER BY tanggal DESC`).all()
        : db.prepare(`SELECT * FROM news WHERE terbit = 1 ORDER BY tanggal DESC`).all(),
    ]);

    if (user.role === 'siswa') {
      const studentId = user.linkedStudentId ?? '';
      const [studentRes, attRes, grdRes, sppRes] = await Promise.all([
        db.prepare(`SELECT * FROM students WHERE id = ?`).bind(studentId).all(),
        db.prepare(`SELECT * FROM attendance WHERE student_id = ?`).bind(studentId).all(),
        db.prepare(`SELECT * FROM grades WHERE student_id = ?`).bind(studentId).all(),
        db.prepare(`SELECT * FROM tuitions WHERE student_id = ?`).bind(studentId).all(),
      ]);
      return json({
        db: {
          profile,
          students: studentRes.results.map(mapStudent),
          teachers: [],
          attendance: attRes.results.map(mapAttendance),
          grades: grdRes.results.map(mapGrade),
          tuitions: sppRes.results.map(mapTuition),
          schedules: schedulesRes.results.map(mapSchedule),
          announcements: annRes.results.map(mapAnnouncement),
          news: newsRes.results.map(mapNews),
        },
        users: [],
      });
    }

    const [studentsRes, teachersRes] = await Promise.all([
      db.prepare(`SELECT * FROM students ORDER BY kelas, nama`).all(),
      db.prepare(`SELECT * FROM teachers ORDER BY nama`).all(),
    ]);

    const attRes =
      user.role === 'admin' || user.role === 'guru'
        ? await db.prepare(`SELECT * FROM attendance`).all()
        : { results: [] };
    const grdRes =
      user.role === 'admin' || user.role === 'guru'
        ? await db.prepare(`SELECT * FROM grades`).all()
        : { results: [] };
    const sppRes =
      user.role === 'admin' || user.role === 'bendahara'
        ? await db.prepare(`SELECT * FROM tuitions`).all()
        : { results: [] };
    const usersRes =
      user.role === 'admin'
        ? await db.prepare(`SELECT * FROM users ORDER BY created_at DESC`).all<DbUserRow>()
        : { results: [] as DbUserRow[] };

    return json({
      db: {
        profile,
        students: studentsRes.results.map(mapStudent),
        teachers: teachersRes.results.map(mapTeacher),
        attendance: attRes.results.map(mapAttendance),
        grades: grdRes.results.map(mapGrade),
        tuitions: sppRes.results.map(mapTuition),
        schedules: schedulesRes.results.map(mapSchedule),
        announcements: annRes.results.map(mapAnnouncement),
        news: newsRes.results.map(mapNews),
      },
      users: usersRes.results.map(toSafeUser),
    });
  }

  // Profile & Reset (Admin only)
  if (path === '/api/sisko/profile' && method === 'PUT') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const body = await parseJson<SchoolProfile>(request);
    if (!body?.namaSekolah || !body?.npsn || !body?.alamat) {
      return json({ error: 'Data profil sekolah tidak lengkap.' }, 400);
    }
    await db
      .prepare(
        `UPDATE school_profile
         SET nama_sekolah = ?, npsn = ?, alamat = ?, kepala_sekolah = ?, tahun_ajaran = ?, semester_aktif = ?, kkm_default = ?, nominal_spp = ?
         WHERE id = 'main'`
      )
      .bind(
        body.namaSekolah.trim(),
        body.npsn.trim(),
        body.alamat.trim(),
        (body.kepalaSekolah ?? '').trim(),
        (body.tahunAjaran ?? '2026/2027').trim(),
        body.semesterAktif === 'Genap' ? 'Genap' : 'Ganjil',
        Number(body.kkmDefault ?? 75),
        Number(body.nominalSpp ?? 250000)
      )
      .run();
    return json({ ok: true });
  }

  if (path === '/api/sisko/reset' && method === 'POST') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    await seedInitialSchoolData(db, true);
    return json({ ok: true });
  }

  // Students CRUD (Admin only)
  if (path === '/api/sisko/students' && method === 'POST') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const body = await parseJson<Omit<Student, 'id'>>(request);
    if (!body?.nama || !body?.nis) return json({ error: 'Nama dan NIS wajib diisi.' }, 400);
    const id = `std-${Date.now()}`;
    await db
      .prepare(
        `INSERT INTO students (id, nis, nisn, nama, jenis_kelamin, kelas, tanggal_lahir, nama_wali, no_hp_wali, alamat, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        body.nis.trim(),
        (body.nisn ?? '').trim(),
        body.nama.trim(),
        body.jenisKelamin === 'P' ? 'P' : 'L',
        body.kelas,
        body.tanggalLahir ?? '2010-01-01',
        (body.namaWali ?? '').trim(),
        (body.noHpWali ?? '').trim(),
        (body.alamat ?? '').trim(),
        body.status ?? 'Aktif'
      )
      .run();
    return json({ id }, 201);
  }

  if (path.startsWith('/api/sisko/students/') && method === 'PUT') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const id = path.slice('/api/sisko/students/'.length);
    const body = await parseJson<Partial<Student>>(request);
    if (!body) return json({ error: 'Payload tidak valid.' }, 400);
    await db
      .prepare(
        `UPDATE students
         SET nis = COALESCE(?, nis),
             nisn = COALESCE(?, nisn),
             nama = COALESCE(?, nama),
             jenis_kelamin = COALESCE(?, jenis_kelamin),
             kelas = COALESCE(?, kelas),
             tanggal_lahir = COALESCE(?, tanggal_lahir),
             nama_wali = COALESCE(?, nama_wali),
             no_hp_wali = COALESCE(?, no_hp_wali),
             alamat = COALESCE(?, alamat),
             status = COALESCE(?, status)
         WHERE id = ?`
      )
      .bind(
        body.nis ?? null,
        body.nisn ?? null,
        body.nama ?? null,
        body.jenisKelamin ?? null,
        body.kelas ?? null,
        body.tanggalLahir ?? null,
        body.namaWali ?? null,
        body.noHpWali ?? null,
        body.alamat ?? null,
        body.status ?? null,
        id
      )
      .run();
    return json({ ok: true });
  }

  if (path.startsWith('/api/sisko/students/') && method === 'DELETE') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const id = path.slice('/api/sisko/students/'.length);
    await db.batch([
      db.prepare('DELETE FROM attendance WHERE student_id = ?').bind(id),
      db.prepare('DELETE FROM grades WHERE student_id = ?').bind(id),
      db.prepare('DELETE FROM tuitions WHERE student_id = ?').bind(id),
      db.prepare('DELETE FROM students WHERE id = ?').bind(id),
    ]);
    return json({ ok: true });
  }

  // Teachers CRUD (Admin only)
  if (path === '/api/sisko/teachers' && method === 'POST') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const body = await parseJson<Omit<Teacher, 'id'>>(request);
    if (!body?.nama || !body?.nip) return json({ error: 'NIP dan nama guru wajib diisi.' }, 400);
    const id = `tch-${Date.now()}`;
    await db
      .prepare(
        `INSERT INTO teachers (id, nip, nama, mata_pelajaran, wali_kelas, status_kepegawaian, no_hp, email)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        body.nip.trim(),
        body.nama.trim(),
        body.mataPelajaran,
        body.waliKelas ?? '-',
        body.statusKepegawaian ?? 'GTY',
        (body.noHp ?? '').trim(),
        (body.email ?? '').trim()
      )
      .run();
    return json({ id }, 201);
  }

  if (path.startsWith('/api/sisko/teachers/') && method === 'PUT') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const id = path.slice('/api/sisko/teachers/'.length);
    const body = await parseJson<Partial<Teacher>>(request);
    if (!body) return json({ error: 'Payload tidak valid.' }, 400);
    await db
      .prepare(
        `UPDATE teachers
         SET nip = COALESCE(?, nip),
             nama = COALESCE(?, nama),
             mata_pelajaran = COALESCE(?, mata_pelajaran),
             wali_kelas = COALESCE(?, wali_kelas),
             status_kepegawaian = COALESCE(?, status_kepegawaian),
             no_hp = COALESCE(?, no_hp),
             email = COALESCE(?, email)
         WHERE id = ?`
      )
      .bind(
        body.nip ?? null,
        body.nama ?? null,
        body.mataPelajaran ?? null,
        body.waliKelas ?? null,
        body.statusKepegawaian ?? null,
        body.noHp ?? null,
        body.email ?? null,
        id
      )
      .run();
    return json({ ok: true });
  }

  if (path.startsWith('/api/sisko/teachers/') && method === 'DELETE') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const id = path.slice('/api/sisko/teachers/'.length);
    await db.prepare('DELETE FROM teachers WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }

  // Attendance (Admin & Guru)
  if (path === '/api/sisko/attendance' && method === 'PUT') {
    if (user.role !== 'admin' && user.role !== 'guru') {
      return json({ error: 'Akses ditolak.' }, 403);
    }
    const body = await parseJson<{
      date: string;
      studentId: string;
      kelas: string;
      status: string;
      catatan?: string;
    }>(request);
    if (!body?.date || !body?.studentId || !body?.kelas || !body?.status) {
      return json({ error: 'Data presensi tidak lengkap.' }, 400);
    }
    const id = `att-${body.date}-${body.studentId}`;
    await db
      .prepare(
        `INSERT INTO attendance (id, date, student_id, kelas, status, catatan)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(date, student_id) DO UPDATE SET
           status = excluded.status,
           catatan = COALESCE(excluded.catatan, attendance.catatan)`
      )
      .bind(id, body.date, body.studentId, body.kelas, body.status, body.catatan ?? '')
      .run();
    return json({ ok: true });
  }

  if (path === '/api/sisko/attendance/mark-present' && method === 'POST') {
    if (user.role !== 'admin' && user.role !== 'guru') {
      return json({ error: 'Akses ditolak.' }, 403);
    }
    const body = await parseJson<{ date: string; kelas: string }>(request);
    if (!body?.date || !body?.kelas) return json({ error: 'Tanggal dan kelas wajib diisi.' }, 400);
    const studentsRes = await db
      .prepare(`SELECT id FROM students WHERE kelas = ? AND status = 'Aktif'`)
      .bind(body.kelas)
      .all<{ id: string }>();

    if (studentsRes.results.length > 0) {
      await db.batch(
        studentsRes.results.map((s) =>
          db
            .prepare(
              `INSERT INTO attendance (id, date, student_id, kelas, status, catatan)
               VALUES (?, ?, ?, ?, 'Hadir', '')
               ON CONFLICT(date, student_id) DO UPDATE SET status = 'Hadir', catatan = ''`
            )
            .bind(`att-${body.date}-${s.id}`, body.date, s.id, body.kelas)
        )
      );
    }
    return json({ ok: true });
  }

  // Grades (Admin & Guru)
  if (path === '/api/sisko/grades' && method === 'PUT') {
    if (user.role !== 'admin' && user.role !== 'guru') {
      return json({ error: 'Akses ditolak.' }, 403);
    }
    const body = await parseJson<{
      studentId: string;
      kelas: string;
      mataPelajaran: string;
      semester: string;
      tugas: number;
      uts: number;
      uas: number;
    }>(request);
    if (!body?.studentId || !body?.mataPelajaran || !body?.semester) {
      return json({ error: 'Data nilai tidak lengkap.' }, 400);
    }
    const id = `grd-${Date.now()}-${body.studentId}`;
    await db
      .prepare(
        `INSERT INTO grades (id, student_id, kelas, mata_pelajaran, semester, tugas, uts, uas)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(student_id, mata_pelajaran, semester) DO UPDATE SET
           tugas = excluded.tugas,
           uts = excluded.uts,
           uas = excluded.uas`
      )
      .bind(
        id,
        body.studentId,
        body.kelas,
        body.mataPelajaran,
        body.semester,
        Number(body.tugas ?? 0),
        Number(body.uts ?? 0),
        Number(body.uas ?? 0)
      )
      .run();
    return json({ ok: true });
  }

  // Tuitions (Admin & Bendahara)
  if (path === '/api/sisko/tuitions/generate' && method === 'POST') {
    if (user.role !== 'admin' && user.role !== 'bendahara') {
      return json({ error: 'Akses ditolak.' }, 403);
    }
    const body = await parseJson<{ bulan: string; kelas: string }>(request);
    if (!body?.bulan) return json({ error: 'Bulan tagihan wajib diisi.' }, 400);

    const profileRow = await db
      .prepare(`SELECT nominal_spp FROM school_profile WHERE id = 'main'`)
      .first<{ nominal_spp: number }>();
    const nominal = Number(profileRow?.nominal_spp ?? 250000);

    const studentsRes =
      body.kelas === 'SEMUA'
        ? await db.prepare(`SELECT id FROM students WHERE status = 'Aktif'`).all<{ id: string }>()
        : await db
            .prepare(`SELECT id FROM students WHERE status = 'Aktif' AND kelas = ?`)
            .bind(body.kelas)
            .all<{ id: string }>();

    const existingRes = await db
      .prepare(`SELECT student_id FROM tuitions WHERE lower(bulan) = lower(?)`)
      .bind(body.bulan)
      .all<{ student_id: string }>();
    const existingSet = new Set(existingRes.results.map((r) => r.student_id));

    const toInsert = studentsRes.results.filter((s) => !existingSet.has(s.id));
    if (toInsert.length > 0) {
      await db.batch(
        toInsert.map((s) =>
          db
            .prepare(
              `INSERT INTO tuitions (id, student_id, bulan, nominal, status)
               VALUES (?, ?, ?, ?, 'Belum Bayar')`
            )
            .bind(`spp-${Date.now()}-${s.id}`, s.id, body.bulan, nominal)
        )
      );
    }
    return json({ created: toInsert.length });
  }

  if (path.startsWith('/api/sisko/tuitions/') && path.endsWith('/pay') && method === 'POST') {
    if (user.role !== 'admin' && user.role !== 'bendahara') {
      return json({ error: 'Akses ditolak.' }, 403);
    }
    const id = path.slice('/api/sisko/tuitions/'.length, -'/pay'.length);
    const body = await parseJson<{ metodeBayar: string }>(request);
    const receiptSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const kwitansi = `KW-2026-${receiptSuffix}`;
    await db
      .prepare(
        `UPDATE tuitions
         SET status = 'Lunas', tanggal_bayar = ?, metode_bayar = ?, nomor_kwitansi = ?
         WHERE id = ?`
      )
      .bind(TODAY_ISO, body?.metodeBayar ?? 'Tunai TU', kwitansi, id)
      .run();
    return json({ ok: true, nomorKwitansi: kwitansi });
  }

  // Schedules (Admin only)
  if (path === '/api/sisko/schedules' && method === 'POST') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const body = await parseJson<Omit<ScheduleSlot, 'id'>>(request);
    if (!body?.hari || !body?.kelas || !body?.mataPelajaran) {
      return json({ error: 'Data jadwal tidak lengkap.' }, 400);
    }
    const id = `sch-${Date.now()}`;
    await db
      .prepare(
        `INSERT INTO schedules (id, hari, jam_mulai, jam_selesai, kelas, mata_pelajaran, guru_nama, ruang)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        body.hari,
        body.jamMulai,
        body.jamSelesai,
        body.kelas,
        body.mataPelajaran,
        body.guruNama,
        body.ruang
      )
      .run();
    return json({ id }, 201);
  }

  if (path.startsWith('/api/sisko/schedules/') && method === 'DELETE') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const id = path.slice('/api/sisko/schedules/'.length);
    await db.prepare('DELETE FROM schedules WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }

  // Announcements (Admin & Guru)
  if (path === '/api/sisko/announcements' && method === 'POST') {
    if (user.role !== 'admin' && user.role !== 'guru') {
      return json({ error: 'Akses ditolak.' }, 403);
    }
    const body = await parseJson<Omit<Announcement, 'id'>>(request);
    if (!body?.judul || !body?.isi) return json({ error: 'Judul dan isi pengumuman wajib diisi.' }, 400);
    const id = `ann-${Date.now()}`;
    await db
      .prepare(
        `INSERT INTO announcements (id, judul, isi, kategori, tanggal, penulis, dipin)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        body.judul.trim(),
        body.isi.trim(),
        body.kategori ?? 'Umum',
        body.tanggal ?? TODAY_ISO,
        body.penulis ?? user.nama,
        body.dipin ? 1 : 0
      )
      .run();
    return json({ id }, 201);
  }

  if (path.startsWith('/api/sisko/announcements/') && method === 'DELETE') {
    if (user.role !== 'admin' && user.role !== 'guru') {
      return json({ error: 'Akses ditolak.' }, 403);
    }
    const id = path.slice('/api/sisko/announcements/'.length);
    await db.prepare('DELETE FROM announcements WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }

  // News CRUD (Admin only)
  if (path === '/api/sisko/news' && method === 'POST') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const body = await parseJson<Omit<SchoolNews, 'id'>>(request);
    if (!body?.judul || !body?.ringkasan) {
      return json({ error: 'Judul dan ringkasan berita wajib diisi.' }, 400);
    }
    if (!isSafeMediaUrl(body.gambarUrl, 'image') || !isSafeMediaUrl(body.videoUrl, 'video')) {
      return json({ error: 'Format tautan foto atau video tidak diizinkan.' }, 400);
    }
    const safeAttachments = sanitizeAttachments(body.lampiran);
    const id = `news-${Date.now()}`;
    const statements = [];
    if (body.unggulan) {
      statements.push(db.prepare('UPDATE news SET unggulan = 0'));
    }
    statements.push(
      db
        .prepare(
          `INSERT INTO news (id, judul, ringkasan, konten, kategori, tanggal, penulis, gambar_url, video_url, lampiran_json, unggulan, terbit)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          id,
          body.judul.trim(),
          body.ringkasan.trim(),
          (body.konten ?? '').trim(),
          body.kategori ?? 'Berita',
          body.tanggal ?? TODAY_ISO,
          (body.penulis ?? 'Humas SMK Al Hikmah').trim(),
          body.gambarUrl ?? '',
          body.videoUrl?.trim() || null,
          JSON.stringify(safeAttachments),
          body.unggulan ? 1 : 0,
          body.terbit ? 1 : 0
        )
    );
    await db.batch(statements);
    return json({ id }, 201);
  }

  if (path.startsWith('/api/sisko/news/') && method === 'PUT') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const id = path.slice('/api/sisko/news/'.length);
    const body = await parseJson<Partial<SchoolNews>>(request);
    if (!body) return json({ error: 'Payload tidak valid.' }, 400);
    if (
      (body.gambarUrl !== undefined && !isSafeMediaUrl(body.gambarUrl, 'image')) ||
      (body.videoUrl !== undefined && !isSafeMediaUrl(body.videoUrl, 'video'))
    ) {
      return json({ error: 'Format tautan foto atau video tidak diizinkan.' }, 400);
    }
    const current = await db.prepare('SELECT * FROM news WHERE id = ?').bind(id).first();
    if (!current) return json({ error: 'Berita tidak ditemukan.' }, 404);
    const merged = {
      ...mapNews(current),
      ...body,
    };
    const safeAttachments =
      body.lampiran !== undefined ? sanitizeAttachments(body.lampiran) : merged.lampiran ?? [];

    const statements = [];
    if (body.unggulan) {
      statements.push(db.prepare('UPDATE news SET unggulan = 0 WHERE id != ?').bind(id));
    }
    statements.push(
      db
        .prepare(
          `UPDATE news
           SET judul = ?, ringkasan = ?, konten = ?, kategori = ?, tanggal = ?, penulis = ?,
               gambar_url = ?, video_url = ?, lampiran_json = ?, unggulan = ?, terbit = ?
           WHERE id = ?`
        )
        .bind(
          merged.judul,
          merged.ringkasan,
          merged.konten,
          merged.kategori,
          merged.tanggal,
          merged.penulis,
          merged.gambarUrl ?? '',
          merged.videoUrl?.trim() || null,
          JSON.stringify(safeAttachments),
          merged.unggulan ? 1 : 0,
          merged.terbit ? 1 : 0,
          id
        )
    );
    await db.batch(statements);
    return json({ ok: true });
  }

  if (path.startsWith('/api/sisko/news/') && method === 'DELETE') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const id = path.slice('/api/sisko/news/'.length);
    await db.prepare('DELETE FROM news WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }

  // Users Management (Admin only)
  if (path === '/api/users' && method === 'POST') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const body = await parseJson<{
      username?: string;
      nama?: string;
      role?: UserRole;
      password?: string;
      linkedStudentId?: string;
    }>(request);
    const username = (body?.username ?? '').trim().toLowerCase();
    const nama = (body?.nama ?? '').trim();
    const role = body?.role;
    const password = body?.password ?? '';

    if (!username || !nama || !role || password.length < 4) {
      return json(
        { error: 'Lengkapi username, nama, peran, dan kata sandi minimal 4 karakter.' },
        400
      );
    }

    const exists = await db
      .prepare('SELECT id FROM users WHERE lower(username) = ?')
      .bind(username)
      .first();
    if (exists) return json({ error: 'Username sudah terdaftar.' }, 409);

    const { hash, salt } = await hashPasswordPbkdf2(password);
    const id = `usr-${Date.now()}`;
    await db
      .prepare(
        `INSERT INTO users (id, username, nama, role, password_hash, salt, linked_student_id, aktif, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .bind(
        id,
        username,
        nama,
        role,
        hash,
        salt,
        role === 'siswa' ? body?.linkedStudentId ?? null : null,
        new Date().toISOString()
      )
      .run();

    const created: SafeUser = {
      id,
      username,
      nama,
      role,
      linkedStudentId: role === 'siswa' ? body?.linkedStudentId : undefined,
      aktif: true,
    };
    return json({ user: created }, 201);
  }

  if (path.startsWith('/api/users/') && path.endsWith('/toggle') && method === 'PATCH') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const id = path.slice('/api/users/'.length, -'/toggle'.length);
    if (id === user.id) return json({ error: 'Tidak dapat menonaktifkan akun sendiri.' }, 400);
    await db
      .prepare('UPDATE users SET aktif = CASE WHEN aktif = 1 THEN 0 ELSE 1 END WHERE id = ?')
      .bind(id)
      .run();
    await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run();
    return json({ ok: true });
  }

  if (path.startsWith('/api/users/') && method === 'DELETE') {
    if (user.role !== 'admin') return json({ error: 'Hanya Administrator yang diizinkan.' }, 403);
    const id = path.slice('/api/users/'.length);
    if (id === user.id) return json({ error: 'Tidak dapat menghapus akun sendiri.' }, 400);
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id),
      db.prepare('DELETE FROM users WHERE id = ?').bind(id),
    ]);
    return json({ ok: true });
  }

  return json({ error: 'Endpoint API tidak ditemukan.' }, 404);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Terjadi kesalahan pada server.';
        return json({ error: message }, 500);
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Static assets binding not configured.', { status: 404 });
  },
};
