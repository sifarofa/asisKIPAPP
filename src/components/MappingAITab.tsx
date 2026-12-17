import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Loader2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Workflow,
} from 'lucide-react';
import { useState } from 'react';
import {
  DEFAULT_MAPPING_PROMPT,
  getSavedCustomPrompt,
  saveCustomPrompt,
} from '../constants/mappingPrompt';
import type { SaveKegiatanInput } from '../services/dataService';
import { mapKegiatanWithGemini } from '../services/geminiService';
import type { RencanaKinerja } from '../types/database';
import { PERIODE_OPTIONS, getTodayISO } from '../utils/formatters';

interface MappingAITabProps {
  rencanaList: RencanaKinerja[];
  onSaveValidated: (payload: SaveKegiatanInput) => Promise<void>;
  onGoToKegiatan: () => void;
  onGoToRencana: () => void;
}

const SAMPLE_NOTES = [
  'Mengecek 35 isian kuesioner survei usaha mikro yang masih merah di web monitoring, lalu menelepon petugas untuk klarifikasi.',
  'Menyiapkan 3 grafik infografis perkembangan harga konsumen bulan Desember dan merevisi tabel lampiran rilis pers.',
  'Rapat koordinasi pembinaan desa cinta statistik bersama perangkat desa dan operator data kecamatan.',
];

export default function MappingAITab({
  rencanaList,
  onSaveValidated,
  onGoToKegiatan,
  onGoToRencana,
}: MappingAITabProps) {
  const [selectedPeriode, setSelectedPeriode] = useState<string>(
    PERIODE_OPTIONS[0].label
  );
  const [tanggal, setTanggal] = useState<string>(getTodayISO());
  const [judul, setJudul] = useState<string>('');
  const [catatanMentah, setCatatanMentah] = useState<string>('');

  const [hasMapped, setHasMapped] = useState<boolean>(false);
  const [mappedRkId, setMappedRkId] = useState<string>('');
  const [mappedJudulRapi, setMappedJudulRapi] = useState<string>('');
  const [mappedProgress, setMappedProgress] = useState<number>(100);
  const [mappedCapaian, setMappedCapaian] = useState<string>('');
  const [mappedAlasan, setMappedAlasan] = useState<string>('');
  const [masukCapaianSkp, setMasukCapaianSkp] = useState<boolean>(true);

  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  const [showCustomPrompt, setShowCustomPrompt] = useState<boolean>(false);
  const [customPrompt, setCustomPrompt] = useState<string>(() =>
    getSavedCustomPrompt()
  );
  const [promptSavedNotice, setPromptSavedNotice] = useState<string>('');

  const isPromptCustomized =
    customPrompt.trim() !== DEFAULT_MAPPING_PROMPT.trim();

  const activeRencanaAll = rencanaList.filter((r) => r.active);
  const activeRencanaByPeriode = activeRencanaAll.filter(
    (r) => r.periode_label === selectedPeriode
  );
  const candidateRencana =
    activeRencanaByPeriode.length > 0 ? activeRencanaByPeriode : activeRencanaAll;

  const selectedRkObj = rencanaList.find((r) => r.id === mappedRkId) || null;

  const handlePasteClipboard = async () => {
    setErrorMsg('');
    try {
      if (!navigator.clipboard?.readText) {
        setErrorMsg(
          'Browser tidak mengizinkan baca clipboard otomatis. Silakan tempel manual.'
        );
        return;
      }
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setCatatanMentah(text.trim());
      } else {
        setErrorMsg('Clipboard kosong.');
      }
    } catch {
      setErrorMsg(
        'Izin clipboard ditolak browser. Tempel langsung ke kotak catatan.'
      );
    }
  };

  const handleRunMapping = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!catatanMentah.trim()) {
      setErrorMsg('Tempel atau tulis catatan kegiatan mentah terlebih dahulu.');
      return;
    }

    if (candidateRencana.length === 0) {
      setErrorMsg(
        'Belum ada Rencana Kinerja aktif. Aktifkan minimal 1 Rencana Kinerja di tab Rencana.'
      );
      return;
    }

    setLoading(true);
    try {
      const result = await mapKegiatanWithGemini({
        catatan_mentah: catatanMentah.trim(),
        judul: judul.trim() || undefined,
        tanggal,
        custom_prompt: customPrompt.trim(),
        rencana_list: candidateRencana,
      });

      setMappedRkId(result.rencana_kinerja_id);
      setMappedJudulRapi(result.judul_rapi);
      setMappedProgress(result.progress);
      setMappedCapaian(result.kalimat_capaian);
      setMappedAlasan(result.alasan);
      setHasMapped(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal memetakan catatan kegiatan dengan Gemini AI.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAsValidated = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    const chosenRencana = rencanaList.find((r) => r.id === mappedRkId);
    if (!chosenRencana) {
      setErrorMsg('Pilih Rencana Kinerja terlebih dahulu.');
      return;
    }
    if (!mappedJudulRapi.trim()) {
      setErrorMsg('Kolom Kegiatan (judul) tidak boleh kosong.');
      return;
    }
    if (!mappedCapaian.trim()) {
      setErrorMsg('Kolom Capaian tidak boleh kosong.');
      return;
    }

    const periodeObj =
      PERIODE_OPTIONS.find((p) => p.label === selectedPeriode) ||
      PERIODE_OPTIONS[0];
    const clampedProgress = Math.max(
      0,
      Math.min(100, Math.round(Number(mappedProgress) || 0))
    );

    setSaving(true);
    try {
      await onSaveValidated({
        tanggal: tanggal || getTodayISO(),
        tanggal_selesai: null,
        jam_mulai: null,
        jam_selesai: null,
        tahun: periodeObj.tahun,
        triwulan: periodeObj.triwulan,
        judul: mappedJudulRapi.trim(),
        catatan_mentah: catatanMentah.trim(),
        rk_id: chosenRencana.id,
        nama_rk_snapshot: chosenRencana.nama_rk,
        progress: clampedProgress,
        kalimat_capaian: mappedCapaian.trim(),
        ai_reason: mappedAlasan.trim() || null,
        link_data_dukung: null,
        bukti_files: [],
        drive_synced: false,
        masuk_capaian_skp: masukCapaianSkp,
        kirim_langsung: false,
        status: 'tervalidasi',
        kipapp_synced_at: null,
        kipapp_entry_ref: null,
        error_log: null,
        retry_count: 0,
      });

      setSuccessMsg('Kegiatan berhasil disimpan dengan status Tervalidasi.');
      setHasMapped(false);
      setCatatanMentah('');
      setJudul('');
      setMappedJudulRapi('');
      setMappedProgress(100);
      setMappedCapaian('');
      setMappedAlasan('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan kegiatan.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Input Form */}
      <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Pemetaan Cepat dengan Gemini AI
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Menggunakan {candidateRencana.length} Rencana Kinerja & IKI aktif
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToRencana}
            className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap cursor-pointer py-1"
          >
            Kelola Rencana
          </button>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={onGoToKegiatan}
              className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>Buka Kegiatan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="map-periode"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Konteks Periode SKP
            </label>
            <select
              id="map-periode"
              value={selectedPeriode}
              onChange={(e) => setSelectedPeriode(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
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
              htmlFor="map-tanggal"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Tanggal
            </label>
            <input
              id="map-tanggal"
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="map-judul"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Judul Awal (Opsional, AI akan merapikan ejaan)
          </label>
          <input
            id="map-judul"
            type="text"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            placeholder="Otomatis dibuat & dirapikan jika dikosongkan"
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="map-catatan"
              className="block text-xs font-medium text-slate-700"
            >
              Catatan Kegiatan Mentah
            </label>
            <button
              type="button"
              onClick={handlePasteClipboard}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer py-1"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span>Tempel dari Clipboard</span>
            </button>
          </div>
          <textarea
            id="map-catatan"
            rows={4}
            value={catatanMentah}
            onChange={(e) => setCatatanMentah(e.target.value)}
            placeholder="Contoh: Hari ini cek 35 dokumen survei yg msh merah di monitoring, konfirmasi petugas utk perbaikan entri..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none resize-y"
          />
        </div>

        <div>
          <p className="text-[11px] font-medium text-slate-500 mb-1.5">
            Contoh cepat untuk uji pemetaan:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_NOTES.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCatatanMentah(sample)}
                className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-teal-300 hover:bg-teal-50/60 cursor-pointer transition-colors"
              >
                Contoh {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Prompt AI Editor (Collapsible) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowCustomPrompt((prev) => !prev)}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100/70 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-teal-700" />
              <span>Custom Prompt AI</span>
              {isPromptCustomized && (
                <span className="text-[11px] font-semibold text-teal-700">
                  · Diubah
                </span>
              )}
            </span>
            {showCustomPrompt ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {showCustomPrompt && (
            <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-slate-200/70 bg-white">
              <p className="text-[11px] text-slate-500 leading-relaxed pt-2">
                Sesuaikan aturan atau kata kunci pemetaan langsung dari sini. Perubahan
                disimpan di perangkat dan ikut dipakai tombol Petakan dengan AI.
              </p>
              <textarea
                aria-label="Custom Prompt AI"
                rows={7}
                value={customPrompt}
                onChange={(e) => {
                  const next = e.target.value;
                  setCustomPrompt(next);
                  saveCustomPrompt(next);
                  setPromptSavedNotice('Tersimpan otomatis di perangkat');
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-800 leading-relaxed focus:border-teal-600 focus:bg-white focus:outline-none resize-y"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-teal-700">
                  {promptSavedNotice}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCustomPrompt(DEFAULT_MAPPING_PROMPT);
                    saveCustomPrompt(DEFAULT_MAPPING_PROMPT);
                    setPromptSavedNotice('Dikembalikan ke prompt default');
                  }}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Default</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleRunMapping}
          disabled={loading}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-700 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
              <span>Menganalisis & Merapikan...</span>
            </>
          ) : (
            <>
              <Workflow className="h-4.5 w-4.5" />
              <span>Petakan dengan Gemini AI</span>
            </>
          )}
        </button>
      </section>

      {/* Editable Result */}
      <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Hasil Pemetaan & Validasi Manual
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tinjau Rencana Kinerja, judul rapi, progres, dan kalimat capaian KIPApp
          </p>
        </div>

        {!hasMapped && !loading ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center space-y-2">
            <Workflow className="h-7 w-7 text-teal-600 mx-auto" />
            <p className="text-sm font-medium text-slate-700">
              Menunggu catatan kegiatan untuk dipetakan
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              Gemini AI akan mencocokkan catatan dengan Rencana Kinerja & IKI,
              merapikan ejaan judul, lalu menyusun capaian luwes seperti
              &ldquo;Tersedianya ... 100%&rdquo;.
            </p>
          </div>
        ) : loading ? (
          <div className="rounded-2xl border border-teal-200/70 bg-teal-50/40 p-6 text-center space-y-2">
            <Loader2 className="h-7 w-7 text-teal-700 mx-auto animate-spin" />
            <p className="text-sm font-medium text-teal-900">
              Sedang memproses pemetaan terstruktur...
            </p>
            <p className="text-xs text-teal-700">
              Mencocokkan catatan dengan nama & IKI Rencana Kinerja aktif
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="result-rencana"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Rencana Kinerja
              </label>
              <select
                id="result-rencana"
                value={mappedRkId}
                onChange={(e) => setMappedRkId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {rencanaList.map((rk) => (
                  <option key={rk.id} value={rk.id}>
                    {rk.kode_rk} · {rk.nama_rk}
                  </option>
                ))}
              </select>
              {selectedRkObj?.indikator_kinerja && (
                <p className="mt-1.5 text-[11px] text-slate-500 leading-relaxed">
                  <span className="font-semibold text-slate-600">IKI:</span>{' '}
                  {selectedRkObj.indikator_kinerja}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="result-judul"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Kegiatan (Judul Rapi)
              </label>
              <input
                id="result-judul"
                type="text"
                value={mappedJudulRapi}
                onChange={(e) => setMappedJudulRapi(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="result-progres"
                  className="block text-xs font-medium text-slate-700"
                >
                  Progres
                </label>
                <span className="text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                  {mappedProgress}%
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="result-progres"
                  type="range"
                  min={0}
                  max={100}
                  value={mappedProgress}
                  onChange={(e) => setMappedProgress(Number(e.target.value))}
                  className="flex-1 accent-emerald-600 cursor-pointer"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  aria-label="Progres (0-100)"
                  value={mappedProgress}
                  onChange={(e) =>
                    setMappedProgress(
                      Math.max(0, Math.min(100, Number(e.target.value) || 0))
                    )
                  }
                  className="w-20 min-h-[40px] rounded-xl border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 text-sm text-center font-mono tabular-nums text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                  style={{ width: `${mappedProgress}%` }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="result-capaian"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Capaian
              </label>
              <textarea
                id="result-capaian"
                rows={3}
                value={mappedCapaian}
                onChange={(e) => setMappedCapaian(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none resize-y"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-[11px] font-semibold text-slate-500">
                Alasan Gemini AI
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {mappedAlasan}
              </p>
            </div>

            <label className="min-h-[40px] flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
              <span>Masukan ke capaian SKP</span>
              <input
                type="checkbox"
                checked={masukCapaianSkp}
                onChange={(e) => setMasukCapaianSkp(e.target.checked)}
                className="h-4.5 w-4.5 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              />
            </label>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAsValidated}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-700 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-4.5 w-4.5" />
              )}
              <span>Simpan sebagai Tervalidasi</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
