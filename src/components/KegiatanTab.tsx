import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock,
  CloudCheck,
  Edit3,
  ExternalLink,
  FileEdit,
  Paperclip,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Kegiatan, KegiatanStatus } from '../types/database';
import {
  formatFileSize,
  formatTanggalIndo,
  formatTriwulanLabel,
  getSafeHttpUrl,
} from '../utils/formatters';

interface KegiatanTabProps {
  kegiatanList: Kegiatan[];
  statusFilter: KegiatanStatus | 'ALL';
  onStatusFilterChange: (status: KegiatanStatus | 'ALL') => void;
  onAddNew: () => void;
  onEdit: (item: Kegiatan) => void;
  onDelete: (id: string) => Promise<void>;
  onQueueToBot: (item: Kegiatan) => Promise<void>;
}

const STATUS_FILTER_OPTIONS: { value: KegiatanStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Semua Status' },
  { value: 'draft', label: 'Draft' },
  { value: 'tervalidasi', label: 'Tervalidasi' },
  { value: 'siap_kirim', label: 'Siap Kirim' },
  { value: 'diproses', label: 'Sedang Diinput Bot' },
  { value: 'terkirim', label: 'Terkirim' },
  { value: 'gagal', label: 'Gagal' },
];

function getStatusBadgeMeta(status: KegiatanStatus) {
  switch (status) {
    case 'tervalidasi':
      return {
        label: 'Tervalidasi',
        icon: ShieldCheck,
        className: 'bg-teal-50 text-teal-800 border-teal-200/80',
      };
    case 'siap_kirim':
      return {
        label: 'Siap Kirim',
        icon: Clock,
        className: 'bg-amber-50 text-amber-800 border-amber-200/80',
      };
    case 'diproses':
      return {
        label: 'Sedang Diinput Bot',
        icon: Bot,
        className: 'bg-sky-50 text-sky-800 border-sky-200/80',
      };
    case 'terkirim':
      return {
        label: 'Terkirim KIPApp',
        icon: CheckCircle2,
        className: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
      };
    case 'gagal':
      return {
        label: 'Gagal',
        icon: AlertTriangle,
        className: 'bg-rose-50 text-rose-800 border-rose-200/80',
      };
    case 'draft':
    default:
      return {
        label: 'Draft',
        icon: FileEdit,
        className: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
}

export default function KegiatanTab({
  kegiatanList,
  statusFilter,
  onStatusFilterChange,
  onAddNew,
  onEdit,
  onDelete,
  onQueueToBot,
}: KegiatanTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedAttachmentId, setExpandedAttachmentId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return kegiatanList.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.judul.toLowerCase().includes(q) ||
        (item.nama_rk_snapshot || '').toLowerCase().includes(q) ||
        item.kalimat_capaian.toLowerCase().includes(q)
      );
    });
  }, [kegiatanList, statusFilter, searchQuery]);

  const handleConfirmDelete = async (id: string) => {
    setBusyId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleQueue = async (item: Kegiatan) => {
    setBusyId(item.id);
    try {
      await onQueueToBot(item);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search, Filter Status & Add CTA */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Daftar Kegiatan Harian
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              Menampilkan {filteredList.length} dari {kegiatanList.length} kegiatan
            </p>
          </div>
          <button
            type="button"
            onClick={onAddNew}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Kegiatan</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="relative sm:col-span-7">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul kegiatan..."
              aria-label="Cari judul kegiatan"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative sm:col-span-5">
            <select
              aria-label="Filter status kegiatan"
              value={statusFilter}
              onChange={(e) =>
                onStatusFilterChange(e.target.value as KegiatanStatus | 'ALL')
              }
              className="w-full min-h-[44px] appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-10 py-2 text-sm font-medium text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          </div>
        </div>
      </section>

      {/* Activity Card List */}
      {filteredList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            Tidak ada kegiatan yang sesuai filter
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba ubah kata kunci pencarian, status filter, atau catat kegiatan baru.
          </p>
          <button
            type="button"
            onClick={onAddNew}
            className="mt-4 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-medium text-teal-800 hover:bg-teal-100 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Kegiatan Baru</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filteredList.map((item) => {
            const statusMeta = getStatusBadgeMeta(item.status);
            const StatusIcon = statusMeta.icon;
            const fileCount = item.bukti_files?.length || 0;
            const safeLink = getSafeHttpUrl(item.link_data_dukung);
            const isProcessing = item.status === 'diproses';
            const isDeleting = confirmDeleteId === item.id;
            const isExpanded = expandedAttachmentId === item.id;

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
              >
                <div>
                  {/* Top Row: Date/Time + Edit/Delete */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 font-mono tabular-nums pt-1">
                      <span className="font-medium text-slate-700">
                        {formatTanggalIndo(item.tanggal)}
                        {item.tanggal_selesai && item.tanggal_selesai !== item.tanggal
                          ? ` — ${formatTanggalIndo(item.tanggal_selesai)}`
                          : ''}
                      </span>
                      {(item.jam_mulai || item.jam_selesai) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {item.jam_mulai || '--:--'}–{item.jam_selesai || '--:--'}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{formatTriwulanLabel(item.triwulan)}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        disabled={isProcessing}
                        aria-label={`Edit ${item.judul}`}
                        title={
                          isProcessing
                            ? 'Sedang diproses bot'
                            : 'Edit kegiatan'
                        }
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-teal-700 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() =>
                          setConfirmDeleteId(isDeleting ? null : item.id)
                        }
                        aria-label={`Hapus ${item.judul}`}
                        title={
                          isProcessing
                            ? 'Tidak dapat menghapus saat sedang diinput bot'
                            : 'Hapus kegiatan'
                        }
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Delete Confirmation */}
                  {isDeleting && !isProcessing && (
                    <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs">
                      <span className="font-medium text-rose-900">
                        Hapus kegiatan ini?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] rounded-lg px-2.5 py-1 font-medium text-slate-700 hover:bg-white cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleConfirmDelete(item.id)}
                          className="min-h-[36px] rounded-lg bg-rose-600 px-3 py-1 font-medium text-white hover:bg-rose-700 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Kegiatan Title */}
                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {item.judul}
                  </h3>

                  {/* Status + Drive Tersinkron */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${statusMeta.className}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" />
                      <span>{statusMeta.label}</span>
                    </span>

                    {safeLink && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200/80 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800">
                        <CloudCheck className="h-3.5 w-3.5" />
                        <span>Drive Tersinkron</span>
                      </span>
                    )}
                  </div>

                  {/* Timestamp Tersimpan di KIPApp */}
                  {(item.kipapp_synced_at || item.status === 'terkirim') && (
                    <p className="mt-2 text-xs text-emerald-700 font-mono tabular-nums">
                      Tersimpan di KIPApp ({item.kipapp_synced_at || `${item.tanggal} 16:00`})
                      {item.kipapp_entry_ref ? ` · ${item.kipapp_entry_ref}` : ''}
                    </p>
                  )}

                  {/* Error Log if gagal */}
                  {item.status === 'gagal' && item.error_log && (
                    <p className="mt-2 text-xs text-rose-700 bg-rose-50/70 rounded-lg px-2.5 py-1.5 border border-rose-200/70">
                      {item.error_log}
                    </p>
                  )}

                  {/* Kotak Abu-Abu: Rencana Kinerja, Progres (0-100 + bar hijau), Capaian */}
                  <div className="mt-3 rounded-xl bg-slate-100/85 border border-slate-200/70 p-3.5 space-y-2.5">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wide text-slate-500">
                        Rencana Kinerja
                      </p>
                      <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-800 leading-snug">
                        {item.nama_rk_snapshot || 'Belum dipetakan ke Rencana Kinerja'}
                      </p>
                    </div>

                    <div className="border-t border-slate-200/80 pt-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold tracking-wide text-slate-500">
                          Progres
                        </span>
                        <span className="font-semibold text-emerald-700 font-mono tabular-nums">
                          {item.progress}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="border-t border-slate-200/80 pt-2">
                      <p className="text-[11px] font-semibold tracking-wide text-slate-500">
                        Capaian
                      </p>
                      <p className="mt-0.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {item.kalimat_capaian ||
                          item.catatan_mentah ||
                          'Belum ada kalimat capaian.'}
                      </p>
                    </div>

                    <div className="border-t border-slate-200/80 pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span>
                        Masukan ke capaian SKP:{' '}
                        <strong className="font-medium text-slate-700">
                          {item.masuk_capaian_skp ? 'Ya' : 'Tidak'}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Langsung Kirim di KIPApp:{' '}
                        <strong className="font-medium text-slate-700">
                          {item.kirim_langsung ? 'Ya' : 'Draf dahulu'}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer: Link Data Dukung / Tidak ada bukti dukung + Quick Queue */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {safeLink ? (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800 hover:bg-sky-100 transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Link Data Dukung</span>
                        </a>
                      ) : (
                        <span className="text-xs italic text-slate-400">
                          Tidak ada bukti dukung
                        </span>
                      )}

                      {fileCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAttachmentId(isExpanded ? null : item.id)
                          }
                          className="min-h-[36px] inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-teal-700 cursor-pointer"
                        >
                          <Paperclip className="h-3.5 w-3.5" />
                          <span className="tabular-nums">
                            {fileCount} file lampiran
                          </span>
                        </button>
                      )}
                    </div>

                    {(item.status === 'tervalidasi' || item.status === 'gagal') &&
                      item.rk_id &&
                      item.kalimat_capaian && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleQueue(item)}
                          className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-teal-50 border border-teal-200 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>
                            {item.status === 'gagal'
                              ? 'Antrekan Ulang'
                              : 'Antrekan ke Bot'}
                          </span>
                        </button>
                      )}
                  </div>

                  {isExpanded && item.bukti_files.length > 0 && (
                    <ul className="space-y-1 rounded-xl bg-slate-50 p-2.5 border border-slate-200/60">
                      {item.bukti_files.map((att) => (
                        <li
                          key={att.id}
                          className="flex items-center justify-between gap-2 text-xs text-slate-600"
                        >
                          <span className="truncate">{att.name}</span>
                          <span className="shrink-0 text-[11px] text-slate-400 font-mono tabular-nums">
                            {formatFileSize(att.size)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
