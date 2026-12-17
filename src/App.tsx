import type { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  LogOut,
  Target,
  Workflow,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import DashboardTab from './components/DashboardTab';
import KegiatanFormModal from './components/KegiatanFormModal';
import KegiatanTab from './components/KegiatanTab';
import MappingAITab from './components/MappingAITab';
import RencanaTab from './components/RencanaTab';
import { isSupabaseConfigured, supabase } from './config/supabase';
import { INITIAL_BOT_STATUS } from './data/mockData';
import {
  createKegiatan,
  createRencanaKinerja,
  deleteKegiatan,
  deleteRencanaKinerja,
  fetchBotStatus,
  fetchKegiatan,
  fetchRencanaKinerja,
  refreshMockBotHeartbeat,
  updateKegiatan,
  updateRencanaKinerja,
  type SaveKegiatanInput,
  type SaveRencanaInput,
} from './services/dataService';
import type {
  BotStatus,
  Kegiatan,
  KegiatanStatus,
  RencanaKinerja,
} from './types/database';
import { PERIODE_OPTIONS } from './utils/formatters';

type TabKey = 'dashboard' | 'kegiatan' | 'mapping' | 'rencana';

const NAV_ITEMS: {
  key: TabKey;
  label: string;
  pageTitle: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    pageTitle: 'Ringkasan Kinerja',
    icon: LayoutDashboard,
  },
  {
    key: 'kegiatan',
    label: 'Kegiatan',
    pageTitle: 'Kegiatan Harian',
    icon: ClipboardList,
  },
  {
    key: 'mapping',
    label: 'Mapping AI',
    pageTitle: 'Mapping AI SKP',
    icon: Workflow,
  },
  {
    key: 'rencana',
    label: 'Rencana',
    pageTitle: 'Master Rencana SKP',
    icon: Target,
  },
];

export default function App() {
  const [authChecking, setAuthChecking] = useState<boolean>(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');

  const [botStatus, setBotStatus] = useState<BotStatus>(INITIAL_BOT_STATUS);
  const [botRefreshing, setBotRefreshing] = useState<boolean>(false);

  const [kegiatanList, setKegiatanList] = useState<Kegiatan[]>([]);
  const [rencanaList, setRencanaList] = useState<RencanaKinerja[]>([]);

  const [selectedPeriode, setSelectedPeriode] = useState<string>(
    PERIODE_OPTIONS[0].label
  );
  const [selectedBulan, setSelectedBulan] = useState<string>('ALL');
  const [kegiatanStatusFilter, setKegiatanStatusFilter] = useState<
    KegiatanStatus | 'ALL'
  >('ALL');

  const [kegiatanModalOpen, setKegiatanModalOpen] = useState<boolean>(false);
  const [editingKegiatan, setEditingKegiatan] = useState<Kegiatan | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthChecking(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession ?? null);
      }
    );

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const loadAllData = useCallback(async () => {
    if (isSupabaseConfigured && !session) return;

    setLoading(true);
    setLoadError('');
    try {
      const [bot, kegiatan, rencana] = await Promise.all([
        fetchBotStatus(),
        fetchKegiatan(),
        fetchRencanaKinerja(),
      ]);
      setBotStatus(bot);
      setKegiatanList(kegiatan);
      setRencanaList(rencana);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Gagal memuat data aplikasi.'
      );
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!authChecking && (!isSupabaseConfigured || session)) {
      void loadAllData();
    }
  }, [authChecking, session, loadAllData]);

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setKegiatanList([]);
    setRencanaList([]);
  };

  const handleRefreshBot = async () => {
    setBotRefreshing(true);
    try {
      const latest = await fetchBotStatus();
      setBotStatus(latest);
      showToast('Status bot KIPApp diperbarui.');
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Gagal menyegarkan status bot.'
      );
    } finally {
      setBotRefreshing(false);
    }
  };

  const handleSimulateBotToggle = async (online: boolean) => {
    const updated = await refreshMockBotHeartbeat(online);
    setBotStatus(updated);
    showToast(
      online
        ? 'Simulasi: Bot KIPApp terhubung kembali.'
        : 'Simulasi: Bot KIPApp disetel offline (>2 menit).'
    );
  };

  const handleSaveKegiatan = async (
    payload: SaveKegiatanInput,
    editId?: string
  ) => {
    if (editId) {
      const updated = await updateKegiatan(editId, payload);
      setKegiatanList((prev) =>
        prev.map((item) => (item.id === editId ? updated : item))
      );
      showToast('Perubahan kegiatan disimpan.');
    } else {
      const created = await createKegiatan(payload);
      setKegiatanList((prev) =>
        [created, ...prev].sort((a, b) => b.tanggal.localeCompare(a.tanggal))
      );
      showToast(
        payload.status === 'siap_kirim'
          ? 'Kegiatan divalidasi dan diantrekan ke Bot KIPApp.'
          : payload.status === 'tervalidasi'
            ? 'Kegiatan disimpan sebagai Tervalidasi.'
            : 'Draft kegiatan berhasil disimpan.'
      );
    }
  };

  const handleDeleteKegiatan = async (id: string) => {
    await deleteKegiatan(id);
    setKegiatanList((prev) => prev.filter((item) => item.id !== id));
    showToast('Kegiatan dihapus.');
  };

  const handleQueueKegiatanToBot = async (item: Kegiatan) => {
    const updated = await updateKegiatan(item.id, {
      status: 'siap_kirim',
      error_log: null,
    });
    setKegiatanList((prev) =>
      prev.map((k) => (k.id === item.id ? updated : k))
    );
    showToast('Kegiatan masuk ke antrean Siap Kirim.');
  };

  const handleCreateRencana = async (input: SaveRencanaInput) => {
    const created = await createRencanaKinerja(input);
    setRencanaList((prev) => [...prev, created]);
    showToast('Rencana Kinerja ditambahkan.');
  };

  const handleUpdateRencana = async (
    id: string,
    patch: Partial<SaveRencanaInput>
  ) => {
    const updated = await updateRencanaKinerja(id, patch);
    setRencanaList((prev) =>
      prev.map((item) => (item.id === id ? updated : item))
    );
    showToast('Rencana Kinerja diperbarui.');
  };

  const handleDeleteRencana = async (id: string) => {
    await deleteRencanaKinerja(id);
    setRencanaList((prev) => prev.filter((item) => item.id !== id));
    showToast('Rencana Kinerja dihapus.');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
        <p className="text-sm font-medium">Memeriksa sesi autentikasi...</p>
      </div>
    );
  }

  if (isSupabaseConfigured && !session) {
    return <AuthScreen />;
  }

  const activeNavMeta =
    NAV_ITEMS.find((n) => n.key === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Desktop Side Rail */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-200 bg-white">
        <div className="px-5 py-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white font-display font-bold text-sm">
              AK
            </div>
            <div>
              <span className="block font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
                Asisten KIPApp
              </span>
              <span className="block text-[11px] text-slate-500">
                {isSupabaseConfigured ? 'Supabase Terhubung' : 'Mode Data Lokal'}
              </span>
            </div>
          </div>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 ${
                    isActive ? 'text-teal-700' : 'text-slate-400'
                  }`}
                />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          {isSupabaseConfigured && session?.user?.email && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-600 truncate">
                {session.user.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          )}
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Sesi SSO KIPApp tetap berjalan di bot lokal kantor tanpa menyimpan password SSO di browser.
          </p>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-13 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white font-display font-bold text-xs">
              AK
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                <span className="md:hidden">Asisten KIPApp · </span>
                {activeNavMeta.pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
              {isSupabaseConfigured ? 'Supabase' : 'Mode Lokal'}
            </span>
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Keluar dari akun"
                className="md:hidden min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            )}
          </div>
        </header>

        {/* Toast Notification */}
        {toastMessage && (
          <div
            role="status"
            className="fixed top-16 right-4 left-4 sm:left-auto sm:w-80 z-50 flex items-center gap-2.5 rounded-xl border border-teal-200 bg-white px-4 py-3 shadow-lg text-xs sm:text-sm font-medium text-slate-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-24 md:pb-8">
          {loadError && (
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm text-rose-800">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1">
                <p className="font-medium">{loadError}</p>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
              <p className="text-sm font-medium">Memuat data Asisten KIPApp...</p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardTab
                  botStatus={botStatus}
                  botRefreshing={botRefreshing}
                  onRefreshBot={handleRefreshBot}
                  onSimulateBotToggle={
                    !isSupabaseConfigured ? handleSimulateBotToggle : undefined
                  }
                  isMockMode={!isSupabaseConfigured}
                  kegiatanList={kegiatanList}
                  selectedPeriode={selectedPeriode}
                  onSelectPeriode={setSelectedPeriode}
                  selectedBulan={selectedBulan}
                  onSelectBulan={setSelectedBulan}
                  onOpenKegiatanByStatus={(status) => {
                    setKegiatanStatusFilter(status);
                    setActiveTab('kegiatan');
                  }}
                  onOpenNewKegiatan={() => {
                    setEditingKegiatan(null);
                    setKegiatanModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'kegiatan' && (
                <KegiatanTab
                  kegiatanList={kegiatanList}
                  statusFilter={kegiatanStatusFilter}
                  onStatusFilterChange={setKegiatanStatusFilter}
                  onAddNew={() => {
                    setEditingKegiatan(null);
                    setKegiatanModalOpen(true);
                  }}
                  onEdit={(item) => {
                    setEditingKegiatan(item);
                    setKegiatanModalOpen(true);
                  }}
                  onDelete={handleDeleteKegiatan}
                  onQueueToBot={handleQueueKegiatanToBot}
                />
              )}

              {activeTab === 'mapping' && (
                <MappingAITab
                  rencanaList={rencanaList}
                  onSaveValidated={(payload) => handleSaveKegiatan(payload)}
                  onGoToKegiatan={() => {
                    setKegiatanStatusFilter('tervalidasi');
                    setActiveTab('kegiatan');
                  }}
                  onGoToRencana={() => setActiveTab('rencana')}
                />
              )}

              {activeTab === 'rencana' && (
                <RencanaTab
                  rencanaList={rencanaList}
                  onCreate={handleCreateRencana}
                  onUpdate={handleUpdateRencana}
                  onDelete={handleDeleteRencana}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation (4 Tabs) */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 transition-colors cursor-pointer ${
                  isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    isActive ? 'text-teal-600 stroke-[2.3]' : 'stroke-[1.9]'
                  }`}
                />
                <span
                  className={`text-[11px] leading-none whitespace-nowrap ${
                    isActive ? 'font-semibold text-teal-700' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal Tambah & Edit Kegiatan */}
      <KegiatanFormModal
        isOpen={kegiatanModalOpen}
        initialKegiatan={editingKegiatan}
        rencanaList={rencanaList}
        defaultPeriodeLabel={selectedPeriode}
        onClose={() => {
          setKegiatanModalOpen(false);
          setEditingKegiatan(null);
        }}
        onSave={handleSaveKegiatan}
      />
    </div>
  );
}
