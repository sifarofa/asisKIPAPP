import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileEdit,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useMemo } from 'react';
import type { BotStatus, Kegiatan, KegiatanStatus } from '../types/database';
import {
  PERIODE_OPTIONS,
  buildPeriodeLabel,
  formatHeartbeatTime,
  formatMonthYearLabel,
  isBotOnline,
} from '../utils/formatters';

interface DashboardTabProps {
  botStatus: BotStatus;
  botRefreshing: boolean;
  onRefreshBot: () => void;
  onSimulateBotToggle?: (online: boolean) => void;
  isMockMode: boolean;
  kegiatanList: Kegiatan[];
  selectedPeriode: string;
  onSelectPeriode: (value: string) => void;
  selectedBulan: string;
  onSelectBulan: (value: string) => void;
  onOpenKegiatanByStatus: (status: KegiatanStatus | 'ALL') => void;
  onOpenNewKegiatan: () => void;
}

const STATUS_CARDS: {
  key: KegiatanStatus;
  label: string;
  description: string;
  icon: typeof FileEdit;
  surfaceClass: string;
  iconWrapClass: string;
  countClass: string;
}[] = [
  {
    key: 'draft',
    label: 'Draft',
    description: 'Belum dipetakan atau divalidasi',
    icon: FileEdit,
    surfaceClass: 'bg-white border-slate-200 hover:border-slate-300',
    iconWrapClass: 'bg-slate-100 text-slate-600',
    countClass: 'text-slate-900',
  },
  {
    key: 'tervalidasi',
    label: 'Tervalidasi',
    description: 'Siap diperiksa & antrekan ke bot',
    icon: ShieldCheck,
    surfaceClass: 'bg-white border-teal-200/80 hover:border-teal-300',
    iconWrapClass: 'bg-teal-50 text-teal-700',
    countClass: 'text-teal-700',
  },
  {
    key: 'siap_kirim',
    label: 'Siap Kirim',
    description: 'Menunggu eksekusi bot KIPApp',
    icon: Clock,
    surfaceClass: 'bg-white border-amber-200/90 hover:border-amber-300',
    iconWrapClass: 'bg-amber-50 text-amber-700',
    countClass: 'text-amber-700',
  },
  {
    key: 'diproses',
    label: 'Sedang Diinput Bot',
    description: 'Sedang diproses ke portal KIPApp',
    icon: Bot,
    surfaceClass: 'bg-white border-sky-200/90 hover:border-sky-300',
    iconWrapClass: 'bg-sky-50 text-sky-700',
    countClass: 'text-sky-700',
  },
  {
    key: 'terkirim',
    label: 'Terkirim',
    description: 'Sudah tersimpan di KIPApp',
    icon: CheckCircle2,
    surfaceClass: 'bg-white border-emerald-200/90 hover:border-emerald-300',
    iconWrapClass: 'bg-emerald-50 text-emerald-700',
    countClass: 'text-emerald-700',
  },
  {
    key: 'gagal',
    label: 'Gagal',
    description: 'Perlu pengecekan & kirim ulang',
    icon: AlertTriangle,
    surfaceClass: 'bg-white border-rose-200/90 hover:border-rose-300',
    iconWrapClass: 'bg-rose-50 text-rose-700',
    countClass: 'text-rose-700',
  },
];

export default function DashboardTab({
  botStatus,
  botRefreshing,
  onRefreshBot,
  onSimulateBotToggle,
  isMockMode,
  kegiatanList,
  selectedPeriode,
  onSelectPeriode,
  selectedBulan,
  onSelectBulan,
  onOpenKegiatanByStatus,
  onOpenNewKegiatan,
}: DashboardTabProps) {
  const online = isBotOnline(
    botStatus.last_heartbeat,
    botStatus.sso_active,
    botStatus.network_ok
  );

  const offlineReason = !botStatus.network_ok
    ? 'Jaringan WiFi Kantor / VPN tidak terhubung'
    : !botStatus.sso_active
      ? 'Sesi SSO KIPApp belum aktif di bot'
      : 'Heartbeat bot lebih dari 2 menit yang lalu';

  const bulanOptions = useMemo(() => {
    const uniqueMonths = new Set<string>(['2026-12', '2026-11', '2026-10']);
    kegiatanList.forEach((item) => {
      if (item.tanggal && item.tanggal.length >= 7) {
        uniqueMonths.add(item.tanggal.slice(0, 7));
      }
    });
    return ['ALL', ...Array.from(uniqueMonths).sort((a, b) => b.localeCompare(a))];
  }, [kegiatanList]);

  const filteredKegiatan = useMemo(() => {
    return kegiatanList.filter((item) => {
      if (selectedPeriode !== 'ALL') {
        const periodeLabel = buildPeriodeLabel(item.tahun, item.triwulan);
        if (periodeLabel !== selectedPeriode) return false;
      }
      if (selectedBulan !== 'ALL') {
        if (!item.tanggal.startsWith(selectedBulan)) return false;
      }
      return true;
    });
  }, [kegiatanList, selectedPeriode, selectedBulan]);

  const statusCounts = useMemo(() => {
    const counts: Record<KegiatanStatus, number> = {
      draft: 0,
      tervalidasi: 0,
      siap_kirim: 0,
      diproses: 0,
      terkirim: 0,
      gagal: 0,
    };
    filteredKegiatan.forEach((item) => {
      counts[item.status] = (counts[item.status] || 0) + 1;
    });
    return counts;
  }, [filteredKegiatan]);

  const totalKegiatan = filteredKegiatan.length;
  const sentPercent =
    totalKegiatan > 0 ? Math.round((statusCounts.terkirim / totalKegiatan) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Banner Status Bot */}
      <section
        aria-label="Status Bot KIPApp"
        className={`rounded-2xl border p-4 transition-colors ${
          online
            ? 'bg-teal-50/75 border-teal-200 text-slate-900'
            : 'bg-rose-50/80 border-rose-200 text-slate-900'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                online ? 'bg-teal-600 text-white' : 'bg-rose-600 text-white'
              }`}
            >
              {online ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
                    online ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                  {online
                    ? 'Bot KipApp Siap (WiFi Kantor / VPN)'
                    : 'Bot KipApp Offline'}
                </h2>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                {online
                  ? `${botStatus.bot_name || 'Server bot'} & sesi SSO aktif`
                  : offlineReason}
              </p>
              {botStatus.current_task && (
                <p className="mt-1 text-xs font-medium text-teal-800">
                  Tugas berjalan: {botStatus.current_task}
                </p>
              )}
              <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
                Heartbeat terakhir: {formatHeartbeatTime(botStatus.last_heartbeat)}
                {botStatus.server_url ? ` · ${botStatus.server_url}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefreshBot}
            disabled={botRefreshing}
            aria-label="Segarkan status bot"
            className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-4 w-4 text-teal-700 ${botRefreshing ? 'animate-spin' : ''}`}
            />
            <span className="hidden sm:inline whitespace-nowrap">Refresh</span>
          </button>
        </div>

        {isMockMode && onSimulateBotToggle && (
          <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>Mode data lokal aktif (Supabase belum dikonfigurasi)</span>
            <button
              type="button"
              onClick={() => onSimulateBotToggle(!online)}
              className="font-medium text-teal-700 hover:text-teal-800 underline underline-offset-2 cursor-pointer py-1"
            >
              {online ? 'Simulasikan Bot Offline' : 'Simulasikan Bot Siap'}
            </button>
          </div>
        )}
      </section>

      {/* Filter Periode SKP & Bulan/Tahun */}
      <section
        aria-label="Filter Periode Pelaporan"
        className="bg-white rounded-2xl border border-slate-200 p-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Periode Pelaporan SKP
            </h2>
            <p className="text-xs text-slate-500">
              Saring ringkasan kegiatan berdasarkan triwulan dan bulan
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewKegiatan}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Kegiatan</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="filter-periode-skp"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Periode SKP & Triwulan
            </label>
            <div className="relative">
              <select
                id="filter-periode-skp"
                value={selectedPeriode}
                onChange={(e) => onSelectPeriode(e.target.value)}
                className="w-full min-h-[44px] appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-10 py-2.5 text-sm font-medium text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none transition-colors"
              >
                <option value="ALL">Semua Periode SKP</option>
                {PERIODE_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.label}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-bulan-tahun"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Bulan & Tahun
            </label>
            <div className="relative">
              <select
                id="filter-bulan-tahun"
                value={selectedBulan}
                onChange={(e) => onSelectBulan(e.target.value)}
                className="w-full min-h-[44px] appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-10 py-2.5 text-sm font-medium text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none transition-colors"
              >
                {bulanOptions.map((ym) => (
                  <option key={ym} value={ym}>
                    {formatMonthYearLabel(ym)}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            </div>
          </div>
        </div>
      </section>

      {/* Progress Overview Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Total Kegiatan Terfilter
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {totalKegiatan}
              </span>
              <span className="text-xs text-slate-500">kegiatan</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-slate-500">
              Tersimpan di KIPApp
            </p>
            <p className="mt-1 text-lg font-bold text-teal-700 tabular-nums">
              {sentPercent}%
            </p>
          </div>
        </div>
        <div
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={sentPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300"
            style={{ width: `${sentPercent}%` }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            {statusCounts.siap_kirim + statusCounts.diproses} dalam antrean / proses bot
          </span>
          <button
            type="button"
            onClick={() => onOpenKegiatanByStatus('ALL')}
            className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-800 cursor-pointer py-1"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Lihat semua kegiatan</span>
          </button>
        </div>
      </section>

      {/* Ringkasan Status */}
      <section aria-label="Ringkasan Jumlah Kegiatan Berdasarkan Status">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Ringkasan Status Kegiatan
          </h2>
          <span className="text-xs text-slate-500">
            Ketuk kartu untuk memfilter
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {STATUS_CARDS.map((card) => {
            const Icon = card.icon;
            const count = statusCounts[card.key];
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onOpenKegiatanByStatus(card.key)}
                className={`text-left rounded-2xl border p-4 transition-all active:scale-[0.98] cursor-pointer ${card.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconWrapClass}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span
                    className={`text-2xl font-bold tabular-nums ${card.countClass}`}
                  >
                    {count}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  {card.label}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                  {card.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
