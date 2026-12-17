import {
  AlertCircle,
  CalendarRange,
  CheckCircle2,
  Clock,
  FileText,
  Link2,
  Loader2,
  Paperclip,
  Send,
  Trash2,
  Upload,
  Workflow,
  X,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { buildLampiranFromFiles, type SaveKegiatanInput } from '../services/dataService';
import { mapKegiatanWithGemini } from '../services/geminiService';
import type {
  Kegiatan,
  KegiatanStatus,
  LampiranFile,
  RencanaKinerja,
} from '../types/database';
import {
  PERIODE_OPTIONS,
  buildPeriodeLabel,
  formatFileSize,
  getSafeHttpUrl,
  getTodayISO,
} from '../utils/formatters';

interface KegiatanFormModalProps {
  isOpen: boolean;
  initialKegiatan: Kegiatan | null;
  rencanaList: RencanaKinerja[];
  defaultPeriodeLabel: string;
  onClose: () => void;
  onSave: (payload: SaveKegiatanInput, editId?: string) => Promise<void>;
}

export default function KegiatanFormModal({
  isOpen,
  initialKegiatan,
  rencanaList,
  defaultPeriodeLabel,
  onClose,
  onSave,
}: KegiatanFormModalProps) {
  const activeRencana = rencanaList.filter((r) => r.active);
  const selectableRencana = activeRencana.length > 0 ? activeRencana : rencanaList;

  const [tanggal, setTanggal] = useState<string>(getTodayISO());
  const [usePeriodeTanggal, setUsePeriodeTanggal] = useState<boolean>(false);
  const [tanggalSelesai, setTanggalSelesai] = useState<string>(getTodayISO());

  const [useJam, setUseJam] = useState<boolean>(false);
  const [jamMulai, setJamMulai] = useState<string>('08:00');
  const [jamSelesai, setJamSelesai] = useState<string>('16:00');

  const [periodeLabel, setPeriodeLabel] = useState<string>(defaultPeriodeLabel);
  const [judul, setJudul] = useState<string>('');
  const [catatanMentah, setCatatanMentah] = useState<string>('');
  const [rkId, setRkId] = useState<string>('');
  const [progress, setProgress] = useState<number>(100);
  const [kalimatCapaian, setKalimatCapaian] = useState<string>('');
  const [aiReason, setAiReason] = useState<string>('');
  const [linkDataDukung, setLinkDataDukung] = useState<string>('');
  const [buktiFiles, setBuktiFiles] = useState<LampiranFile[]>([]);
  const [masukCapaianSkp, setMasukCapaianSkp] = useState<boolean>(true);
  const [kirimLangsung, setKirimLangsung] = useState<boolean>(false);

  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [aiInfoMsg, setAiInfoMsg] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setAiInfoMsg('');

    if (initialKegiatan) {
      setTanggal(initialKegiatan.tanggal || getTodayISO());
      const hasRange = Boolean(initialKegiatan.tanggal_selesai);
      setUsePeriodeTanggal(hasRange);
      setTanggalSelesai(
        initialKegiatan.tanggal_selesai || initialKegiatan.tanggal || getTodayISO()
      );

      const hasTime = Boolean(initialKegiatan.jam_mulai || initialKegiatan.jam_selesai);
      setUseJam(hasTime);
      setJamMulai(initialKegiatan.jam_mulai || '08:00');
      setJamSelesai(initialKegiatan.jam_selesai || '16:00');

      setPeriodeLabel(
        buildPeriodeLabel(initialKegiatan.tahun, initialKegiatan.triwulan)
      );
      setJudul(initialKegiatan.judul || '');
      setCatatanMentah(initialKegiatan.catatan_mentah || '');
      setRkId(initialKegiatan.rk_id || '');
      setProgress(
        typeof initialKegiatan.progress === 'number' ? initialKegiatan.progress : 100
      );
      setKalimatCapaian(initialKegiatan.kalimat_capaian || '');
      setAiReason(initialKegiatan.ai_reason || '');
      setLinkDataDukung(initialKegiatan.link_data_dukung || '');
      setBuktiFiles(initialKegiatan.bukti_files || []);
      setMasukCapaianSkp(initialKegiatan.masuk_capaian_skp ?? true);
      setKirimLangsung(initialKegiatan.kirim_langsung ?? false);
    } else {
      const today = getTodayISO();
      setTanggal(today);
      setUsePeriodeTanggal(false);
      setTanggalSelesai(today);
      setUseJam(false);
      setJamMulai('08:00');
      setJamSelesai('16:00');
      setPeriodeLabel(
        defaultPeriodeLabel !== 'ALL'
          ? defaultPeriodeLabel
          : PERIODE_OPTIONS[0].label
      );
      setJudul('');
      setCatatanMentah('');
      setRkId('');
      setProgress(100);
      setKalimatCapaian('');
      setAiReason('');
      setLinkDataDukung('');
      setBuktiFiles([]);
      setMasukCapaianSkp(true);
      setKirimLangsung(false);
    }
  }, [isOpen, initialKegiatan, defaultPeriodeLabel]);

  if (!isOpen) return null;

  const selectedPeriodeObj =
    PERIODE_OPTIONS.find((p) => p.label === periodeLabel) || PERIODE_OPTIONS[0];

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const added = buildLampiranFromFiles(e.target.files);
    setBuktiFiles((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleRemoveFile = (fileId: string) => {
    setBuktiFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleMapWithAI = async () => {
    setErrorMsg('');
    setAiInfoMsg('');

    if (!catatanMentah.trim() && !judul.trim()) {
      setErrorMsg(
        'Isi judul kegiatan atau catatan mentah terlebih dahulu untuk dipetakan AI.'
      );
      return;
    }

    if (selectableRencana.length === 0) {
      setErrorMsg('Belum ada Rencana Kinerja aktif. Tambahkan di tab Rencana.');
      return;
    }

    setAiLoading(true);
    try {
      const result = await mapKegiatanWithGemini({
        catatan_mentah: catatanMentah.trim() || judul.trim(),
        judul: judul.trim() || undefined,
        tanggal,
        rencana_list: selectableRencana,
      });

      setRkId(result.rencana_kinerja_id);
      if (result.judul_rapi) {
        setJudul(result.judul_rapi);
      }
      setProgress(result.progress);
      setKalimatCapaian(result.kalimat_capaian);
      setAiReason(result.alasan);
      setAiInfoMsg(
        'Pemetaan AI selesai. Judul & capaian telah dirapikan dan siap ditinjau.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal memetakan kegiatan dengan Gemini AI.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const submitWithStatus = async (targetStatus: KegiatanStatus) => {
    setErrorMsg('');

    if (!judul.trim()) {
      setErrorMsg('Kolom Kegiatan (judul) wajib diisi.');
      return;
    }
    if (!tanggal) {
      setErrorMsg('Tanggal kegiatan wajib dipilih.');
      return;
    }
    if (usePeriodeTanggal && tanggalSelesai && tanggalSelesai < tanggal) {
      setErrorMsg('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
      return;
    }

    const trimmedLink = linkDataDukung.trim();
    if (trimmedLink && !getSafeHttpUrl(trimmedLink)) {
      setErrorMsg('Link Data Dukung harus berupa URL http:// atau https:// yang valid.');
      return;
    }

    const matchedRencana = rencanaList.find((r) => r.id === rkId) || null;

    if (targetStatus === 'siap_kirim') {
      if (!matchedRencana) {
        setErrorMsg(
          'Pilih Rencana Kinerja terlebih dahulu (atau klik Petakan dengan AI) sebelum mengantrekan ke bot.'
        );
        return;
      }
      if (!kalimatCapaian.trim()) {
        setErrorMsg('Kolom Capaian wajib diisi sebelum mengantrekan ke bot.');
        return;
      }
    }

    const clampedProgress = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));

    const payload: SaveKegiatanInput = {
      tanggal,
      tanggal_selesai: usePeriodeTanggal ? tanggalSelesai || tanggal : null,
      jam_mulai: useJam ? jamMulai || null : null,
      jam_selesai: useJam ? jamSelesai || null : null,
      tahun: selectedPeriodeObj.tahun,
      triwulan: selectedPeriodeObj.triwulan,
      judul: judul.trim(),
      catatan_mentah: catatanMentah.trim(),
      rk_id: matchedRencana ? matchedRencana.id : null,
      nama_rk_snapshot: matchedRencana ? matchedRencana.nama_rk : null,
      progress: clampedProgress,
      kalimat_capaian: kalimatCapaian.trim(),
      ai_reason: aiReason.trim() || null,
      link_data_dukung: trimmedLink || null,
      bukti_files: buktiFiles,
      drive_synced: Boolean(trimmedLink),
      masuk_capaian_skp: masukCapaianSkp,
      kirim_langsung: kirimLangsung,
      status: targetStatus,
      kipapp_synced_at:
        targetStatus === 'siap_kirim' || targetStatus === 'draft'
          ? null
          : initialKegiatan?.kipapp_synced_at || null,
      kipapp_entry_ref:
        targetStatus === 'siap_kirim' || targetStatus === 'draft'
          ? null
          : initialKegiatan?.kipapp_entry_ref || null,
      error_log:
        targetStatus === 'siap_kirim' ? null : initialKegiatan?.error_log || null,
      retry_count: initialKegiatan?.retry_count ?? 0,
    };

    setSaving(true);
    try {
      await onSave(payload, initialKegiatan?.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan kegiatan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-kegiatan-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
          <div>
            <h2
              id="modal-kegiatan-title"
              className="text-base font-semibold text-slate-900"
            >
              {initialKegiatan ? 'Edit Kegiatan KIPApp' : 'Tambah Kegiatan Baru'}
            </h2>
            <p className="text-xs text-slate-500">
              Format input diselaraskan dengan form resmi KIPApp
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {aiInfoMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-teal-700" />
              <span>{aiInfoMsg}</span>
            </div>
          )}

          {/* Periode SKP & Tanggal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="keg-periode"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Periode SKP & Triwulan
              </label>
              <select
                id="keg-periode"
                value={periodeLabel}
                onChange={(e) => setPeriodeLabel(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {PERIODE_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.label}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="keg-tanggal"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                {usePeriodeTanggal ? 'Tanggal Mulai' : 'Tanggal'}
              </label>
              <input
                id="keg-tanggal"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Toggles: Periode Tanggal & Jam */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-medium text-slate-800 cursor-pointer">
              <span className="inline-flex items-center gap-2">
                <CalendarRange className="h-4 w-4 text-teal-700" />
                <span>Gunakan periode tanggal</span>
              </span>
              <input
                type="checkbox"
                checked={usePeriodeTanggal}
                onChange={(e) => setUsePeriodeTanggal(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              />
            </label>

            <label className="min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-medium text-slate-800 cursor-pointer">
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-teal-700" />
                <span>Gunakan jam</span>
              </span>
              <input
                type="checkbox"
                checked={useJam}
                onChange={(e) => setUseJam(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              />
            </label>
          </div>

          {usePeriodeTanggal && (
            <div>
              <label
                htmlFor="keg-tanggal-selesai"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Tanggal Selesai
              </label>
              <input
                id="keg-tanggal-selesai"
                type="date"
                value={tanggalSelesai}
                min={tanggal}
                onChange={(e) => setTanggalSelesai(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none font-mono"
              />
            </div>
          )}

          {useJam && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="keg-jam-mulai"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Jam Mulai
                </label>
                <input
                  id="keg-jam-mulai"
                  type="time"
                  value={jamMulai}
                  onChange={(e) => setJamMulai(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="keg-jam-selesai"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Jam Selesai
                </label>
                <input
                  id="keg-jam-selesai"
                  type="time"
                  value={jamSelesai}
                  onChange={(e) => setJamSelesai(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none font-mono"
                />
              </div>
            </div>
          )}

          {/* Kegiatan (Judul) & Catatan Mentah */}
          <div>
            <label
              htmlFor="keg-judul"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Kegiatan
            </label>
            <input
              id="keg-judul"
              type="text"
              placeholder="Contoh: Verifikasi dokumen anomali survei batch 4"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="keg-catatan"
                className="block text-xs font-medium text-slate-700"
              >
                Catatan Mentah Aktivitas
              </label>
              <span className="text-[11px] text-slate-400">Bahan pemetaan AI</span>
            </div>
            <textarea
              id="keg-catatan"
              rows={3}
              placeholder="Tulis singkat apa yang dikerjakan hari ini, jumlah output, atau kendala..."
              value={catatanMentah}
              onChange={(e) => setCatatanMentah(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none resize-y"
            />
          </div>

          {/* Tombol Petakan dengan AI */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-200/80 bg-teal-50/60 p-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-teal-950">
                Pemetaan Otomatis Gemini AI
              </p>
              <p className="text-[11px] text-teal-800/80">
                Mencocokkan ke {selectableRencana.length} Rencana Kinerja & IKI aktif
              </p>
            </div>
            <button
              type="button"
              onClick={handleMapWithAI}
              disabled={aiLoading}
              className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-teal-700 active:scale-[0.98] transition-all disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memetakan...</span>
                </>
              ) : (
                <>
                  <Workflow className="h-4 w-4" />
                  <span>Petakan dengan AI</span>
                </>
              )}
            </button>
          </div>

          {/* Rencana Kinerja, Progres, Capaian */}
          <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div>
              <label
                htmlFor="keg-rencana"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Rencana Kinerja
              </label>
              <select
                id="keg-rencana"
                value={rkId}
                onChange={(e) => setRkId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="">-- Pilih Rencana Kinerja --</option>
                {rencanaList.map((rk) => (
                  <option key={rk.id} value={rk.id}>
                    {rk.kode_rk} · {rk.nama_rk}
                    {!rk.active ? ' (Nonaktif)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="keg-progres"
                  className="block text-xs font-medium text-slate-700"
                >
                  Progres
                </label>
                <span className="text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                  {progress}%
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="keg-progres"
                  type="range"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  className="flex-1 accent-emerald-600 cursor-pointer"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  aria-label="Nilai Progres (0-100)"
                  value={progress}
                  onChange={(e) =>
                    setProgress(
                      Math.max(0, Math.min(100, Number(e.target.value) || 0))
                    )
                  }
                  className="w-20 min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-center font-mono tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="keg-capaian"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Capaian
              </label>
              <textarea
                id="keg-capaian"
                rows={3}
                placeholder='Contoh: "Tersedianya hasil verifikasi dokumen survei sebanyak 42 dokumen"'
                value={kalimatCapaian}
                onChange={(e) => setKalimatCapaian(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none resize-y"
              />
            </div>

            {aiReason && (
              <p className="text-xs text-slate-600 leading-relaxed">
                <span className="font-medium text-slate-700">Alasan AI:</span>{' '}
                {aiReason}
              </p>
            )}
          </div>

          {/* Link Data Dukung & Upload Bukti Opsional */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="keg-link-dukung"
                  className="block text-xs font-medium text-slate-700"
                >
                  Link Data Dukung (Opsional)
                </label>
                <span className="text-[11px] text-slate-400">
                  Google Drive / folder bukti
                </span>
              </div>
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="keg-link-dukung"
                  type="url"
                  value={linkDataDukung}
                  onChange={(e) => setLinkDataDukung(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Lampiran File Bukti ({buktiFiles.length} file, opsional)
              </span>
              <label className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3.5 text-center hover:border-teal-500 hover:bg-teal-50/30 transition-colors cursor-pointer">
                <Upload className="h-4.5 w-4.5 text-teal-700" />
                <span className="text-xs font-medium text-slate-800">
                  Pilih file bukti dukung (opsional)
                </span>
                <input
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              {buktiFiles.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {buktiFiles.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {file.mime_type.startsWith('image/') ? (
                          <Paperclip className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        )}
                        <span className="truncate font-medium text-slate-800">
                          {file.name}
                        </span>
                        <span className="shrink-0 text-slate-400 font-mono tabular-nums">
                          {formatFileSize(file.size)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(file.id)}
                        aria-label={`Hapus ${file.name}`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Toggles KIPApp: Masukan ke capaian SKP & Langsung Kirim di KIPApp */}
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <label className="min-h-[40px] flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <span className="block text-xs sm:text-sm font-medium text-slate-900">
                  Masukan ke capaian SKP
                </span>
                <span className="block text-[11px] text-slate-500">
                  Centang agar kegiatan dihitung dalam capaian SKP triwulan
                </span>
              </div>
              <input
                type="checkbox"
                checked={masukCapaianSkp}
                onChange={(e) => setMasukCapaianSkp(e.target.checked)}
                className="h-4.5 w-4.5 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              />
            </label>

            <div className="border-t border-slate-200/80 pt-2">
              <label className="min-h-[40px] flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <span className="block text-xs sm:text-sm font-medium text-slate-900">
                    Langsung Kirim di KIPApp
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Nonaktif secara default agar bot menyimpan dulu sebagai draf untuk dicek manual
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={kirimLangsung}
                  onChange={(e) => setKirimLangsung(e.target.checked)}
                  className="h-4.5 w-4.5 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="border-t border-slate-200 bg-white px-5 py-3.5 pb-safe flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => submitWithStatus('draft')}
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            Simpan Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitWithStatus('siap_kirim')}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 active:scale-[0.98] transition-all disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>Validasi & Antrekan ke Bot</span>
          </button>
        </div>
      </div>
    </div>
  );
}
