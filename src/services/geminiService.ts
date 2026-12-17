import type { GeminiMappingResult, RencanaKinerja } from '../types/database';

export interface MapKegiatanPayload {
  catatan_mentah: string;
  judul?: string;
  tanggal?: string;
  rencana_list: RencanaKinerja[];
}

export async function mapKegiatanWithGemini(
  payload: MapKegiatanPayload
): Promise<GeminiMappingResult> {
  const response = await fetch('/api/mapping', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      catatan_mentah: payload.catatan_mentah,
      judul: payload.judul,
      tanggal: payload.tanggal,
      rencana_list: payload.rencana_list.map((r) => ({
        id: r.id,
        kode_rk: r.kode_rk,
        nama_rk: r.nama_rk,
        indikator_kinerja: r.indikator_kinerja,
        periode_label: r.periode_label,
      })),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    result?: GeminiMappingResult;
    error?: string;
  };

  if (!response.ok || !data.result) {
    throw new Error(
      data.error || 'Gagal memetakan kegiatan dengan Gemini AI. Silakan coba lagi.'
    );
  }

  return data.result;
}
