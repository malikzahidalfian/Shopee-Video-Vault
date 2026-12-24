import { useState, useEffect, useRef } from 'react';
import { X, Upload, Film, Loader2, AlertCircle, Trash2, Plus, Image as ImageIcon, Link2 } from 'lucide-react';
import { formatBytes } from '../lib/format';
import { MAX_FILE_SIZE_BYTES } from '../lib/supabase';
import { generateVideoThumbnail, processCoverImage } from '../lib/thumbnail';
import { useBackButton } from '../lib/useBackButton';

function fileNameToTitle(fileName) {
  return fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
}

export default function VideoUploadModal({
  open,
  accounts,
  defaultAccountId,
  defaultDateKey,
  onClose,
  onUploadBatch,
}) {
  const [accountId, setAccountId] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [items, setItems] = useState([]); // [{ id, file, title, thumbnailData }]
  const [caption, setCaption] = useState('');
  const [productLink, setProductLink] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const fileInputRef = useRef(null);

  useBackButton(open && !uploading, onClose);

  useEffect(() => {
    if (open) {
      setAccountId(
        defaultAccountId && defaultAccountId !== 'all'
          ? defaultAccountId
          : accounts[0]?.id || ''
      );
      setScheduledDate(defaultDateKey);
      setItems([]);
      setCaption('');
      setProductLink('');
      setError('');
      setUploadProgress({ current: 0, total: 0 });
    }
  }, [open, defaultAccountId, defaultDateKey, accounts]);

  if (!open) return null;

  function handleFilesSelected(fileList) {
    setError('');
    const selectedFiles = Array.from(fileList || []);
    if (selectedFiles.length === 0) return;

    const validItems = [];
    const rejectedNames = [];

    for (const file of selectedFiles) {
      if (!file.type.startsWith('video/')) {
        rejectedNames.push(`${file.name} (bukan video)`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        rejectedNames.push(`${file.name} (${formatBytes(file.size)} > 50 MB)`);
        continue;
      }
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      validItems.push({
        id,
        file,
        title: fileNameToTitle(file.name),
        productLink: '',
        thumbnailData: null,
      });
    }

    if (rejectedNames.length > 0) {
      setError(`Sebagian file dilewati: ${rejectedNames.join(', ')}`);
    }

    if (validItems.length > 0) {
      setItems((prev) => [...prev, ...validItems]);
      // Generate thumbnail di background untuk tiap video (hanya jika belum ada cover custom)
      validItems.forEach((item) => {
        generateVideoThumbnail(item.file).then((thumb) => {
          if (!thumb) return;
          setItems((prev) =>
            prev.map((it) =>
              it.id === item.id && !it.hasCustomCover ? { ...it, thumbnailData: thumb } : it
            )
          );
        });
      });
    }

    // Reset input agar bisa pilih file yang sama lagi jika perlu
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function updateItemTitle(id, newTitle) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, title: newTitle } : it)));
  }

  function updateItemLink(id, newLink) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, productLink: newLink } : it)));
  }

  async function updateItemCover(id, imageFile) {
    if (!imageFile || !imageFile.type.startsWith('image/')) return;
    try {
      const processed = await processCoverImage(imageFile);
      setItems((prev) =>
        prev.map((it) =>
          it.id === id ? { ...it, thumbnailData: processed, hasCustomCover: true } : it
        )
      );
    } catch (err) {
      setError(err.message || 'Gagal memproses gambar cover.');
    }
  }

  function removeItem(id) {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!accountId) {
      setError('Pilih akun Shopee terlebih dahulu.');
      return;
    }
    if (items.length === 0) {
      setError('Pilih minimal 1 file video yang ingin diunggah.');
      return;
    }

    const prepared = items.map((it) => ({
      ...it,
      title: it.title.trim() || fileNameToTitle(it.file.name) || 'Video Shopee',
      productLink: (it.productLink || '').trim() || productLink.trim(),
    }));

    setUploading(true);
    setUploadProgress({ current: 0, total: prepared.length });

    try {
      await onUploadBatch(
        {
          accountId,
          scheduledDate,
          caption: caption.trim(),
          productLink: productLink.trim(),
          items: prepared,
        },
        (current, total) => setUploadProgress({ current, total })
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal mengunggah video. Silakan coba lagi.');
    } finally {
      setUploading(false);
    }
  }

  const totalSize = items.reduce((sum, it) => sum + it.file.size, 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full my-6 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="w-5 h-5 text-[#ee4d2d]" />
            <div>
              <h2 className="font-bold text-slate-900 leading-tight">Upload Video Shopee</h2>
              <p className="text-[11px] text-slate-500">
                Bisa pilih 1 atau banyak video sekaligus (misal 10 video)
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Akun Shopee <span className="text-red-500">*</span>
              </label>
              <select
                required
                disabled={uploading}
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#ee4d2d] focus:ring-2 focus:ring-orange-100 outline-none"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} {acc.username ? `(@${acc.username})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Posting <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                disabled={uploading}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-[#ee4d2d] focus:ring-2 focus:ring-orange-100 outline-none"
              />
            </div>
          </div>

          {/* Pemilih File Video (Multi) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                File Video (Maks. 50 MB / file) <span className="text-red-500">*</span>
              </label>
              {items.length > 0 && (
                <span className="text-[11px] font-semibold text-slate-500">
                  {items.length} video • {formatBytes(totalSize)}
                </span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              multiple
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />

            {items.length === 0 ? (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-7 px-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#ee4d2d] hover:bg-orange-50/40 transition flex flex-col items-center justify-center gap-2 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-orange-50 text-[#ee4d2d] flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-slate-800">
                    Klik untuk pilih 1 atau banyak video
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Bisa langsung blok 10 video sekaligus • Judul & cover dibuat otomatis
                  </p>
                </div>
              </button>
            ) : (
              <div className="space-y-2">
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/90"
                    >
                      <label
                        title="Klik untuk upload cover custom (JPG/PNG)"
                        className="relative w-11 h-14 rounded-lg bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center text-[10px] font-bold text-slate-400 cursor-pointer group border border-slate-200"
                      >
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploading}
                          onChange={(e) => updateItemCover(item.id, e.target.files?.[0])}
                          className="hidden"
                        />
                        {item.thumbnailData ? (
                          <img
                            src={item.thumbnailData}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          `#${idx + 1}`
                        )}
                        <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                          <ImageIcon className="w-4 h-4" />
                        </span>
                      </label>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <input
                          type="text"
                          disabled={uploading}
                          value={item.title}
                          onChange={(e) => updateItemTitle(item.id, e.target.value)}
                          placeholder="Judul video..."
                          className="w-full px-2.5 py-1 text-xs font-semibold text-slate-800 bg-white rounded-lg border border-slate-200 focus:border-[#ee4d2d] outline-none"
                        />
                        <div className="relative">
                          <Link2 className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="url"
                            disabled={uploading}
                            value={item.productLink || ''}
                            onChange={(e) => updateItemLink(item.id, e.target.value)}
                            placeholder="Link produk Shopee (https://s.shopee.co.id/...)"
                            className="w-full pl-7 pr-2.5 py-1 text-[11px] text-slate-700 bg-white rounded-lg border border-slate-200 focus:border-[#ee4d2d] outline-none"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] text-slate-400 truncate">
                            {item.file.name} • {formatBytes(item.file.size)}
                          </p>
                          <label className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-[#ee4d2d] hover:underline cursor-pointer">
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploading}
                              onChange={(e) => updateItemCover(item.id, e.target.files?.[0])}
                              className="hidden"
                            />
                            <ImageIcon className="w-3 h-3" />
                            {item.hasCustomCover ? 'Ganti Cover' : 'Upload Cover'}
                          </label>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => removeItem(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer shrink-0"
                        title="Hapus dari daftar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2 px-3 rounded-xl border border-dashed border-slate-300 hover:border-[#ee4d2d] hover:bg-orange-50/40 text-xs font-semibold text-slate-600 hover:text-[#ee4d2d] inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Video Lain
                </button>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Caption & Hashtag (Opsional
                {items.length > 1 ? ' — diterapkan ke semua video ini' : ''})
              </label>
              <span
                className={`text-[11px] font-bold ${
                  caption.length >= 150
                    ? 'text-red-600'
                    : caption.length >= 130
                      ? 'text-amber-600'
                      : 'text-slate-400'
                }`}
              >
                {caption.length} / 150
              </span>
            </div>
            <textarea
              rows={2}
              maxLength={150}
              disabled={uploading}
              value={caption}
              onChange={(e) => setCaption(e.target.value.slice(0, 150))}
              placeholder="Maksimal 150 karakter — otomatis ter-copy saat download di HP..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:border-[#ee4d2d] focus:ring-2 focus:ring-orange-100 outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Link Produk Shopee (Opsional)
            </label>
            <input
              type="url"
              disabled={uploading}
              value={productLink}
              onChange={(e) => setProductLink(e.target.value)}
              placeholder="https://shopee.co.id/..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:border-[#ee4d2d] focus:ring-2 focus:ring-orange-100 outline-none"
            />
          </div>

          {uploading && uploadProgress.total > 0 && (
            <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#ee4d2d]">
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Mengunggah video {uploadProgress.current} dari {uploadProgress.total}...
                </span>
                <span>
                  {Math.round((uploadProgress.current / uploadProgress.total) * 100)}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-orange-200/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#ee4d2d] rounded-full transition-all duration-300"
                  style={{
                    width: `${(uploadProgress.current / uploadProgress.total) * 100}%`,
                  }}
                />
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploading || items.length === 0}
              className="px-5 py-2 rounded-xl bg-[#ee4d2d] hover:bg-[#d73d1f] text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Mengunggah...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Upload {items.length > 1 ? `${items.length} Video` : 'Video'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
