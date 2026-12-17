export type PeriodeOption = {
  label: string;
  tahun: number;
  triwulan: number;
};

export const PERIODE_OPTIONS: PeriodeOption[] = [
  { label: 'SKP 2026 - Triwulan IV', tahun: 2026, triwulan: 4 },
  { label: 'SKP 2026 - Triwulan III', tahun: 2026, triwulan: 3 },
  { label: 'SKP 2026 - Triwulan II', tahun: 2026, triwulan: 2 },
  { label: 'SKP 2026 - Triwulan I', tahun: 2026, triwulan: 1 },
];

const ROMAN_TRIWULAN: Record<number, string> = {
  1: 'Triwulan I',
  2: 'Triwulan II',
  3: 'Triwulan III',
  4: 'Triwulan IV',
};

const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatTriwulanLabel(triwulan: number): string {
  return ROMAN_TRIWULAN[triwulan] || `Triwulan ${triwulan}`;
}

export function buildPeriodeLabel(tahun: number, triwulan: number): string {
  return `SKP ${tahun} - ${formatTriwulanLabel(triwulan)}`;
}

export function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, monthStr, dayStr] = parts;
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);
  const monthName = BULAN_INDO[monthIdx] || monthStr;
  return `${day} ${monthName} ${year}`;
}

export function formatMonthYearLabel(ym: string): string {
  if (ym === 'ALL') return 'Semua Bulan';
  const [year, monthStr] = ym.split('-');
  const monthIdx = Number(monthStr) - 1;
  const monthName = BULAN_INDO[monthIdx] || monthStr;
  return `${monthName} ${year}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatHeartbeatTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function isBotOnline(
  lastHeartbeatIso: string,
  ssoActive: boolean,
  networkOk: boolean
): boolean {
  if (!ssoActive || !networkOk || !lastHeartbeatIso) return false;
  const heartbeatMs = new Date(lastHeartbeatIso).getTime();
  if (Number.isNaN(heartbeatMs)) return false;
  const diffMs = Date.now() - heartbeatMs;
  return diffMs >= -60_000 && diffMs < 2 * 60 * 1000;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getSafeHttpUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
