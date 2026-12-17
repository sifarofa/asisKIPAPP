import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Info,
  Loader2,
  Plus,
  Power,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SaveRencanaInput } from '../services/dataService';
import type { RencanaKinerja } from '../types/database';
import { PERIODE_OPTIONS } from '../utils/formatters';

interface RencanaTabProps {
  rencanaList: RencanaKinerja[];
  onCreate: (input: SaveRencanaInput) => Promise<void>;
  onUpdate: (id: string, patch: Partial<SaveRencanaInput>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function RencanaTab({
  rencanaList,
  onCreate,
  onUpdate,
  onDelete,
}: RencanaTabProps) {
  const [periodeFilter, setPeriodeFilter] = useState<string>('ALL');
  const [showInactive, setShowInactive] = useState<boolean>(true);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<RencanaKinerja | null>(null);

  const [kodeRk, setKodeRk] = useState<string>('');
  const [namaRk, setNamaRk] = useState<string>('');
  const [indikatorKinerja, setIndikatorKinerja] = useState<string>('');
  const [periodeLabel, setPeriodeLabel] = useState<string>(PERIODE_OPTIONS[0].label);
  const [active, setActive] = useState<boolean>(true);

  const [saving, setSaving] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string>('');

  const filteredList = useMemo(() => {
    return rencanaList.filter((item) => {
      if (!showInactive && !item.active) return false;
      if (periodeFilter !== 'ALL' && item.periode_label !== periodeFilter) {
        return false;
      }
      return true;
    });
  }, [rencanaList, periodeFilter, showInactive]);

  const activeCount = rencanaList.filter((r) => r.active).length;

  const openCreateModal = () => {
    setEditingItem(null);
    setKodeRk(`RK-0${rencanaList.length + 1}`);
    setNamaRk('');
    setIndikatorKinerja('');
    setPeriodeLabel(
      periodeFilter !== 'ALL' ? periodeFilter : PERIODE_OPTIONS[0].label
    );
    setActive(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item: RencanaKinerja) => {
    setEditingItem(item);
    setKodeRk(item.kode_rk);
    setNamaRk(item.nama_rk);
    setIndikatorKinerja(item.indikator_kinerja || '');
    setPeriodeLabel(item.periode_label);
    setActive(item.active);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!kodeRk.trim()) {
      setFormError('Kode Rencana Kinerja wajib diisi.');
      return;
    }
    if (!namaRk.trim()) {
      setFormError('Nama Rencana Kinerja wajib diisi.');
      return;
    }
    if (!indikatorKinerja.trim()) {
      setFormError('Indikator Kinerja (IKI) wajib diisi untuk acuan Mapping AI.');
      return;
    }

    const periodeObj =
      PERIODE_OPTIONS.find((p) => p.label === periodeLabel) || PERIODE_OPTIONS[0];

    const payload: SaveRencanaInput = {
      kode_rk: kodeRk.trim().toUpperCase(),
      tahun: periodeObj.tahun,
      triwulan: periodeObj.triwulan,
      periode_label: periodeObj.label,
      nama_rk: namaRk.trim(),
      indikator_kinerja: indikatorKinerja.trim(),
      active,
    };

    setSaving(true);
    try {
      if (editingItem) {
        await onUpdate(editingItem.id, payload);
      } else {
        await onCreate(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal menyimpan Rencana Kinerja.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: RencanaKinerja) => {
    setBusyId(item.id);
    try {
      await onUpdate(item.id, { active: !item.active });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Master Rencana Kinerja SKP
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {activeCount} rencana aktif & IKI digunakan sebagai acuan pemetaan AI
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Rencana</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <select
            aria-label="Filter periode Rencana Kinerja"
            value={periodeFilter}
            onChange={(e) => setPeriodeFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm font-medium text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
          >
            <option value="ALL">Semua Periode SKP</option>
            {PERIODE_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.label}>
                {opt.label}
              </option>
            ))}
          </select>

          <label className="min-h-[44px] inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
            />
            <span>Tampilkan rencana nonaktif</span>
          </label>
        </div>
      </section>

      {/* Rencana List */}
      {filteredList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada Rencana Kinerja pada filter ini
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Tambahkan target Rencana Kinerja & IKI SKP agar Mapping AI dapat
            mencocokkan kegiatan Anda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filteredList.map((item) => {
            const isDeleting = confirmDeleteId === item.id;
            const isBusy = busyId === item.id;

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                  item.active
                    ? 'border-slate-200 bg-white'
                    : 'border-slate-200/80 bg-slate-50/75 opacity-80'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-teal-700">
                      {item.kode_rk}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.periode_label}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        item.active ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {item.active ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Aktif</span>
                        </>
                      ) : (
                        <span>Nonaktif</span>
                      )}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                    {item.nama_rk}
                  </h3>

                  {/* Kotak info kecil IKI Rencana Kinerja */}
                  <div className="mt-3 rounded-xl border border-teal-200/70 bg-teal-50/50 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-900">
                      <Info className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span>IKI Rencana Kinerja</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                      {item.indikator_kinerja || 'Belum ada indikator kinerja.'}
                    </p>
                  </div>
                </div>

                {isDeleting && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs">
                    <span className="font-medium text-rose-900">
                      Hapus Rencana Kinerja ini?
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
                        disabled={isBusy}
                        onClick={() => handleDelete(item.id)}
                        className="min-h-[36px] rounded-lg bg-rose-600 px-3 py-1 font-medium text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleActive(item)}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      item.active
                        ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        : 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    <span>{item.active ? 'Nonaktifkan' : 'Aktifkan'}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label={`Edit ${item.kode_rk}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-teal-700 cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId(isDeleting ? null : item.id)
                      }
                      aria-label={`Hapus ${item.kode_rk}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah & Edit Rencana */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-rencana-title"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full sm:max-w-lg max-h-[92vh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
          >
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
              <div className="h-1.5 w-10 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
              <h3
                id="modal-rencana-title"
                className="text-base font-semibold text-slate-900"
              >
                {editingItem ? 'Edit Rencana Kinerja' : 'Tambah Rencana Kinerja'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="rk-kode"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Kode RK
                  </label>
                  <input
                    id="rk-kode"
                    type="text"
                    value={kodeRk}
                    onChange={(e) => setKodeRk(e.target.value)}
                    placeholder="RK-01"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rk-periode"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Periode SKP & Triwulan
                  </label>
                  <select
                    id="rk-periode"
                    value={periodeLabel}
                    onChange={(e) => setPeriodeLabel(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  >
                    {PERIODE_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.label}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="rk-nama"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Rencana Kinerja (Nama RK)
                </label>
                <textarea
                  id="rk-nama"
                  rows={2}
                  value={namaRk}
                  onChange={(e) => setNamaRk(e.target.value)}
                  placeholder="Contoh: Pelaksanaan Pengolahan Data Survei Sosial Ekonomi..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none resize-y"
                />
              </div>

              <div>
                <label
                  htmlFor="rk-indikator"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  IKI Rencana Kinerja (Indikator Kinerja)
                </label>
                <textarea
                  id="rk-indikator"
                  rows={3}
                  value={indikatorKinerja}
                  onChange={(e) => setIndikatorKinerja(e.target.value)}
                  placeholder="Contoh: Persentase dokumen survei yang selesai diperiksa tepat waktu sebesar 100%"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none resize-y"
                />
              </div>

              <label className="min-h-[44px] inline-flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
                />
                <span>Status aktif (dipakai oleh fitur Mapping AI)</span>
              </label>
            </div>

            <div className="border-t border-slate-200 bg-white px-5 py-3.5 pb-safe flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Simpan Rencana</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
