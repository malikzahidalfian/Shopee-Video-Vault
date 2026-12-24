import { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Play,
  Download,
  Share2,
  Copy,
  Check,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Loader2,
  FileCheck2,
  ShoppingBag,
  Sparkles,
  Film,
  Pencil,
  Save,
  ArrowRightLeft,
  Image as ImageIcon,
  Link2,
} from 'lucide-react';
import { supabase, STORAGE_BUCKET } from '../lib/supabase';
import { formatBytes, formatFullDateId } from '../lib/format';
import { processCoverImage, downloadCoverImage } from '../lib/thumbnail';
import { useBackButton } from '../lib/useBackButton';

export default function VideoDetailModal({
  video,
  account,
  accounts = [],
  isOperatorMode = false,
  onClose,
  onUpdateDetails,
  onMarkPostedAndDeleteFile,
  onMarkPostedKeepFile,
  onDeleteFileOnly,
  onDeleteRecord,
}) {
  const [signedUrl, setSignedUrl] = useState('');
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [editingMeta, setEditingMeta] = useState(false);
  const [movingAccount, setMovingAccount] = useState(false);
  const [targetAccountId, setTargetAccountId] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editProductLink, setEditProductLink] = useState('');
  const [editCoverData, setEditCoverData] = useState(null);
  const editCoverInputRef = useRef(null);

  useBackButton(Boolean(video), onClose);

  useEffect(() => {
    setSignedUrl('');
    setEditingMeta(false);
    setMovingAccount(false);
    if (video) {
      setEditTitle(video.title || '');
      setEditCaption(video.caption || '');
      setEditProductLink(video.product_link || '');
      setEditCoverData(video.thumbnail_data || null);
      setTargetAccountId(video.account_id || '');
      setTargetDate(video.scheduled_date || '');
    }
  }, [video?.id, video?.account_id, video?.scheduled_date, video?.thumbnail_data]);

  if (!video) return null;

  const hasFile = Boolean(video.video_path);
  const isPosted = video.status === 'posted';
  const canWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  async function ensureSignedUrl() {
    if (signedUrl) return signedUrl;
    setLoadingUrl(true);
    try {
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(video.video_path, 3600);
      if (error) throw error;
      setSignedUrl(data.signedUrl);
      return data.signedUrl;
    } finally {
      setLoadingUrl(false);
    }
  }

  async function handlePlayPreview() {
    if (!hasFile) return;
    try {
      await ensureSignedUrl();
    } catch (err) {
      alert('Gagal memuat video: ' + err.message);
    }
  }

  async function handleDownload() {
    setDownloading(true);
    try {
      const fileName = video.file_name || `${video.title}.mp4`;
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(video.video_path, 300, { download: fileName });
      if (error) throw error;

      if (video.caption && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(video.caption).catch(() => {});
        setCopiedField('download-caption');
        setTimeout(() => setCopiedField(''), 2500);
      }

      const link = document.createElement('a');
      link.href = data.signedUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert('Gagal mengunduh video: ' + err.message);
    } finally {
      setDownloading(false);
    }
  }

  async function handleShareMobile() {
    setSharing(true);
    try {
      const url = await ensureSignedUrl();
      const response = await fetch(url);
      const blob = await response.blob();
      const fileName = video.file_name || `${video.title}.mp4`;
      const file = new File([blob], fileName, { type: blob.type || 'video/mp4' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        if (video.caption && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(video.caption).catch(() => {});
        }
        await navigator.share({
          files: [file],
          title: video.title,
          text: video.caption || '',
        });
      } else {
        await handleDownload();
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        alert('Browser ini belum mendukung Share video langsung. Silakan pakai tombol Download.');
      }
    } finally {
      setSharing(false);
    }
  }

  function handleOpenShopee() {
    // Mencoba buka aplikasi Shopee di HP, fallback ke web Shopee
    window.location.href = 'shopeeid://';
    setTimeout(() => {
      window.open('https://shopee.co.id', '_blank', 'noopener,noreferrer');
    }, 900);
  }

  async function handleCopy(text, fieldName) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(''), 2000);
    } catch {
      alert('Gagal menyalin teks.');
    }
  }

  async function runAction(actionName, fn, closeAfter = false) {
    setBusyAction(actionName);
    try {
      await fn();
      if (actionName === 'post-delete' || actionName === 'delete-file') {
        setSignedUrl('');
      }
      if (closeAfter) {
        onClose();
      }
    } finally {
      setBusyAction('');
    }
  }

  async function handleEditCoverFile(selectedImage) {
    if (!selectedImage || !selectedImage.type.startsWith('image/')) return;
    try {
      const processed = await processCoverImage(selectedImage);
      setEditCoverData(processed);
    } catch (err) {
      alert(err.message || 'Gagal memproses gambar cover.');
    }
  }

  async function handleSaveMeta(e) {
    e.preventDefault();
    if (!editTitle.trim()) return;
    setBusyAction('save-meta');
    try {
      await onUpdateDetails(video.id, {
        title: editTitle.trim(),
        caption: editCaption.trim(),
        product_link: editProductLink.trim(),
        thumbnail_data: editCoverData || null,
      });
      setEditingMeta(false);
    } finally {
      setBusyAction('');
    }
  }

  async function handleMoveAccount(e) {
    e.preventDefault();
    if (!targetAccountId) return;
    if (targetAccountId === video.account_id && targetDate === video.scheduled_date) {
      setMovingAccount(false);
      return;
    }
    setBusyAction('move-account');
    try {
      await onUpdateDetails(video.id, {
        account_id: targetAccountId,
        scheduled_date: targetDate || video.scheduled_date,
      });
      setMovingAccount(false);
      setCopiedField('moved');
      setTimeout(() => setCopiedField(''), 2500);
    } finally {
      setBusyAction('');
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 sm:bg-slate-900/60 sm:backdrop-blur-xs flex items-center justify-center sm:p-4">
      <div className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-xl bg-white sm:rounded-2xl sm:shadow-2xl sm:border sm:border-slate-200 flex flex-col overflow-hidden">
        {/* Header Halaman Detail */}
        <div className="sticky top-0 z-10 px-4 py-3.5 bg-white border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 -ml-1.5 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>

          <div className="flex items-center gap-1.5">
            {account && (
              <span
                className="px-2.5 py-1 rounded-full text-[11px] font-bold text-white"
                style={{ backgroundColor: account.color || '#ee4d2d' }}
              >
                {account.name}
              </span>
            )}
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                isPosted ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isPosted ? '✓ Diposting' : 'Belum Diposting'}
            </span>
          </div>
        </div>

        {/* Konten Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Preview Video / Cover Besar */}
          <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 relative">
            {signedUrl ? (
              <video
                src={signedUrl}
                controls
                autoPlay
                playsInline
                className="w-full max-h-[46vh] object-contain bg-black"
              />
            ) : (
              <div className="relative flex items-center justify-center min-h-[240px] max-h-[42vh] overflow-hidden">
                {video.thumbnail_data ? (
                  <img
                    src={video.thumbnail_data}
                    alt={video.title}
                    className={`w-full max-h-[42vh] object-contain ${!hasFile ? 'opacity-60' : ''}`}
                  />
                ) : (
                  <div className="py-16 flex flex-col items-center text-slate-400 gap-2">
                    <Film className="w-10 h-10" />
                    <span className="text-xs">Tidak ada cover</span>
                  </div>
                )}

                {hasFile && (
                  <button
                    type="button"
                    disabled={loadingUrl}
                    onClick={handlePlayPreview}
                    className="absolute inset-0 bg-black/25 hover:bg-black/40 flex flex-col items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <div className="w-14 h-14 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-lg">
                      {loadingUrl ? (
                        <Loader2 className="w-6 h-6 animate-spin text-[#ee4d2d]" />
                      ) : (
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                      )}
                    </div>
                    <span className="px-3 py-1 rounded-full bg-black/65 text-white text-xs font-semibold">
                      Putar Video ({formatBytes(video.file_size)})
                    </span>
                  </button>
                )}

                {!hasFile && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-emerald-600/90 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow">
                    <Sparkles className="w-3.5 h-3.5" />
                    File video sudah dihapus (hemat kuota)
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Judul & Info Tanggal */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-slate-900 leading-snug">
                {video.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Jadwal: {formatFullDateId(video.scheduled_date)}
                {hasFile ? ` • ${formatBytes(video.file_size)}` : ''}
              </p>
              {copiedField === 'moved' && (
                <p className="text-xs font-semibold text-emerald-600 mt-1">
                  ✓ Video berhasil dipindahkan!
                </p>
              )}
            </div>
            {!isOperatorMode && (
              <div className="flex items-center gap-1.5 shrink-0">
                {accounts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMovingAccount((v) => !v);
                      setEditingMeta(false);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      movingAccount
                        ? 'bg-orange-50 text-[#ee4d2d] border-orange-200'
                        : 'text-slate-600 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    Pindah Akun
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingMeta((v) => !v);
                    setMovingAccount(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>
            )}
          </div>

          {/* Form Pindah Akun Shopee (+ opsional ubah tanggal) */}
          {movingAccount && (
            <form
              onSubmit={handleMoveAccount}
              className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#ee4d2d]">
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Pindahkan ke Akun Shopee Lain
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Akun Shopee Tujuan
                  </label>
                  <select
                    required
                    value={targetAccountId}
                    onChange={(e) => setTargetAccountId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-orange-200 bg-white focus:border-[#ee4d2d] outline-none"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                        {acc.username ? ` (@${acc.username})` : ''}
                        {acc.id === video.account_id ? ' — saat ini' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tanggal Posting
                  </label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-orange-200 bg-white focus:border-[#ee4d2d] outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMovingAccount(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyAction === 'move-account'}
                  className="px-4 py-1.5 rounded-lg bg-[#ee4d2d] hover:bg-[#d73d1f] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'move-account' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                  )}
                  Pindahkan
                </button>
              </div>
            </form>
          )}

          {/* Form Edit Judul/Caption/Link jika diklik Edit */}
          {editingMeta && (
            <form
              onSubmit={handleSaveMeta}
              className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Video</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#ee4d2d] outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Caption & Hashtag
                  </label>
                  <span
                    className={`text-[11px] font-bold ${
                      editCaption.length >= 150
                        ? 'text-red-600'
                        : editCaption.length >= 130
                          ? 'text-amber-600'
                          : 'text-slate-400'
                    }`}
                  >
                    {editCaption.length} / 150
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={150}
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value.slice(0, 150))}
                  placeholder="Tulis caption & hashtag Shopee (maks. 150 karakter)..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#ee4d2d] outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Link Produk Shopee
                </label>
                <input
                  type="url"
                  value={editProductLink}
                  onChange={(e) => setEditProductLink(e.target.value)}
                  placeholder="https://shopee.co.id/..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#ee4d2d] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Gambar Cover
                </label>
                <input
                  ref={editCoverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleEditCoverFile(e.target.files?.[0])}
                  className="hidden"
                />
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="w-10 h-13 rounded-lg bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center text-[10px] text-slate-400">
                    {editCoverData ? (
                      <img src={editCoverData} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="w-4 h-4" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => editCoverInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Upload / Ganti Cover
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMeta(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyAction === 'save-meta'}
                  className="px-3.5 py-1.5 rounded-lg bg-[#ee4d2d] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'save-meta' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Simpan
                </button>
              </div>
            </form>
          )}

          {/* Tombol Aksi Utama (Download, Buka Shopee, Share) */}
          {hasFile && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownload}
                  className="py-3 px-4 rounded-xl bg-[#ee4d2d] hover:bg-[#d73d1f] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm shadow-orange-200 transition cursor-pointer disabled:opacity-60"
                >
                  {downloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  Download Video
                </button>

                <button
                  type="button"
                  onClick={handleOpenShopee}
                  className="py-3 px-4 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#ee4d2d] border border-orange-200 text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Buka Shopee
                </button>
              </div>

              {copiedField === 'download-caption' && (
                <p className="text-xs font-semibold text-emerald-600 text-center">
                  ✓ Video diunduh & caption otomatis tersalin!
                </p>
              )}

              <div
                className={`grid gap-2 ${
                  video.thumbnail_data && canWebShare ? 'grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {video.thumbnail_data && (
                  <button
                    type="button"
                    onClick={() => downloadCoverImage(video.thumbnail_data, video.title)}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Download Cover
                  </button>
                )}

                {canWebShare && (
                  <button
                    type="button"
                    disabled={sharing}
                    onClick={handleShareMobile}
                    className="w-full py-2.5 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                  >
                    {sharing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                    Bagikan Video
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Kolom Caption Siap Salin */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Caption Siap Salin
                </span>
                {video.caption && (
                  <span className="text-[11px] font-semibold text-slate-400">
                    ({video.caption.length}/150)
                  </span>
                )}
              </div>
              {video.caption ? (
                <button
                  type="button"
                  onClick={() => handleCopy(video.caption, 'caption')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#ee4d2d] text-xs font-bold text-[#ee4d2d] shadow-2xs transition cursor-pointer"
                >
                  {copiedField === 'caption' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-600">Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Salin Caption
                    </>
                  )}
                </button>
              ) : !isOperatorMode ? (
                <button
                  type="button"
                  onClick={() => setEditingMeta(true)}
                  className="text-xs font-semibold text-[#ee4d2d] hover:underline cursor-pointer"
                >
                  + Tambah Caption
                </button>
              ) : null}
            </div>

            {video.caption ? (
              <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-sm text-slate-800 whitespace-pre-wrap break-words leading-relaxed select-all">
                {video.caption}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">
                Belum ada caption. Klik &ldquo;+ Tambah Caption&rdquo; untuk menulis caption &
                hashtag.
              </p>
            )}
          </div>

          {/* Link Produk Shopee Siap Salin */}
          <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ee4d2d] uppercase tracking-wide">
                <Link2 className="w-3.5 h-3.5" />
                Link Produk Shopee
              </span>
              {video.product_link ? (
                <div className="flex items-center gap-1.5">
                  <a
                    href={video.product_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-orange-200 hover:bg-orange-100 text-xs font-bold text-slate-700 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Buka
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy(video.product_link, 'link')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ee4d2d] hover:bg-[#d73d1f] text-xs font-bold text-white shadow-2xs transition cursor-pointer"
                  >
                    {copiedField === 'link' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Tersalin!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Salin Link
                      </>
                    )}
                  </button>
                </div>
              ) : !isOperatorMode ? (
                <button
                  type="button"
                  onClick={() => setEditingMeta(true)}
                  className="text-xs font-semibold text-[#ee4d2d] hover:underline cursor-pointer"
                >
                  + Tambah Link Shopee
                </button>
              ) : null}
            </div>

            {video.product_link ? (
              <div className="p-2.5 rounded-xl bg-white border border-orange-200/80 text-xs text-slate-800 break-all font-mono select-all">
                {video.product_link}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">
                Belum ada link produk Shopee.
              </p>
            )}
          </div>

          {/* Status Posting & Hemat Hosting */}
          <div className="pt-2 border-t border-slate-200 space-y-2.5">
            {!isPosted && hasFile && (
              <>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() =>
                    runAction('post-delete', () => onMarkPostedAndDeleteFile(video), true)
                  }
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'post-delete' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Sudah Diposting & Hapus File Video
                </button>

                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() =>
                    runAction('post-keep', () => onMarkPostedKeepFile(video))
                  }
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'post-keep' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileCheck2 className="w-3.5 h-3.5" />
                  )}
                  Tandai Diposting Saja (Simpan File)
                </button>
              </>
            )}

            {isPosted && hasFile && (
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => runAction('delete-file', () => onDeleteFileOnly(video))}
                className="w-full py-2.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                {busyAction === 'delete-file' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                Hapus File Video (Hemat Kuota)
              </button>
            )}

            {!isPosted && !hasFile && (
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() =>
                  runAction('post-keep', () => onMarkPostedKeepFile(video), true)
                }
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                Tandai Sudah Diposting
              </button>
            )}

            {!isOperatorMode && (
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => {
                  if (window.confirm(`Hapus permanen jadwal "${video.title}"?`)) {
                    runAction('delete-record', () => onDeleteRecord(video), true);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {busyAction === 'delete-record' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                Hapus Jadwal Permanen
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
