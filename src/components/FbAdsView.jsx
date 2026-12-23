import { useState, useMemo } from 'react';
import {
  Megaphone,
  Upload,
  Search,
  Play,
  Link2,
  Film,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { formatBytes } from '../lib/format';
import FbAdsUploadModal from './FbAdsUploadModal';
import FbAdsDetailModal from './FbAdsDetailModal';

export default function FbAdsView({
  videos,
  loading,
  onUpload,
  onUpdateDetails,
  onDeleteFileOnly,
  onDeleteRecord,
}) {
  const [search, setSearch] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [activeVideoId, setActiveVideoId] = useState(null);

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return videos;
    return videos.filter(
      (v) =>
        v.title?.toLowerCase().includes(q) ||
        v.shopee_link?.toLowerCase().includes(q) ||
        v.notes?.toLowerCase().includes(q)
    );
  }, [videos, search]);

  const activeVideo = useMemo(
    () => videos.find((v) => v.id === activeVideoId) || null,
    [videos, activeVideoId]
  );

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Video Facebook Ads
              </h2>
              <p className="text-xs text-slate-500">
                {videos.length} video tersimpan beserta Link Shopee siap salin
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Video Ads
          </button>
        </div>

        {/* Pencarian */}
        {videos.length > 0 && (
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul produk, link Shopee, atau catatan..."
              className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition"
            />
          </div>
        )}
      </div>

      {/* Grid 2 Cover per Baris (HP) / 3-4 Kolom (Desktop) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-5 shadow-xs">
        {loading && videos.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            <p className="text-xs">Memuat koleksi Video Facebook Ads...</p>
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="py-14 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60">
            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-blue-500 flex items-center justify-center mx-auto mb-3">
              <Megaphone className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              {search ? 'Video tidak ditemukan' : 'Belum ada Video Facebook Ads'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              {search
                ? 'Coba kata kunci pencarian lain.'
                : 'Klik "Upload Video Ads" untuk menyimpan video iklan beserta Link Shopee-nya.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredVideos.map((video, idx) => {
              const hasFile = Boolean(video.video_path);
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => setActiveVideoId(video.id)}
                  className="group relative w-full aspect-[3/4] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 hover:border-blue-500 text-left transition-all cursor-pointer shadow-xs hover:shadow-md active:scale-[0.98]"
                >
                  {video.thumbnail_data ? (
                    <img
                      src={video.thumbnail_data}
                      alt={video.title}
                      className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                        !hasFile ? 'opacity-65' : ''
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 flex flex-col items-center justify-center text-slate-400 gap-1.5 p-3">
                      <Film className="w-8 h-8" />
                      <span className="text-[11px] font-medium text-center">Belum ada cover</span>
                    </div>
                  )}

                  <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/65 to-transparent pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />

                  <div className="absolute top-2 inset-x-2 flex items-center justify-between gap-1">
                    <span className="px-2 py-0.5 rounded-lg bg-black/65 backdrop-blur-xs text-[11px] font-extrabold text-white">
                      #{idx + 1}
                    </span>

                    {hasFile ? (
                      <span className="px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-xs text-white text-[10px] font-semibold">
                        {formatBytes(video.file_size)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600/90 text-white text-[10px] font-semibold">
                        <Sparkles className="w-2.5 h-2.5" />
                        Arsip
                      </span>
                    )}
                  </div>

                  {hasFile && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-10 h-10 rounded-full bg-black/40 group-hover:bg-blue-600/90 backdrop-blur-xs text-white flex items-center justify-center transition">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                  )}

                  <div className="absolute bottom-2.5 inset-x-2.5 space-y-1">
                    {video.shopee_link && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ee4d2d] text-white text-[10px] font-bold shadow-xs">
                        <Link2 className="w-2.5 h-2.5" />
                        Link Shopee
                      </span>
                    )}
                    <p className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2 drop-shadow-xs">
                      {video.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <FbAdsUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUpload={onUpload}
      />

      <FbAdsDetailModal
        video={activeVideo}
        onClose={() => setActiveVideoId(null)}
        onUpdateDetails={onUpdateDetails}
        onDeleteFileOnly={onDeleteFileOnly}
        onDeleteRecord={onDeleteRecord}
      />
    </div>
  );
}
