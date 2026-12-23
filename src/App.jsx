import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Video,
  Plus,
  LogOut,
  Store,
  Pencil,
  Trash2,
  CalendarDays,
  Upload,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Smartphone,
} from 'lucide-react';
import { supabase, isSupabaseConfigured, STORAGE_BUCKET } from './lib/supabase';
import { toDateKey, formatFullDateId } from './lib/format';
import { generateVideoThumbnail } from './lib/thumbnail';
import SetupRequired from './components/SetupRequired';
import AuthScreen from './components/AuthScreen';
import StorageBar from './components/StorageBar';
import AccountModal from './components/AccountModal';
import CalendarGrid from './components/CalendarGrid';
import VideoUploadModal from './components/VideoUploadModal';
import VideoCard from './components/VideoCard';
import VideoDetailModal from './components/VideoDetailModal';

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [accounts, setAccounts] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [selectedAccountId, setSelectedAccountId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'posted'
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [activeVideoId, setActiveVideoId] = useState(null);
  const [cleaningOld, setCleaningOld] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    function handleBeforeInstallPrompt(e) {
      e.preventDefault();
      setInstallPrompt(e);
    }
    function handleAppInstalled() {
      setInstallPrompt(null);
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  async function handleInstallApp() {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchData = useCallback(async () => {
    if (!session?.user) return;
    setLoadingData(true);
    try {
      const [accRes, vidRes] = await Promise.all([
        supabase
          .from('shopee_accounts')
          .select('*')
          .order('created_at', { ascending: true }),
        supabase
          .from('scheduled_videos')
          .select('*')
          .order('created_at', { ascending: true }),
      ]);

      if (accRes.error) throw accRes.error;
      if (vidRes.error) throw vidRes.error;

      setAccounts(accRes.data || []);
      setVideos(vidRes.data || []);
    } catch (err) {
      console.error('Error fetching data:', err);
      alert('Gagal mengambil data dari Supabase: ' + err.message);
    } finally {
      setLoadingData(false);
    }
  }, [session?.user]);

  useEffect(() => {
    if (session?.user) {
      fetchData();
    } else {
      setAccounts([]);
      setVideos([]);
    }
  }, [session?.user, fetchData]);

  // Peta akun untuk lookup cepat
  const accountMap = useMemo(() => {
    const map = {};
    for (const acc of accounts) {
      map[acc.id] = acc;
    }
    return map;
  }, [accounts]);

  // Filter video berdasarkan akun yang dipilih
  const filteredVideos = useMemo(() => {
    if (selectedAccountId === 'all') return videos;
    return videos.filter((v) => v.account_id === selectedAccountId);
  }, [videos, selectedAccountId]);

  // Ringkasan video per tanggal untuk kalender
  const videosByDate = useMemo(() => {
    const map = {};
    for (const v of filteredVideos) {
      if (!map[v.scheduled_date]) {
        map[v.scheduled_date] = { pending: 0, posted: 0 };
      }
      if (v.status === 'posted') {
        map[v.scheduled_date].posted += 1;
      } else {
        map[v.scheduled_date].pending += 1;
      }
    }
    return map;
  }, [filteredVideos]);

  // Daftar video pada tanggal yang diklik
  const videosOnSelectedDate = useMemo(() => {
    return filteredVideos.filter((v) => v.scheduled_date === selectedDateKey);
  }, [filteredVideos, selectedDateKey]);

  const dailyCounts = useMemo(() => {
    let pending = 0;
    let posted = 0;
    for (const v of videosOnSelectedDate) {
      if (v.status === 'posted') posted += 1;
      else pending += 1;
    }
    return { total: videosOnSelectedDate.length, pending, posted };
  }, [videosOnSelectedDate]);

  const visibleVideosOnDate = useMemo(() => {
    if (statusFilter === 'pending') {
      return videosOnSelectedDate.filter((v) => v.status !== 'posted');
    }
    if (statusFilter === 'posted') {
      return videosOnSelectedDate.filter((v) => v.status === 'posted');
    }
    // Di mode 'all', tampilkan yang belum diposting di atas agar gampang dikerjakan
    return [...videosOnSelectedDate].sort((a, b) => {
      if (a.status === b.status) return 0;
      return a.status === 'pending' ? -1 : 1;
    });
  }, [videosOnSelectedDate, statusFilter]);

  // Statistik storage (dari seluruh akun milik user)
  const storageStats = useMemo(() => {
    const todayKey = toDateKey(new Date());
    let totalBytes = 0;
    let activeFileCount = 0;
    const cleanableVideos = [];

    for (const v of videos) {
      if (v.video_path) {
        activeFileCount += 1;
        totalBytes += Number(v.file_size || 0);
        if (v.status === 'posted' || v.scheduled_date < todayKey) {
          cleanableVideos.push(v);
        }
      }
    }
    return { totalBytes, activeFileCount, cleanableVideos };
  }, [videos]);

  // CRUD Akun Shopee
  async function handleSaveAccount({ id, name, username, color }) {
    if (id) {
      const { data, error } = await supabase
        .from('shopee_accounts')
        .update({ name, username, color })
        .eq('id', id)
        .select()
        .single();
      if (error) {
        alert('Gagal mengubah akun: ' + error.message);
        return;
      }
      setAccounts((prev) => prev.map((a) => (a.id === id ? data : a)));
    } else {
      const { data, error } = await supabase
        .from('shopee_accounts')
        .insert({
          user_id: session.user.id,
          name,
          username,
          color,
        })
        .select()
        .single();
      if (error) {
        alert('Gagal menambah akun: ' + error.message);
        return;
      }
      setAccounts((prev) => [...prev, data]);
      setSelectedAccountId(data.id);
    }
  }

  async function handleDeleteAccount(acc) {
    const relatedVideos = videos.filter((v) => v.account_id === acc.id);
    const confirmMsg =
      relatedVideos.length > 0
        ? `Hapus akun "${acc.name}" beserta ${relatedVideos.length} jadwal & file videonya?`
        : `Hapus akun "${acc.name}"?`;

    if (!window.confirm(confirmMsg)) return;

    // Hapus semua file video terkait dari Supabase Storage terlebih dahulu
    const pathsToDelete = relatedVideos.map((v) => v.video_path).filter(Boolean);
    if (pathsToDelete.length > 0) {
      await supabase.storage.from(STORAGE_BUCKET).remove(pathsToDelete);
    }

    const { error } = await supabase.from('shopee_accounts').delete().eq('id', acc.id);
    if (error) {
      alert('Gagal menghapus akun: ' + error.message);
      return;
    }

    setAccounts((prev) => prev.filter((a) => a.id !== acc.id));
    setVideos((prev) => prev.filter((v) => v.account_id !== acc.id));
    if (selectedAccountId === acc.id) {
      setSelectedAccountId('all');
    }
  }

  // Upload 1 atau banyak video ke Supabase Storage + Simpan ke DB
  async function handleUploadBatch(
    { accountId, scheduledDate, caption, productLink, items },
    onProgress
  ) {
    const uploadedRecords = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      onProgress?.(i + 1, items.length);

      const safeName = item.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${session.user.id}/${Date.now()}_${i}_${safeName}`;
      const thumb = item.thumbnailData || (await generateVideoThumbnail(item.file));

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, item.file, {
          cacheControl: '3600',
          upsert: false,
          contentType: item.file.type,
        });

      if (uploadError) throw uploadError;

      const { data, error: insertError } = await supabase
        .from('scheduled_videos')
        .insert({
          user_id: session.user.id,
          account_id: accountId,
          scheduled_date: scheduledDate,
          title: item.title,
          caption,
          product_link: productLink,
          video_path: storagePath,
          file_name: item.file.name,
          file_size: item.file.size,
          thumbnail_data: thumb || null,
          status: 'pending',
        })
        .select()
        .single();

      if (insertError) {
        await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
        throw insertError;
      }

      uploadedRecords.push(data);
    }

    setVideos((prev) => [...prev, ...uploadedRecords]);
    setSelectedDateKey(scheduledDate);
  }

  // Tandai sudah diposting & langsung hapus file video dari Storage
  async function handleMarkPostedAndDeleteFile(video) {
    if (video.video_path) {
      const { error: removeErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([video.video_path]);
      if (removeErr) {
        alert('Gagal menghapus file dari storage: ' + removeErr.message);
        return;
      }
    }

    const { data, error } = await supabase
      .from('scheduled_videos')
      .update({
        status: 'posted',
        video_path: null,
        file_size: 0,
        posted_at: new Date().toISOString(),
      })
      .eq('id', video.id)
      .select()
      .single();

    if (error) {
      alert('Gagal memperbarui status: ' + error.message);
      return;
    }
    setVideos((prev) => prev.map((v) => (v.id === video.id ? data : v)));
  }

  // Tandai sudah diposting tanpa hapus file
  async function handleMarkPostedKeepFile(video) {
    const { data, error } = await supabase
      .from('scheduled_videos')
      .update({
        status: 'posted',
        posted_at: new Date().toISOString(),
      })
      .eq('id', video.id)
      .select()
      .single();

    if (error) {
      alert('Gagal memperbarui status: ' + error.message);
      return;
    }
    setVideos((prev) => prev.map((v) => (v.id === video.id ? data : v)));
  }

  const activeVideo = useMemo(
    () => videos.find((v) => v.id === activeVideoId) || null,
    [videos, activeVideoId]
  );

  // Hapus file video saja (riwayat tetap ada)
  async function handleDeleteFileOnly(video) {
    if (!video.video_path) return;
    const { error: removeErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([video.video_path]);
    if (removeErr) {
      alert('Gagal menghapus file: ' + removeErr.message);
      return;
    }

    const { data, error } = await supabase
      .from('scheduled_videos')
      .update({ video_path: null, file_size: 0 })
      .eq('id', video.id)
      .select()
      .single();

    if (error) {
      alert('Gagal memperbarui database: ' + error.message);
      return;
    }
    setVideos((prev) => prev.map((v) => (v.id === video.id ? data : v)));
  }

  // Update judul / caption / link produk dari halaman detail
  async function handleUpdateVideoDetails(videoId, fields) {
    const { data, error } = await supabase
      .from('scheduled_videos')
      .update(fields)
      .eq('id', videoId)
      .select()
      .single();

    if (error) {
      alert('Gagal menyimpan perubahan: ' + error.message);
      return;
    }
    setVideos((prev) => prev.map((v) => (v.id === videoId ? data : v)));
  }

  // Hapus jadwal & file permanen
  async function handleDeleteRecord(video) {
    if (video.video_path) {
      await supabase.storage.from(STORAGE_BUCKET).remove([video.video_path]);
    }
    const { error } = await supabase.from('scheduled_videos').delete().eq('id', video.id);
    if (error) {
      alert('Gagal menghapus jadwal: ' + error.message);
      return;
    }
    setVideos((prev) => prev.filter((v) => v.id !== video.id));
  }

  // Bersihkan massal semua file video yang sudah diposting / tanggalnya sudah lewat
  async function handleCleanupOldFiles() {
    const targets = storageStats.cleanableVideos;
    if (targets.length === 0) return;

    const ok = window.confirm(
      `Hapus ${targets.length} file video yang sudah diposting / sudah lewat tanggal dari Supabase Storage? (Riwayat jadwal di kalender tetap disimpan)`
    );
    if (!ok) return;

    setCleaningOld(true);
    try {
      const paths = targets.map((v) => v.video_path).filter(Boolean);
      if (paths.length > 0) {
        const { error: rmErr } = await supabase.storage.from(STORAGE_BUCKET).remove(paths);
        if (rmErr) throw rmErr;
      }

      const ids = targets.map((v) => v.id);
      const { error: updErr } = await supabase
        .from('scheduled_videos')
        .update({ video_path: null, file_size: 0 })
        .in('id', ids);
      if (updErr) throw updErr;

      setVideos((prev) =>
        prev.map((v) => (ids.includes(v.id) ? { ...v, video_path: null, file_size: 0 } : v))
      );
    } catch (err) {
      alert('Gagal membersihkan file lama: ' + err.message);
    } finally {
      setCleaningOld(false);
    }
  }

  function handleChangeMonth(delta) {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  function handleGoToday() {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDateKey(toDateKey(now));
  }

  if (!isSupabaseConfigured) {
    return <SetupRequired />;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-7 h-7 animate-spin text-[#ee4d2d]" />
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon-192.png"
              alt="Shopee Video Vault"
              className="w-9 h-9 rounded-xl shadow-sm object-cover"
            />
            <div>
              <h1 className="text-base font-extrabold text-slate-900 leading-tight">
                Shopee Video Vault
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                {session.user.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-orange-50 text-[#ee4d2d] hover:bg-orange-100 border border-orange-200 transition cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                Install App
              </button>
            )}
            <button
              type="button"
              onClick={fetchData}
              disabled={loadingData}
              title="Muat ulang data"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 py-5 space-y-5 flex-1">
        {/* Bar Pilihan Akun Shopee */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Store className="w-4 h-4 text-[#ee4d2d]" />
              <span>Akun Shopee</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingAccount(null);
                setAccountModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#ee4d2d] text-xs font-bold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Akun
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedAccountId('all')}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                selectedAccountId === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Semua Akun ({accounts.length})
            </button>

            {accounts.map((acc) => {
              const active = selectedAccountId === acc.id;
              return (
                <div
                  key={acc.id}
                  className={`shrink-0 inline-flex items-center rounded-xl border transition ${
                    active
                      ? 'bg-orange-50/70 border-[#ee4d2d] shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedAccountId(acc.id)}
                    className="px-3 py-2 flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: acc.color || '#ee4d2d' }}
                    />
                    <span>{acc.name}</span>
                    {acc.username && (
                      <span className="text-[11px] font-normal text-slate-400">
                        @{acc.username}
                      </span>
                    )}
                  </button>

                  {active && (
                    <div className="flex items-center pr-1.5 border-l border-orange-200/80 pl-1 gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAccount(acc);
                          setAccountModalOpen(true);
                        }}
                        title="Edit akun"
                        className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAccount(acc)}
                        title="Hapus akun"
                        className="p-1 rounded-md text-slate-500 hover:text-red-600 hover:bg-white cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {accounts.length === 0 && (
              <p className="text-xs text-slate-400 italic px-2">
                Belum ada akun Shopee. Klik &ldquo;+ Tambah Akun&rdquo; untuk memulai.
              </p>
            )}
          </div>
        </section>

        {/* Konten Utama: Kalender (Kiri) + Daftar Video Tanggal Terpilih (Kanan) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 space-y-4">
            <CalendarGrid
              currentMonth={currentMonth}
              selectedDateKey={selectedDateKey}
              onSelectDate={setSelectedDateKey}
              onChangeMonth={handleChangeMonth}
              onGoToday={handleGoToday}
              videosByDate={videosByDate}
            />

            <StorageBar
              totalBytes={storageStats.totalBytes}
              activeFileCount={storageStats.activeFileCount}
              cleanableCount={storageStats.cleanableVideos.length}
              cleaning={cleaningOld}
              onCleanupOldFiles={handleCleanupOldFiles}
            />
          </div>

          <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#ee4d2d]">
                  <CalendarDays className="w-3.5 h-3.5" />
                  Jadwal Posting
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
                  {formatFullDateId(selectedDateKey)}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (accounts.length === 0) {
                    setEditingAccount(null);
                    setAccountModalOpen(true);
                  } else {
                    setUploadModalOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ee4d2d] hover:bg-[#d73d1f] text-white text-xs font-bold shadow-sm shadow-orange-200 transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Video
              </button>
            </div>

            {/* Bar Progress & Filter Harian */}
            {dailyCounts.total > 0 && (
              <div className="px-4 sm:px-5 py-3 bg-slate-50/80 border-b border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-700">
                    Progress: {dailyCounts.posted} / {dailyCounts.total} Diposting
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Klik cover untuk detail & download
                  </span>
                </div>

                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                    style={{
                      width: `${(dailyCounts.posted / dailyCounts.total) * 100}%`,
                    }}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  {[
                    { key: 'all', label: `Semua (${dailyCounts.total})` },
                    { key: 'pending', label: `Belum (${dailyCounts.pending})` },
                    { key: 'posted', label: `Sudah (${dailyCounts.posted})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        statusFilter === tab.key
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="p-3 sm:p-4 space-y-2">
              {loadingData && videos.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#ee4d2d]" />
                  <p className="text-xs">Memuat jadwal video...</p>
                </div>
              ) : videosOnSelectedDate.length === 0 ? (
                <div className="py-12 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-3">
                    <Video className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-800">
                    Belum ada video di tanggal ini
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                    {accounts.length === 0
                      ? 'Tambahkan minimal satu akun Shopee terlebih dahulu, lalu unggah video Anda.'
                      : 'Klik tombol "Upload Video" untuk menyimpan 1 atau banyak video sekaligus.'}
                  </p>
                </div>
              ) : visibleVideosOnDate.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-800">
                    {statusFilter === 'pending'
                      ? 'Semua video hari ini sudah diposting!'
                      : 'Belum ada video yang ditandai diposting.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {visibleVideosOnDate.map((video, idx) => (
                    <VideoCard
                      key={video.id}
                      index={idx + 1}
                      video={video}
                      account={accountMap[video.account_id]}
                      showAccountBadge={selectedAccountId === 'all'}
                      onSelect={(v) => setActiveVideoId(v.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Modals */}
      <AccountModal
        open={accountModalOpen}
        initialAccount={editingAccount}
        onClose={() => setAccountModalOpen(false)}
        onSave={handleSaveAccount}
      />

      <VideoUploadModal
        open={uploadModalOpen}
        accounts={accounts}
        defaultAccountId={selectedAccountId}
        defaultDateKey={selectedDateKey}
        onClose={() => setUploadModalOpen(false)}
        onUploadBatch={handleUploadBatch}
      />

      <VideoDetailModal
        video={activeVideo}
        account={activeVideo ? accountMap[activeVideo.account_id] : null}
        onClose={() => setActiveVideoId(null)}
        onUpdateDetails={handleUpdateVideoDetails}
        onMarkPostedAndDeleteFile={handleMarkPostedAndDeleteFile}
        onMarkPostedKeepFile={handleMarkPostedKeepFile}
        onDeleteFileOnly={handleDeleteFileOnly}
        onDeleteRecord={handleDeleteRecord}
      />
    </div>
  );
}
