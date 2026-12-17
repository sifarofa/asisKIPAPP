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
  custom_prompt?: string;
  rencana_list?: RencanaCandidateInput[];
}

export interface MappingResponseResult {
  rencana_kinerja_id: string;
  rencana_kinerja_nama: string;
  rk_label: string;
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

// Urutan prioritas model fallback.
// Bisa ditimpa lewat Environment Variable GEMINI_MODELS (pisahkan dengan koma).
const DEFAULT_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-4-hydrogen',
];

function getCandidateModels(): string[] {
  const fromEnv = process.env.GEMINI_MODELS
    ?.split(',')
    .map((m) => m.trim())
    .filter(Boolean);

  const candidates = fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_MODELS;
  return Array.from(new Set(candidates));
}

function isInvalidApiKeyError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    message.includes('API_KEY_INVALID') ||
    message.includes('PERMISSION_DENIED') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key')
  );
}

function isRateLimitError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('429') ||
    lower.includes('rate limit') ||
    lower.includes('quota')
  );
}

function isTemporaryUnavailableError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    message.includes('503') ||
    message.includes('UNAVAILABLE') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('temporarily unavailable')
  );
}

function isModelNotFoundError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    message.includes('NOT_FOUND') ||
    message.includes('404') ||
    lower.includes('not found') ||
    lower.includes('not supported') ||
    lower.includes('deprecated')
  );
}

function ensureActiveVerbLead(rawText: string): string {
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';

  const withoutPercent = cleaned.replace(/\s*\d+(?:[.,]\d+)?\s*%$/g, '').trim();
  const prefixMap: Array<[RegExp, string]> = [
    [/^tersedianya\s+/i, 'Menyediakan '],
    [/^tersusunnya\s+/i, 'Menyusun '],
    [/^terlaksananya\s+/i, 'Melaksanakan '],
    [/^terwujudnya\s+/i, 'Mewujudkan '],
    [/^tercapainya\s+/i, 'Mencapai '],
    [/^terkelolanya\s+/i, 'Mengelola '],
    [/^terlapornya\s+/i, 'Melaporkan '],
    [/^terkirimnya\s+/i, 'Mengirimkan '],
    [/^terhimpunnya\s+/i, 'Menghimpun '],
    [/^terolahnya\s+/i, 'Mengolah '],
    [/^terbitnya\s+/i, 'Menerbitkan '],
    [/^pembuatan\s+/i, 'Membuat '],
    [/^penyusunan\s+/i, 'Menyusun '],
    [/^pelaksanaan\s+/i, 'Melaksanakan '],
    [/^pengolahan\s+/i, 'Mengolah '],
    [/^pengumpulan\s+/i, 'Mengumpulkan '],
    [/^evaluasi\s+/i, 'Mengevaluasi '],
    [/^validasi\s+/i, 'Memvalidasi '],
    [/^pemeriksaan\s+/i, 'Memeriksa '],
    [/^pendataan\s+/i, 'Melaksanakan pendataan '],
  ];

  for (const [pattern, replacement] of prefixMap) {
    if (pattern.test(withoutPercent)) {
      const rest = withoutPercent.replace(pattern, '').trim();
      const combined = `${replacement}${rest}`.trim();
      return combined.charAt(0).toUpperCase() + combined.slice(1);
    }
  }

  return withoutPercent.charAt(0).toUpperCase() + withoutPercent.slice(1);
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
  const customPrompt =
    typeof body.custom_prompt === 'string' ? body.custom_prompt.trim().slice(0, 6000) : '';
  const rencanaList = Array.isArray(body.rencana_list)
    ? body.rencana_list
        .slice(0, 50)
        .filter((r) => r && typeof r.id === 'string' && typeof r.nama_rk === 'string')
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
    judul ? `Judul Awal (susun ulang menjadi kalimat aktif yang rapi): ${judul}` : null,
    `Catatan Kegiatan Mentah:\n${catatanMentah || judul}`,
    `\nDaftar Rencana Kinerja Aktif beserta Indikator Kinerja (IKI) — PILIH SATU ID PERSIS DARI DAFTAR INI:\n${formattedRencana}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const defaultSystemInstruction = [
    'Kamu adalah asisten pemetaan kegiatan kinerja harian pegawai BPS untuk KIPApp (SKP).',
    'Petakan "Catatan Mentah Aktivitas" ke data kegiatan secara akurat, ringkas, dan setia pada fakta catatan mentah.',
    '',
    'ATURAN UTAMA:',
    '1. SUMBER FAKTA MUTLAK: Gunakan HANYA fakta, objek kerja, periode, dan jumlah yang ada pada catatan mentah serta daftar Rencana Kinerja (RK) / IKI aktif. DILARANG mengarang atau menyelipkan istilah, dokumen, atau aktivitas lain yang tidak ada di catatan mentah.',
    '2. KEGIATAN (KALIMAT AKTIF): Susun judul_rapi menjadi 1 kalimat aktif yang jelas, lugas, dan berawalan kata kerja aktif (contoh: "Menyusun...", "Membuat...", "Mengolah...", "Melaksanakan...", "Mengevaluasi...", "Memvalidasi...", "Menyiapkan..."). Rapikan typo/ejaan secara halus tanpa mengubah makna.',
    '3. CAPAIAN (GAYA OUTPUT KIPAPP): Susun kalimat_capaian yang selaras langsung dengan kegiatan dan catatan mentah, menggunakan gaya hasil/realisasi khas KIPApp (contoh: "Tersedianya ... sebanyak ... 100%", "Terselesaikannya ... 100%", atau "Terlaksananya ... 100%" sesuai konteks output), tanpa menambahkan istilah/dokumen dari RK lain jika tidak disebut di catatan mentah.',
    '4. PEMETAAN RK BERDASARKAN KATA KUNCI CATATAN MENTAH:',
    '   - Rilis / Publikasi / Diseminasi Harga: pilih RK terkait rilis, publikasi, atau diseminasi statistik harga jika ada kata kunci brs, rilis, inflasi, ntp, ihk, iph, publikasi, buku, cover, lampiran, infografis, ppt, bahan tayang, summary executive, ranking inflasi, kuda sembrani, atau insight.',
    '   - Pemasukan / Rekonsiliasi / Internalisasi / SE2026: pilih RK terkait pemasukan/response rate/SE2026 jika ada kata kunci rekon, rekonsiliasi, rekonda, prarekon, harmonisasi, internalisasi, rakor, tpid, zoom, briefing, ngibar, pemasukan, response rate, responden, monitoring, se2026, l-usaha, se2026-l, usaha besar, ub, penyisiran, pencacahan, pendataan, pemeriksaan, entri, fasih, anomali, quality gates, shpb, shmp, shpi, shk, atau spdt ntp.',
    '   - Pengolahan / Validasi / Evaluasi Harga: pilih RK terkait pengolahan hasil pendataan survei statistik harga jika ada kata kunci pengolahan, olah data, validasi, evaluasi, tabulasi (rh shpb, harga ekstrim, mmr, cv, data tidur), daftar kuantitas harga, shkk, rasio, sewa alat, simulasi, webrekon, atau seharga.',
    '   - Kompetensi / Zona Integritas / Penugasan Tambahan: pilih RK yang sesuai jika ada kata kunci pelatihan, mooc, microlearning, pjj, innas, sit-in, spectra, poin, sosialisasi, pipa, kti, outline, zona integritas, zi, wbk, sop, rapat pilar, atau tugas tambahan/skgb/rri/surat.',
    '5. PROGRES & RK TERPILIH: Pastikan rencana_kinerja_id, rencana_kinerja_nama, dan rk_label terisi penuh persis sesuai pilihan RK aktif pada daftar, dan isi progress 0-100 (default 100 jika selesai atau tidak disebut angka parsial).',
  ].join('\n');

  const jsonContractGuard =
    '\n\nFORMAT OUTPUT WAJIB: Kembalikan murni JSON sesuai skema (rencana_kinerja_id, rencana_kinerja_nama, rk_label, judul_rapi, progress, kalimat_capaian, alasan) tanpa teks penjelasan tambahan di luar JSON.';

  const systemInstruction = (customPrompt || defaultSystemInstruction) + jsonContractGuard;

  const responseSchema = {
    type: 'object',
    properties: {
      rencana_kinerja_id: {
        type: 'string',
        description: 'ID UUID persis dari salah satu Rencana Kinerja aktif yang dipilih.',
      },
      rencana_kinerja_nama: {
        type: 'string',
        description: 'Nama lengkap Rencana Kinerja (nama_rk) yang dipilih, wajib terisi penuh.',
      },
      rk_label: {
        type: 'string',
        description: 'Label Rencana Kinerja aktif terpilih (kode_rk dan nama_rk), wajib terisi penuh.',
      },
      judul_rapi: {
        type: 'string',
        description:
          '1 kalimat aktif berawalan kata kerja aktif (Menyusun..., Membuat..., Mengolah..., Melaksanakan..., Mengevaluasi..., Memvalidasi..., Menyiapkan...) hanya dari fakta catatan mentah.',
      },
      progress: {
        type: 'integer',
        description: 'Persentase progres capaian kegiatan antara 0 sampai 100 (default 100).',
      },
      kalimat_capaian: {
        type: 'string',
        description:
          'Kalimat capaian gaya output KIPApp yang selaras langsung dengan judul_rapi dan catatan mentah (contoh: "Tersedianya ... sebanyak ... 100%", "Terselesaikannya ... 100%", atau "Terlaksananya ... 100%").',
      },
      alasan: {
        type: 'string',
        description: 'Alasan singkat 1 kalimat kesesuaian kata kunci catatan dengan RK dan IKI terpilih.',
      },
    },
    required: [
      'rencana_kinerja_id',
      'rencana_kinerja_nama',
      'rk_label',
      'judul_rapi',
      'progress',
      'kalimat_capaian',
      'alasan',
    ],
  };

  const candidateModels = getCandidateModels();
  let lastErrorMessage = '';
  let sawRateLimit = false;
  let sawUnavailable = false;
  let parsed: Partial<MappingResponseResult> | null = null;

  for (const model of candidateModels) {
    try {
      const interaction = await ai.interactions.create({
        model,
        input: promptInput,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: responseSchema,
        },
      });

      const candidateText = interaction.output_text?.trim();
      if (!candidateText) {
        lastErrorMessage = `Model ${model} tidak mengembalikan output JSON terstruktur.`;
        console.warn(`Gemini mapping empty output (${model})`);
        continue;
      }

      let parsedCandidate: Partial<MappingResponseResult>;
      try {
        parsedCandidate = JSON.parse(candidateText) as Partial<MappingResponseResult>;
      } catch {
        lastErrorMessage = `Output model ${model} bukan JSON valid.`;
        console.warn(`Gemini mapping invalid JSON (${model})`);
        continue;
      }

      parsed = parsedCandidate;
      console.log(`Gemini mapping succeeded with model: ${model}`);
      break;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat memanggil Gemini API.';
      lastErrorMessage = message;
      console.error(`Gemini mapping error (${model}):`, message);

      if (isInvalidApiKeyError(message)) {
        return {
          status: 403,
          payload: {
            error:
              'Kunci Gemini API tidak valid atau ditolak. Periksa GEMINI_API_KEY di environment.',
          },
        };
      }

      if (isRateLimitError(message)) {
        sawRateLimit = true;
        continue;
      }

      if (isTemporaryUnavailableError(message)) {
        sawUnavailable = true;
        continue;
      }

      if (isModelNotFoundError(message)) {
        continue;
      }

      return {
        status: 500,
        payload: {
          error: `Gagal memetakan kegiatan dengan Gemini AI: ${message}`,
        },
      };
    }
  }

  if (!parsed) {
    if (sawUnavailable && !sawRateLimit) {
      return {
        status: 503,
        payload: {
          error:
            'Server Gemini AI sedang sibuk sementara. Silakan coba klik lagi beberapa saat kemudian.',
        },
      };
    }

    if (sawRateLimit && sawUnavailable) {
      return {
        status: 503,
        payload: {
          error:
            'Model Gemini sedang padat atau mencapai batas kuota sementara. Silakan coba beberapa saat lagi.',
        },
      };
    }

    if (sawRateLimit) {
      return {
        status: 429,
        payload: {
          error:
            'Batas kuota Gemini API tercapai di semua model yang dicoba. Silakan coba beberapa saat lagi.',
        },
      };
    }

    return {
      status: 502,
      payload: {
        error:
          lastErrorMessage ||
          'Gemini tidak mengembalikan output JSON terstruktur. Silakan coba lagi.',
      },
    };
  }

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

  const rawJudul =
    (parsed.judul_rapi || '').trim() ||
    judul ||
    catatanMentah.split(/[.!?]/)[0].slice(0, 90);

  const cleanJudul = ensureActiveVerbLead(rawJudul);

  const cleanCapaian =
    (parsed.kalimat_capaian || '').trim() ||
    `Tersedianya hasil ${cleanJudul.charAt(0).toLowerCase()}${cleanJudul.slice(1)}`;

  const cleanAlasan =
    (parsed.alasan || '').trim() ||
    'Dipetakan berdasarkan kesesuaian kata kunci catatan aktivitas dengan Rencana Kinerja dan IKI aktif.';

  const fullRkLabel = matchedRencana.kode_rk
    ? `${matchedRencana.kode_rk} - ${matchedRencana.nama_rk}`
    : matchedRencana.nama_rk;

  return {
    status: 200,
    payload: {
      result: {
        rencana_kinerja_id: matchedRencana.id,
        rencana_kinerja_nama: matchedRencana.nama_rk,
        rk_label: fullRkLabel,
        judul_rapi: cleanJudul,
        progress: numericProgress,
        kalimat_capaian: cleanCapaian,
        alasan: cleanAlasan,
      },
    },
  };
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