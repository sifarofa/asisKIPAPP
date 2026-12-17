export type KegiatanStatus =
  | 'draft'
  | 'tervalidasi'
  | 'siap_kirim'
  | 'diproses'
  | 'terkirim'
  | 'gagal';

export type LampiranFile = {
  id: string;
  name: string;
  size: number;
  mime_type: string;
  storage_path?: string | null;
  preview_url?: string | null;
  uploaded_at: string;
};

export type RencanaKinerja = {
  id: string;
  kode_rk: string;
  tahun: number;
  triwulan: number;
  periode_label: string;
  nama_rk: string;
  indikator_kinerja: string;
  active: boolean;
  created_at?: string;
  updated_at?: string;
};

export type Kegiatan = {
  id: string;
  tanggal: string; // YYYY-MM-DD
  tanggal_selesai: string | null; // nullable YYYY-MM-DD
  jam_mulai: string | null; // nullable HH:MM
  jam_selesai: string | null; // nullable HH:MM
  tahun: number;
  triwulan: number;
  judul: string;
  catatan_mentah: string;
  rk_id: string | null;
  nama_rk_snapshot: string | null;
  progress: number; // 0-100, default 100
  kalimat_capaian: string;
  ai_reason: string | null;
  link_data_dukung: string | null;
  bukti_files: LampiranFile[];
  drive_synced: boolean;
  masuk_capaian_skp: boolean;
  kirim_langsung: boolean;
  status: KegiatanStatus;
  kipapp_synced_at: string | null;
  kipapp_entry_ref: string | null;
  error_log: string | null;
  retry_count: number;
  created_at?: string;
  updated_at?: string;
};

export type BotStatus = {
  id: string; // 'main'
  bot_name: string;
  server_url: string | null;
  sso_active: boolean;
  network_ok: boolean;
  current_task: string | null;
  last_heartbeat: string;
};

export type GeminiMappingResult = {
  rencana_kinerja_id: string;
  rencana_kinerja_nama: string;
  rk_label: string;
  judul_rapi: string;
  progress: number;
  kalimat_capaian: string;
  alasan: string;
};

export type Database = {
  public: {
    Tables: {
      rencana_kinerja: {
        Row: RencanaKinerja;
        Insert: Omit<RencanaKinerja, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Omit<RencanaKinerja, 'id'>>;
        Relationships: [];
      };
      kegiatan: {
        Row: Kegiatan;
        Insert: Omit<Kegiatan, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Omit<Kegiatan, 'id'>>;
        Relationships: [];
      };
      bot_status: {
        Row: BotStatus;
        Insert: BotStatus;
        Update: Partial<BotStatus>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
