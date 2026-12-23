import { Play, CheckCircle2, Film } from 'lucide-react';
import { formatBytes } from '../lib/format';

export default function VideoCard({
  video,
  index,
  account,
  showAccountBadge,
  onSelect,
}) {
  const hasFile = Boolean(video.video_path);
  const isPosted = video.status === 'posted';

  return (
    <button
      type="button"
      onClick={() => onSelect(video)}
      className={`group relative w-full aspect-[3/4] rounded-2xl overflow-hidden bg-slate-900 border text-left transition-all cursor-pointer shadow-xs hover:shadow-md active:scale-[0.98] ${
        isPosted
          ? 'border-emerald-400 ring-1 ring-emerald-200'
          : 'border-slate-200 hover:border-[#ee4d2d]'
      }`}
    >
      {/* Gambar Cover Video */}
      {video.thumbnail_data ? (
        <img
          src={video.thumbnail_data}
          alt={video.title}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            isPosted ? 'opacity-70' : ''
          }`}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 flex flex-col items-center justify-center text-slate-400 gap-1.5 p-3">
          <Film className="w-8 h-8" />
          <span className="text-[11px] font-medium text-center">Belum ada cover</span>
        </div>
      )}

      {/* Gradient Overlay Atas & Bawah agar teks selalu jelas terbaca */}
      <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/65 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />

      {/* Baris Atas: Nomor Urut & Status */}
      <div className="absolute top-2 inset-x-2 flex items-center justify-between gap-1">
        <span className="px-2 py-0.5 rounded-lg bg-black/65 backdrop-blur-xs text-[11px] font-extrabold text-white">
          #{index}
        </span>

        {isPosted ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold shadow-xs">
            <CheckCircle2 className="w-3 h-3" />
            Diposting
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-xs text-white text-[10px] font-semibold">
            {hasFile ? formatBytes(video.file_size) : 'Tanpa file'}
          </span>
        )}
      </div>

      {/* Ikon Play Halus di Tengah */}
      {hasFile && !isPosted && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-10 h-10 rounded-full bg-black/40 group-hover:bg-[#ee4d2d]/90 backdrop-blur-xs text-white flex items-center justify-center transition">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </div>
        </div>
      )}

      {/* Baris Bawah: Nama Akun + Judul Video */}
      <div className="absolute bottom-2.5 inset-x-2.5 space-y-1">
        {showAccountBadge && account && (
          <span
            className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-xs max-w-full truncate"
            style={{ backgroundColor: account.color || '#ee4d2d' }}
          >
            {account.name}
          </span>
        )}
        <p className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2 drop-shadow-xs">
          {video.title}
        </p>
      </div>
    </button>
  );
}
