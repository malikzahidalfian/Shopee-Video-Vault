import { useState, useEffect, useRef } from 'react';
import { X, Upload, Megaphone, Loader2, AlertCircle, Link2, Image as ImageIcon } from 'lucide-react';
import { formatBytes } from '../lib/format';
import { MAX_FILE_SIZE_BYTES } from '../lib/supabase';
import { generateVideoThumbnail, processCoverImage } from '../lib/thumbnail';
import { useBackButton } from '../lib/useBackButton';

function fileNameToTitle(fileName) {
  return fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
}

export default function FbAdsUploadModal({ open, onClose, onUpload }) {
  const [title, setTitle] = useState('');
  const [shopeeLink, setShopeeLink] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [thumbnailData, setThumbnailData] = useState(null);
  const [customCoverData, setCustomCoverData] = useState(null);
  const [customCoverName, setCustomCoverName] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const coverInputRef = useRef(null);

  useBackButton(open && !uploading, onClose);

  useEffect(() => {
    if (open) {
      setTitle('');
      setShopeeLink('');
      setNotes('');
      setFile(null);
      setThumbnailData(null);
      setCustomCoverData(null);
      setCustomCoverName('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  function handleFileChange(selectedFile) {
    setError('');
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith('video/')) {
      setError('File harus berupa video (MP4, MOV, WebM, dll).');
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setError(
        `Ukuran file terlalu besar (${formatBytes(selectedFile.size)}). Maksimal 50 MB per video.`
      );
      return;
    }

    setFile(selectedFile);
    setThumbnailData(null);
    generateVideoThumbnail(selectedFile).then((thumb) => setThumbnailData(thumb));

    if (!title.trim()) {
      setTitle(fileNameToTitle(selectedFile.name));
    }
  }

  async function handleCoverChange(selectedImage) {
    setError('');
    if (!selectedImage) return;
    if (!selectedImage.type.startsWith('image/')) {
      setError('File cover harus berupa gambar (JPG, PNG, WebP).');
      return;
    }
    try {
      const processed = await processCoverImage(selectedImage);
      setCustomCoverData(processed);
      setCustomCoverName(selectedImage.name);
    } catch (err) {
      setError(err.message || 'Gagal memproses gambar cover.');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Pilih file video terlebih dahulu.');
      return;
    }
    if (!title.trim()) {
      setError('Judul video tidak boleh kosong.');
      return;
    }
    if (!shopeeLink.trim()) {
      setError('Masukkan Link Shopee untuk video ini.');
      return;
    }

    setUploading(true);
    try {
      const finalCover =
        customCoverData || thumbnailData || (await generateVideoThumbnail(file));
      await onUpload({
        title: title.trim(),
        shopeeLink: shopeeLink.trim(),
        notes: notes.trim(),
        file,
        thumbnailData: finalCover,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal mengunggah video. Silakan coba lagi.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full my-6 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 leading-tight">Upload Video Facebook Ads</h2>
              <p className="text-[11px] text-slate-500">Simpan video iklan beserta Link Shopee-nya</p>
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

          {/* Pilih File Video */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              File Video (Maks. 50 MB) <span className="text-red-500">*</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
              className="hidden"
            />

            {!file ? (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-7 px-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 transition flex flex-col items-center justify-center gap-2 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-slate-800">Klik untuk pilih video</p>
                  <p className="text-xs text-slate-500 mt-0.5">MP4, MOV, atau WebM • Cover otomatis</p>
                </div>
              </button>
            ) : (
              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                <div className="w-12 h-16 rounded-lg bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center text-[10px] text-slate-400">
                  {customCoverData || thumbnailData ? (
                    <img
                      src={customCoverData || thumbnailData}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    'Cover'
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-800 truncate">{file.name}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{formatBytes(file.size)}</p>
                </div>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Ganti
                </button>
              </div>
            )}
          </div>

          {/* Upload Gambar Cover (Opsional) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Gambar Cover Custom (Opsional)
            </label>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleCoverChange(e.target.files?.[0])}
              className="hidden"
            />
            {!customCoverData ? (
              <button
                type="button"
                disabled={uploading}
                onClick={() => coverInputRef.current?.click()}
                className="w-full py-2.5 px-3.5 rounded-xl border border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 text-xs font-semibold text-slate-600 hover:text-blue-600 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                Upload Gambar Cover (JPG / PNG) — kosongkan jika pakai cover otomatis
              </button>
            ) : (
              <div className="flex items-center gap-3 p-2.5 rounded-xl border border-blue-200 bg-blue-50/40">
                <img
                  src={customCoverData}
                  alt="Cover custom"
                  className="w-11 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {customCoverName || 'Cover custom terpilih'}
                  </p>
                  <p className="text-[11px] text-blue-600">Cover HD siap disimpan & di-download</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => coverInputRef.current?.click()}
                    className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Ganti
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => {
                      setCustomCoverData(null);
                      setCustomCoverName('');
                    }}
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Judul / Nama Produk <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              disabled={uploading}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Kopi Gunung Lawu - Hook 1"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Link Shopee <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                required
                disabled={uploading}
                value={shopeeLink}
                onChange={(e) => setShopeeLink(e.target.value)}
                placeholder="https://s.shopee.co.id/... atau https://shopee.co.id/..."
                className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ad Copy / Catatan (Opsional)
            </label>
            <textarea
              rows={3}
              disabled={uploading}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tulis primary text, headline, atau catatan iklan Facebook Ads..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none"
            />
          </div>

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
              disabled={uploading || !file}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Mengunggah...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Simpan Video Ads
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
