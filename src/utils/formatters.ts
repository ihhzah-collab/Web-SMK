export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTanggalIndo(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const bulanNama = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11 || isNaN(day)) {
    return isoDate;
  }
  return `${day} ${bulanNama[monthIdx]} ${parts[0]}`;
}

export function computeFinalScore(tugas: number, uts: number, uas: number): number {
  return Math.round(tugas * 0.3 + uts * 0.3 + uas * 0.4);
}

export function getPredikat(score: number): { huruf: 'A' | 'B' | 'C' | 'D'; keterangan: string } {
  if (score >= 90) return { huruf: 'A', keterangan: 'Sangat Baik' };
  if (score >= 80) return { huruf: 'B', keterangan: 'Baik' };
  if (score >= 75) return { huruf: 'C', keterangan: 'Cukup' };
  return { huruf: 'D', keterangan: 'Perlu Bimbingan' };
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (value: string | number) => {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((row) => row.map(escapeCell).join(','))].join(
      '\n'
    );
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type ParsedVideoSource =
  | { kind: 'iframe'; embedUrl: string }
  | { kind: 'video'; src: string };

export function parseVideoSource(rawUrl?: string): ParsedVideoSource | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('data:video/')) {
    return { kind: 'video', src: trimmed };
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      if (id) {
        return { kind: 'iframe', embedUrl: `https://www.youtube.com/embed/${id}` };
      }
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam) {
        return { kind: 'iframe', embedUrl: `https://www.youtube.com/embed/${vParam}` };
      }
      const parts = url.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && parts[1]) {
        return { kind: 'iframe', embedUrl: `https://www.youtube.com/embed/${parts[1]}` };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      const id = parts[parts.length - 1];
      if (id && /^\d+$/.test(id)) {
        return { kind: 'iframe', embedUrl: `https://player.vimeo.com/video/${id}` };
      }
    }

    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return { kind: 'video', src: trimmed };
    }
  } catch {
    // Allow relative video paths like /assets/video.mp4
    if (trimmed.startsWith('/')) {
      return { kind: 'video', src: trimmed };
    }
  }

  return null;
}
