import {
  Announcement,
  AttendanceStatus,
  KelasOption,
  PaymentMethod,
  ScheduleSlot,
  SchoolNews,
  SchoolProfile,
  SiskoDatabase,
  Student,
  Teacher,
  UserAccount,
  UserRole,
} from '../types/sisko';

let authToken: string | null = null;

export function setApiToken(token: string | null): void {
  authToken = token;
}

export function getApiToken(): string | null {
  return authToken;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(path, {
    ...init,
    headers,
  });

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('Server API belum tersedia pada lingkungan ini.');
  }

  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Permintaan gagal (${res.status}).`);
  }
  return data;
}

export interface BackendHealth {
  d1Available: boolean;
  needsAdminSetup: boolean;
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { d1Available: false, needsAdminSetup: false };
    }
    const data = (await res.json()) as Partial<BackendHealth>;
    return {
      d1Available: Boolean(data.d1Available),
      needsAdminSetup: Boolean(data.needsAdminSetup),
    };
  } catch {
    return { d1Available: false, needsAdminSetup: false };
  }
}

export interface PublicFeedResponse {
  profile: SchoolProfile;
  news: SchoolNews[];
  announcements: Announcement[];
  activeStudentsCount: number;
  teachersCount: number;
}

export function fetchPublicFeed(): Promise<PublicFeedResponse> {
  return apiRequest<PublicFeedResponse>('/api/public');
}

export interface AuthResponse {
  token: string;
  user: Omit<UserAccount, 'passwordHash'>;
}

export function loginRemote(username: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function bootstrapAdminRemote(input: {
  username: string;
  nama: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/bootstrap-admin', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function logoutRemote(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch {
    // Ignore logout transport errors
  } finally {
    authToken = null;
  }
}

export interface BootstrapDashboardResponse {
  db: SiskoDatabase;
  users: Omit<UserAccount, 'passwordHash'>[];
}

export function fetchDashboardBootstrap(): Promise<BootstrapDashboardResponse> {
  return apiRequest<BootstrapDashboardResponse>('/api/sisko/bootstrap');
}

export const remoteApi = {
  updateProfile: (profile: SchoolProfile) =>
    apiRequest('/api/sisko/profile', { method: 'PUT', body: JSON.stringify(profile) }),
  resetSchoolData: () => apiRequest('/api/sisko/reset', { method: 'POST' }),

  addStudent: (student: Omit<Student, 'id'>) =>
    apiRequest<{ id: string }>('/api/sisko/students', {
      method: 'POST',
      body: JSON.stringify(student),
    }),
  updateStudent: (id: string, patch: Partial<Student>) =>
    apiRequest(`/api/sisko/students/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  deleteStudent: (id: string) =>
    apiRequest(`/api/sisko/students/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addTeacher: (teacher: Omit<Teacher, 'id'>) =>
    apiRequest<{ id: string }>('/api/sisko/teachers', {
      method: 'POST',
      body: JSON.stringify(teacher),
    }),
  updateTeacher: (id: string, patch: Partial<Teacher>) =>
    apiRequest(`/api/sisko/teachers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  deleteTeacher: (id: string) =>
    apiRequest(`/api/sisko/teachers/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  upsertAttendance: (payload: {
    date: string;
    studentId: string;
    kelas: KelasOption;
    status: AttendanceStatus;
    catatan?: string;
  }) =>
    apiRequest('/api/sisko/attendance', { method: 'PUT', body: JSON.stringify(payload) }),
  markClassAllPresent: (date: string, kelas: KelasOption) =>
    apiRequest('/api/sisko/attendance/mark-present', {
      method: 'POST',
      body: JSON.stringify({ date, kelas }),
    }),

  upsertGrade: (payload: {
    studentId: string;
    kelas: KelasOption;
    mataPelajaran: string;
    semester: string;
    tugas: number;
    uts: number;
    uas: number;
  }) => apiRequest('/api/sisko/grades', { method: 'PUT', body: JSON.stringify(payload) }),

  generateMonthlyBills: (bulan: string, kelas: KelasOption | 'SEMUA') =>
    apiRequest<{ created: number }>('/api/sisko/tuitions/generate', {
      method: 'POST',
      body: JSON.stringify({ bulan, kelas }),
    }),
  payTuition: (billId: string, metodeBayar: PaymentMethod) =>
    apiRequest<{ ok: boolean; nomorKwitansi: string }>(
      `/api/sisko/tuitions/${encodeURIComponent(billId)}/pay`,
      { method: 'POST', body: JSON.stringify({ metodeBayar }) }
    ),

  addSchedule: (slot: Omit<ScheduleSlot, 'id'>) =>
    apiRequest<{ id: string }>('/api/sisko/schedules', {
      method: 'POST',
      body: JSON.stringify(slot),
    }),
  deleteSchedule: (id: string) =>
    apiRequest(`/api/sisko/schedules/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addAnnouncement: (ann: Omit<Announcement, 'id'>) =>
    apiRequest<{ id: string }>('/api/sisko/announcements', {
      method: 'POST',
      body: JSON.stringify(ann),
    }),
  deleteAnnouncement: (id: string) =>
    apiRequest(`/api/sisko/announcements/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addNews: (item: Omit<SchoolNews, 'id'>) =>
    apiRequest<{ id: string }>('/api/sisko/news', {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  updateNews: (id: string, patch: Partial<SchoolNews>) =>
    apiRequest(`/api/sisko/news/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  deleteNews: (id: string) =>
    apiRequest(`/api/sisko/news/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addUser: (input: {
    username: string;
    nama: string;
    role: UserRole;
    password: string;
    linkedStudentId?: string;
  }) =>
    apiRequest<{ user: Omit<UserAccount, 'passwordHash'> }>('/api/users', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  toggleUserActive: (id: string) =>
    apiRequest(`/api/users/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' }),
  deleteUser: (id: string) =>
    apiRequest(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
