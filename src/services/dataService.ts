import { isSupabaseConfigured, supabase } from '../config/supabase';
import {
  INITIAL_BOT_STATUS,
  INITIAL_KEGIATAN,
  INITIAL_RENCANA_KINERJA,
} from '../data/mockData';
import type {
  BotStatus,
  Kegiatan,
  LampiranFile,
  RencanaKinerja,
} from '../types/database';

const STORAGE_KEYS = {
  BOT_STATUS: 'asisten_kipapp_bot_status_v2',
  RENCANA: 'asisten_kipapp_rencana_v2',
  KEGIATAN: 'asisten_kipapp_kegiatan_v2',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ==========================================
// BOT STATUS
// ==========================================

export async function fetchBotStatus(): Promise<BotStatus> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('bot_status')
      .select('*')
      .eq('id', 'main')
      .maybeSingle();

    if (error) {
      throw new Error(`Gagal membaca status bot dari Supabase: ${error.message}`);
    }

    if (data) {
      return data;
    }
  }

  return readStorage<BotStatus>(STORAGE_KEYS.BOT_STATUS, INITIAL_BOT_STATUS);
}

export async function refreshMockBotHeartbeat(online: boolean): Promise<BotStatus> {
  const current = await fetchBotStatus();
  const updated: BotStatus = {
    ...current,
    id: 'main',
    last_heartbeat: online
      ? new Date().toISOString()
      : new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    sso_active: online,
    network_ok: online,
  };

  if (!isSupabaseConfigured) {
    writeStorage(STORAGE_KEYS.BOT_STATUS, updated);
  }
  return updated;
}

// ==========================================
// RENCANA KINERJA
// ==========================================

export async function fetchRencanaKinerja(): Promise<RencanaKinerja[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('rencana_kinerja')
      .select('*')
      .order('tahun', { ascending: false })
      .order('triwulan', { ascending: false })
      .order('kode_rk', { ascending: true });

    if (error) {
      throw new Error(`Gagal memuat Rencana Kinerja: ${error.message}`);
    }

    return data ?? [];
  }

  return readStorage<RencanaKinerja[]>(
    STORAGE_KEYS.RENCANA,
    INITIAL_RENCANA_KINERJA
  );
}

export type SaveRencanaInput = {
  kode_rk: string;
  tahun: number;
  triwulan: number;
  periode_label: string;
  nama_rk: string;
  indikator_kinerja: string;
  active: boolean;
};

export async function createRencanaKinerja(
  input: SaveRencanaInput
): Promise<RencanaKinerja> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('rencana_kinerja')
      .insert(input)
      .select()
      .single();

    if (error) {
      throw new Error(`Gagal menambah Rencana Kinerja: ${error.message}`);
    }
    return data;
  }

  const list = readStorage<RencanaKinerja[]>(
    STORAGE_KEYS.RENCANA,
    INITIAL_RENCANA_KINERJA
  );
  const created: RencanaKinerja = {
    id: generateUuid(),
    ...input,
  };
  const next = [...list, created];
  writeStorage(STORAGE_KEYS.RENCANA, next);
  return created;
}

export async function updateRencanaKinerja(
  id: string,
  patch: Partial<SaveRencanaInput>
): Promise<RencanaKinerja> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('rencana_kinerja')
      .update(patch)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Gagal memperbarui Rencana Kinerja: ${error.message}`);
    }
    return data;
  }

  const list = readStorage<RencanaKinerja[]>(
    STORAGE_KEYS.RENCANA,
    INITIAL_RENCANA_KINERJA
  );
  let updatedItem: RencanaKinerja | null = null;
  const next = list.map((item) => {
    if (item.id === id) {
      updatedItem = { ...item, ...patch };
      return updatedItem;
    }
    return item;
  });

  if (!updatedItem) {
    throw new Error('Rencana Kinerja tidak ditemukan.');
  }

  writeStorage(STORAGE_KEYS.RENCANA, next);
  return updatedItem;
}

export async function deleteRencanaKinerja(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('rencana_kinerja')
      .delete()
      .eq('id', id);
    if (error) {
      throw new Error(`Gagal menghapus Rencana Kinerja: ${error.message}`);
    }
    return;
  }

  const list = readStorage<RencanaKinerja[]>(
    STORAGE_KEYS.RENCANA,
    INITIAL_RENCANA_KINERJA
  );
  writeStorage(
    STORAGE_KEYS.RENCANA,
    list.filter((item) => item.id !== id)
  );
}

// ==========================================
// KEGIATAN
// ==========================================

export async function fetchKegiatan(): Promise<Kegiatan[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('kegiatan')
      .select('*')
      .order('tanggal', { ascending: false });

    if (error) {
      throw new Error(`Gagal memuat daftar kegiatan: ${error.message}`);
    }
    return (data ?? []).map((row) => ({
      ...row,
      bukti_files: Array.isArray(row.bukti_files) ? row.bukti_files : [],
      progress: typeof row.progress === 'number' ? row.progress : 100,
      masuk_capaian_skp:
        typeof row.masuk_capaian_skp === 'boolean' ? row.masuk_capaian_skp : true,
      kirim_langsung:
        typeof row.kirim_langsung === 'boolean' ? row.kirim_langsung : false,
      retry_count: typeof row.retry_count === 'number' ? row.retry_count : 0,
    }));
  }

  const items = readStorage<Kegiatan[]>(STORAGE_KEYS.KEGIATAN, INITIAL_KEGIATAN);
  return [...items].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

export type SaveKegiatanInput = Omit<
  Kegiatan,
  'id' | 'created_at' | 'updated_at'
>;

export async function createKegiatan(input: SaveKegiatanInput): Promise<Kegiatan> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('kegiatan')
      .insert(input)
      .select()
      .single();

    if (error) {
      throw new Error(`Gagal menyimpan kegiatan: ${error.message}`);
    }
    return {
      ...data,
      bukti_files: Array.isArray(data.bukti_files) ? data.bukti_files : [],
    };
  }

  const list = readStorage<Kegiatan[]>(STORAGE_KEYS.KEGIATAN, INITIAL_KEGIATAN);
  const created: Kegiatan = {
    id: generateUuid(),
    ...input,
  };
  const next = [created, ...list];
  writeStorage(STORAGE_KEYS.KEGIATAN, next);
  return created;
}

export async function updateKegiatan(
  id: string,
  patch: Partial<SaveKegiatanInput>
): Promise<Kegiatan> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('kegiatan')
      .update(patch)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Gagal memperbarui kegiatan: ${error.message}`);
    }
    return {
      ...data,
      bukti_files: Array.isArray(data.bukti_files) ? data.bukti_files : [],
    };
  }

  const list = readStorage<Kegiatan[]>(STORAGE_KEYS.KEGIATAN, INITIAL_KEGIATAN);
  let updatedItem: Kegiatan | null = null;
  const next = list.map((item) => {
    if (item.id === id) {
      updatedItem = { ...item, ...patch };
      return updatedItem;
    }
    return item;
  });

  if (!updatedItem) {
    throw new Error('Kegiatan tidak ditemukan.');
  }

  writeStorage(STORAGE_KEYS.KEGIATAN, next);
  return updatedItem;
}

export async function deleteKegiatan(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('kegiatan').delete().eq('id', id);
    if (error) {
      throw new Error(`Gagal menghapus kegiatan: ${error.message}`);
    }
    return;
  }

  const list = readStorage<Kegiatan[]>(STORAGE_KEYS.KEGIATAN, INITIAL_KEGIATAN);
  writeStorage(
    STORAGE_KEYS.KEGIATAN,
    list.filter((item) => item.id !== id)
  );
}

export function buildLampiranFromFiles(files: FileList | File[]): LampiranFile[] {
  const arr = Array.from(files);
  const now = new Date().toISOString();
  return arr.map((file) => ({
    id: generateUuid(),
    name: file.name,
    size: file.size,
    mime_type: file.type || 'application/octet-stream',
    preview_url: null,
    uploaded_at: now,
  }));
}
