import { HardDrive, Trash2, Loader2 } from 'lucide-react';
import { formatBytes } from '../lib/format';
import { STORAGE_LIMIT_BYTES } from '../lib/supabase';

export default function StorageBar({
  totalBytes,
  activeFileCount,
  cleanableCount,
  cleaning,
  onCleanupOldFiles,
}) {
  const percent = Math.min(100, (totalBytes / STORAGE_LIMIT_BYTES) * 100);
  const barColor =
    percent >= 85 ? 'bg-red-500' : percent >= 65 ? 'bg-amber-500' : 'bg-[#ee4d2d]';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#ee4d2d] flex items-center justify-center">
            <HardDrive className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Kuota Storage Supabase (1 GB)</p>
            <p className="text-[11px] text-slate-500">
              {activeFileCount} file video aktif tersimpan
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold text-slate-900">{formatBytes(totalBytes)}</p>
          <p className="text-[11px] text-slate-400">{percent.toFixed(1)}% terpakai</p>
        </div>
      </div>

      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${barColor} rounded-full transition-all duration-500`}
          style={{ width: `${Math.max(percent, totalBytes > 0 ? 2 : 0)}%` }}
        />
      </div>

      {cleanableCount > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <p className="text-[11px] text-slate-600">
            Ada <strong>{cleanableCount} video</strong> sudah diposting / lewat tanggal yg filenya
            masih tersimpan.
          </p>
          <button
            type="button"
            disabled={cleaning}
            onClick={onCleanupOldFiles}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {cleaning ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            Bersihkan File
          </button>
        </div>
      )}
    </div>
  );
}
