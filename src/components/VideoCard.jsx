import { useState } from 'react';
import {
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
  ChevronDown,
  ChevronUp,
  Film,
} from 'lucide-react';
import { supabase, STORAGE_BUCKET } from '../lib/supabase';
import { formatBytes } from '../lib/format';

export default function VideoCard({
  video,
  index,
  account,
  showAccountBadge,
  onMarkPostedAndDeleteFile,
  onMarkPostedKeepFile,
  onDeleteFileOnly,
  onDeleteRecord,
}) {
  const [expanded, setExpanded] = useState(false);
  const [signedUrl, setSignedUrl] = useState('');
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const hasFile = Boolean(video.video_path);
  const isPosted = video.status === 'posted';
  const canWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  function showToast(msg) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2200);
  }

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

  async function handleOpenPreview() {
    setExpanded(true);
    if (!hasFile) return;
    try {
      await ensureSignedUrl();
    } catch (err) {
      alert('Gagal memuat preview video: ' + err.message);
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

      // Sekalian copy caption otomatis kalau ada, biar tinggal paste di Shopee!
      if (video.caption && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(video.caption).catch(() => {});
        showToast('Video diunduh & caption tersalin!');
      } else {
        showToast('Mengunduh video...');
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
        // Fallback ke download jika browser tidak mendukung share file video
        await handleDownload();
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        alert('Browser ini belum mendukung Share langsung. Silakan pakai tombol Download.');
      }
    } finally {
      setSharing(false);
    }
  }

  async function handleCopy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} tersalin!`);
    } catch {
      alert('Gagal menyalin teks.');
    }
  }

  async function runAction(actionName, fn) {
    setBusyAction(actionName);
    try {
      await fn();
      if (actionName === 'post-delete' || actionName === 'delete-file') {
        setSignedUrl('');
      }
    } finally {
      setBusyAction('');
    }
  }

  return (
    <div
      className={`rounded-xl border transition-all overflow-hidden ${
        isPosted
          ? 'bg-emerald-50/40 border-emerald-200/80'
          : 'bg-white border-slate-200/90 hover:border-slate-300'
      }`}
    >
      {/* Baris Utama Ramping (1 Baris per Video) */}
      <div className="p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3">
        {/* Thumbnail kecil + Nomor */}
        <button
          type="button"
          onClick={hasFile ? handleOpenPreview : () => setExpanded((v) => !v)}
          title={hasFile ? 'Klik untuk putar preview' : 'Lihat detail'}
          className="relative w-11 h-14 rounded-lg overflow-hidden bg-slate-900 border border-slate-200 shrink-0 group cursor-pointer flex items-center justify-center"
        >
          {video.thumbnail_data ? (
            <img
              src={video.thumbnail_data}
              alt=""
              className={`w-full h-full object-cover ${!hasFile ? 'opacity-65' : ''}`}
            />
          ) : (
            <Film className="w-4 h-4 text-slate-400" />
          )}

          {hasFile && (
            <div className="absolute inset-0 bg-black/25 group-hover:bg-black/45 flex items-center justify-center transition">
              {loadingUrl ? (
                <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 text-white fill-current ml-0.5 drop-shadow-xs" />
              )}
            </div>
          )}

          <span className="absolute top-0.5 left-0.5 px-1 rounded bg-black/65 text-[9px] font-bold text-white leading-tight">
            {index}
          </span>
        </button>

        {/* Judul & Info Singkat */}
        <div
          onClick={() => setExpanded((v) => !v)}
          className="min-w-0 flex-1 cursor-pointer select-none"
        >
          <p
            className={`text-sm font-bold leading-snug line-clamp-1 ${
              isPosted ? 'text-slate-500 line-through' : 'text-slate-900'
            }`}
          >
            {video.title}
          </p>

          <div className="flex items-center gap-1.5 flex-wrap mt-0.5 text-[11px] text-slate-500">
            {showAccountBadge && account && (
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: account.color || '#ee4d2d' }}
                />
                <span className="truncate max-w-[110px]">{account.name}</span>
              </span>
            )}
            {showAccountBadge && account && <span>•</span>}
            {hasFile ? (
              <span>{formatBytes(video.file_size)}</span>
            ) : (
              <span className="text-emerald-700 font-medium">✓ File dihapus</span>
            )}
            {isPosted && (
              <>
                <span>•</span>
                <span className="text-emerald-700 font-semibold">Diposting</span>
              </>
            )}
          </div>

          {toastMsg && (
            <p className="text-[11px] font-semibold text-emerald-600 mt-0.5">{toastMsg}</p>
          )}
        </div>

        {/* Tombol Cepat Ramah Jempol HP */}
        <div className="flex items-center gap-1.5 shrink-0">
          {hasFile && (
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownload}
              title={
                video.caption
                  ? 'Download video & otomatis copy caption'
                  : 'Download video ke Galeri HP'
              }
              className="w-9 h-9 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#ee4d2d] flex items-center justify-center transition cursor-pointer disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
            </button>
          )}

          {hasFile && canWebShare && (
            <button
              type="button"
              disabled={sharing}
              onClick={handleShareMobile}
              title="Bagikan video (Share HP)"
              className="w-9 h-9 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 flex items-center justify-center transition cursor-pointer disabled:opacity-60"
            >
              {sharing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>
          )}

          {!isPosted && (
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() =>
                runAction('post-delete', () =>
                  hasFile ? onMarkPostedAndDeleteFile(video) : onMarkPostedKeepFile(video)
                )
              }
              title={
                hasFile
                  ? 'Tandai Sudah Diposting & Hapus File Video'
                  : 'Tandai Sudah Diposting'
              }
              className="w-9 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              {busyAction === 'post-delete' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4 stroke-[2.5]" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Tutup detail' : 'Buka detail'}
            className="w-8 h-9 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Panel Detail (Dibuka hanya saat diklik) */}
      {expanded && (
        <div className="px-3 pb-3 pt-2 border-t border-slate-100 bg-slate-50/60 space-y-3">
          {/* Player Preview */}
          {hasFile && (
            <div>
              {signedUrl ? (
                <video
                  src={signedUrl}
                  controls
                  playsInline
                  className="w-full max-h-72 rounded-xl bg-black object-contain"
                />
              ) : (
                <button
                  type="button"
                  disabled={loadingUrl}
                  onClick={handleOpenPreview}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition cursor-pointer"
                >
                  {loadingUrl ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  Putar Preview Video
                </button>
              )}
            </div>
          )}

          {/* Caption */}
          {video.caption && (
            <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Caption</span>
                <button
                  type="button"
                  onClick={() => handleCopy(video.caption, 'Caption')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#ee4d2d] hover:underline cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copy Caption
                </button>
              </div>
              <p className="text-xs text-slate-700 whitespace-pre-wrap break-words leading-relaxed">
                {video.caption}
              </p>
            </div>
          )}

          {/* Link Produk */}
          {video.product_link && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white border border-slate-200/80 text-xs">
              <a
                href={video.product_link}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:underline truncate inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{video.product_link}</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopy(video.product_link, 'Link')}
                className="shrink-0 text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Copy
              </button>
            </div>
          )}

          {/* Aksi Tambahan */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {!isPosted && hasFile && (
                <>
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() =>
                      runAction('post-delete', () => onMarkPostedAndDeleteFile(video))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Diposting & Hapus File
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => runAction('post-keep', () => onMarkPostedKeepFile(video))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    Diposting Saja
                  </button>
                </>
              )}

              {isPosted && hasFile && (
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => runAction('delete-file', () => onDeleteFileOnly(video))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus File Video
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => {
                if (window.confirm(`Hapus permanen jadwal "${video.title}"?`)) {
                  runAction('delete-record', () => onDeleteRecord(video));
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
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
      )}
    </div>
  );
}
