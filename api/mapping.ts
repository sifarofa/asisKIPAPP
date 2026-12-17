import { GoogleGenAI } from '@google/genai';

export interface RencanaCandidateInput {
  id: string;
  kode_rk?: string;
  nama_rk: string;
  indikator_kinerja?: string;
  periode_label?: string;
}

export interface MappingRequestPayload {
  catatan_mentah?: string;
  judul?: string;
  tanggal?: string;
  rencana_list?: RencanaCandidateInput[];
}

export interface MappingResponseResult {
  rencana_kinerja_id: string;
  rencana_kinerja_nama: string;
  judul_rapi: string;
  progress: number;
  kalimat_capaian: string;
  alasan: string;
}

interface VercelLikeRequest {
  method?: string;
  body?: unknown;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function runGeminiMapping(
  rawBody: unknown
): Promise<{ status: number; payload: { result?: MappingResponseResult; error?: string } }> {
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as MappingRequestPayload;
  const catatanMentah =
    typeof body.catatan_mentah === 'string' ? body.catatan_mentah.trim().slice(0, 4000) : '';
  const judul = typeof body.judul === 'string' ? body.judul.trim().slice(0, 500) : '';
  const tanggal = typeof body.tanggal === 'string' ? body.tanggal.trim().slice(0, 20) : '';
  const rencanaList = Array.isArray(body.rencana_list)
    ? body.rencana_list.slice(0, 50).filter((r) => r && typeof r.id === 'string' && typeof r.nama_rk === 'string')
    : [];

  if (!catatanMentah && !judul) {
    return {
      status: 400,
      payload: {
        error: 'Catatan kegiatan mentah atau judul kegiatan wajib diisi sebelum dipetakan.',
      },
    };
  }

  if (rencanaList.length === 0) {
    return {
      status: 400,
      payload: {
        error:
          'Daftar Rencana Kinerja aktif kosong. Tambahkan atau aktifkan minimal 1 Rencana Kinerja di tab Rencana.',
      },
    };
  }

  const ai = createGeminiClient();
  if (!ai) {
    return {
      status: 503,
      payload: {
        error:
          'GEMINI_API_KEY belum tersedia di environment server. Silakan atur GEMINI_API_KEY di Secrets / Vercel Environment Variables.',
      },
    };
  }

  const formattedRencana = rencanaList
    .map((rk, idx) => {
      const kode = rk.kode_rk || '-';
      const periode = rk.periode_label || '';
      const iki = rk.indikator_kinerja?.trim() || 'Tidak disebutkan';
      return `${idx + 1}. ID: "${rk.id}" | Kode: "${kode}" | Periode: "${periode}"\n   Rencana Kinerja: "${rk.nama_rk}"\n   IKI / Indikator Kinerja: "${iki}"`;
    })
    .join('\n\n');

  const promptInput = [
    tanggal ? `Tanggal Kegiatan: ${tanggal}` : null,
    judul ? `Judul Awal (boleh dirapikan ejaannya): ${judul}` : null,
    `Catatan Kegiatan Mentah:\n${catatanMentah || judul}`,
    `\nDaftar Rencana Kinerja Aktif beserta Indikator Kinerja (IKI) — PILIH SATU ID PERSIS DARI DAFTAR INI:\n${formattedRencana}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const systemInstruction = [
    'Anda adalah asisten pelaporan kinerja harian pegawai pada aplikasi KIPApp (SKP).',
    'Tugas Anda:',
    '1. Analisis catatan kegiatan mentah dan bandingkan dengan Rencana Kinerja serta Indikator Kinerja (IKI) masing-masing RK aktif.',
    '2. Pilih SATU Rencana Kinerja yang paling sesuai. Nilai rencana_kinerja_id dan rencana_kinerja_nama HARUS sama persis dengan salah satu item pada daftar.',
    '3. Susun judul_rapi: rapikan typo/ejaan atau singkatan tidak baku secara halus dari judul awal/catatan agar jelas, ringkas, dan profesional dalam bahasa Indonesia.',
    '4. Tentukan progress (bilangan bulat 0 sampai 100): gunakan 100 sebagai default apabila kegiatan selesai atau tidak menyebutkan persentase parsial; gunakan angka yang sesuai jika catatan jelas menyebut progres belum penuh.',
    '5. Susun kalimat_capaian dengan gaya luwes khas KIPApp serta ejaan rapi tanpa typo, misalnya: "Tersedianya <output/hasil> 100%" atau "Tersedianya <output/hasil> sebanyak <jumlah> <satuan>".',
    '6. Berikan alasan singkat (1 kalimat) yang mengaitkan catatan dengan Rencana Kinerja dan Indikator Kinerja (IKI) terpilih.',
    'Keluarkan murni JSON valid sesuai skema.',
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: promptInput,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            rencana_kinerja_id: {
              type: 'string',
              description: 'ID UUID persis dari salah satu Rencana Kinerja aktif yang dipilih.',
            },
            rencana_kinerja_nama: {
              type: 'string',
              description: 'Nama lengkap Rencana Kinerja (nama_rk) yang dipilih.',
            },
            judul_rapi: {
              type: 'string',
              description: 'Judul kegiatan yang sudah dirapikan ejaan dan typografinya secara halus.',
            },
            progress: {
              type: 'integer',
              description: 'Persentase progres capaian kegiatan antara 0 sampai 100 (default 100).',
            },
            kalimat_capaian: {
              type: 'string',
              description:
                'Kalimat capaian gaya luwes KIPApp, contoh "Tersedianya ... 100%" atau "Tersedianya ... sebanyak <jumlah> <satuan>".',
            },
            alasan: {
              type: 'string',
              description: 'Alasan singkat 1 kalimat kesesuaian dengan RK dan indikator kinerja.',
            },
          },
          required: [
            'rencana_kinerja_id',
            'rencana_kinerja_nama',
            'judul_rapi',
            'progress',
            'kalimat_capaian',
            'alasan',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return {
        status: 502,
        payload: {
          error: 'Gemini tidak mengembalikan output JSON terstruktur. Silakan coba lagi.',
        },
      };
    }

    const parsed = JSON.parse(rawText) as Partial<MappingResponseResult>;

    const matchedRencana =
      rencanaList.find((r) => r.id === parsed.rencana_kinerja_id) ||
      rencanaList.find(
        (r) =>
          parsed.rencana_kinerja_nama &&
          r.nama_rk.toLowerCase() === parsed.rencana_kinerja_nama.toLowerCase()
      ) ||
      rencanaList[0];

    const numericProgress =
      typeof parsed.progress === 'number' && Number.isFinite(parsed.progress)
        ? Math.max(0, Math.min(100, Math.round(parsed.progress)))
        : 100;

    const cleanJudul =
      (parsed.judul_rapi || '').trim() ||
      judul ||
      catatanMentah.split(/[.!?]/)[0].slice(0, 90);

    const cleanCapaian =
      (parsed.kalimat_capaian || '').trim() ||
      `Tersedianya hasil ${cleanJudul.charAt(0).toLowerCase()}${cleanJudul.slice(1)} ${numericProgress}%`;

    const cleanAlasan =
      (parsed.alasan || '').trim() ||
      'Dipetakan otomatis berdasarkan kesesuaian catatan dengan nama dan indikator Rencana Kinerja.';

    return {
      status: 200,
      payload: {
        result: {
          rencana_kinerja_id: matchedRencana.id,
          rencana_kinerja_nama: matchedRencana.nama_rk,
          judul_rapi: cleanJudul,
          progress: numericProgress,
          kalimat_capaian: cleanCapaian,
          alasan: cleanAlasan,
        },
      },
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan saat memanggil Gemini API.';
    console.error('Gemini mapping error:', message);

    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      return {
        status: 403,
        payload: {
          error:
            'Kunci Gemini API tidak valid atau ditolak. Periksa GEMINI_API_KEY di environment.',
        },
      };
    }

    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      return {
        status: 429,
        payload: {
          error: 'Batas kuota Gemini API tercapai sementara. Silakan coba beberapa saat lagi.',
        },
      };
    }

    return {
      status: 500,
      payload: {
        error: `Gagal memetakan kegiatan dengan Gemini AI: ${message}`,
      },
    };
  }
}

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  if (res.setHeader) {
    res.setHeader('Content-Type', 'application/json');
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak diizinkan. Gunakan POST.' });
    return;
  }

  let parsedBody = req.body;
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      res.status(400).json({ error: 'Body JSON tidak valid.' });
      return;
    }
  }

  const outcome = await runGeminiMapping(parsedBody);
  res.status(outcome.status).json(outcome.payload);
}
