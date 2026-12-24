import { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Play,
  Download,
  Share2,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  Loader2,
  Sparkles,
  Film,
  Pencil,
  Save,
  Link2,
  Image as ImageIcon,
} from 'lucide-react';
import { supabase, STORAGE_BUCKET } from '../lib/supabase';
import { formatBytes } from '../lib/format';
import { processCoverImage, downloadCoverImage } from '../lib/thumbnail';
import { useBackButton } from '../lib/useBackButton';

export default function FbAdsDetailModal({
  video,
  onClose,
  onUpdateDetails,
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
  const [editTitle, setEditTitle] = useState('');
  const [editLink, setEditLink] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editCoverData, setEditCoverData] = useState(null);
  const editCoverInputRef = useRef(null);

  useBackButton(Boolean(video), onClose);

  useEffect(() => {
    setSignedUrl('');
    setEditingMeta(false);
    if (video) {
      setEditTitle(video.title || '');
      setEditLink(video.shopee_link || '');
      setEditNotes(video.notes || '');
      setEditCoverData(video.thumbnail_data || null);
    }
  }, [video?.id, video?.thumbnail_data]);

  if (!video) return null;

  const hasFile = Boolean(video.video_path);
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
        await navigator.share({
          files: [file],
          title: video.title,
          text: video.shopee_link || '',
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
      if (actionName === 'delete-file') {
        setSignedUrl('');
      }
      if (closeAfter) onClose();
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
        shopee_link: editLink.trim(),
        notes: editNotes.trim(),
        thumbnail_data: editCoverData || null,
      });
      setEditingMeta(false);
    } finally {
      setBusyAction('');
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 sm:bg-slate-900/60 sm:backdrop-blur-xs flex items-center justify-center sm:p-4">
      <div className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-xl bg-white sm:rounded-2xl sm:shadow-2xl sm:border sm:border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="sticky top-0 z-10 px-4 py-3.5 bg-white border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 -ml-1.5 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>

          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700">
            Facebook Ads
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Preview Video */}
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
                        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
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

          {/* Judul */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 leading-snug">{video.title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasFile ? `Ukuran: ${formatBytes(video.file_size)}` : 'Hanya arsip link & catatan'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingMeta((v) => !v)}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>

          {/* Form Edit */}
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
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Link Shopee</label>
                <input
                  type="url"
                  required
                  value={editLink}
                  onChange={(e) => setEditLink(e.target.value)}
                  placeholder="https://s.shopee.co.id/..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ad Copy / Catatan
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:border-blue-500 outline-none resize-none"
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
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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

          {/* Tombol Download Video, Download Cover, & Share */}
          <div className="space-y-2">
            {hasFile && (
              <div className={`grid gap-2.5 ${video.thumbnail_data ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownload}
                  className="py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  {downloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  Download Video
                </button>

                {video.thumbnail_data && (
                  <button
                    type="button"
                    onClick={() => downloadCoverImage(video.thumbnail_data, video.title)}
                    className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Download Cover
                  </button>
                )}
              </div>
            )}

            {!hasFile && video.thumbnail_data && (
              <button
                type="button"
                onClick={() => downloadCoverImage(video.thumbnail_data, video.title)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                Download Gambar Cover
              </button>
            )}

            {hasFile && canWebShare && (
              <button
                type="button"
                disabled={sharing}
                onClick={handleShareMobile}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                {sharing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                Bagikan Video (Share HP)
              </button>
            )}
          </div>

          {/* Kotak Link Shopee Siap Salin */}
          <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ee4d2d] uppercase tracking-wide">
                <Link2 className="w-3.5 h-3.5" />
                Link Shopee
              </span>
              <div className="flex items-center gap-1.5">
                {video.shopee_link && (
                  <>
                    <a
                      href={video.shopee_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-orange-200 hover:bg-orange-100 text-xs font-bold text-slate-700 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(video.shopee_link, 'link')}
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
                  </>
                )}
              </div>
            </div>

            {video.shopee_link ? (
              <div className="p-2.5 rounded-xl bg-white border border-orange-200/80 text-xs text-slate-800 break-all font-mono select-all">
                {video.shopee_link}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">Belum ada link Shopee.</p>
            )}
          </div>

          {/* Ad Copy / Catatan */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                Ad Copy / Catatan
              </span>
              {video.notes ? (
                <button
                  type="button"
                  onClick={() => handleCopy(video.notes, 'notes')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-500 text-xs font-bold text-blue-600 transition cursor-pointer"
                >
                  {copiedField === 'notes' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-600">Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Salin Teks
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingMeta(true)}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  + Tambah Catatan
                </button>
              )}
            </div>

            {video.notes ? (
              <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-sm text-slate-800 whitespace-pre-wrap break-words leading-relaxed select-all">
                {video.notes}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Belum ada ad copy / catatan.</p>
            )}
          </div>

          {/* Hapus File / Hapus Permanen */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            {hasFile && (
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => {
                  if (
                    window.confirm(
                      'Hapus file video dari storage untuk hemat kuota? (Link Shopee & catatan tetap disimpan)'
                    )
                  ) {
                    runAction('delete-file', () => onDeleteFileOnly(video));
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                {busyAction === 'delete-file' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                Hapus File Video Saja (Simpan Link Shopee)
              </button>
            )}

            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => {
                if (window.confirm(`Hapus permanen "${video.title}"?`)) {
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
              Hapus Permanen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
