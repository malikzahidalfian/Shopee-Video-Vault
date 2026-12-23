import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { formatMonthYear, getDayHeaders, toDateKey } from '../lib/format';

export default function CalendarGrid({
  currentMonth, // Date object set to 1st of displayed month
  selectedDateKey,
  onSelectDate,
  onChangeMonth,
  onGoToday,
  videosByDate, // Map<dateKey, { pending: number, posted: number }>
}) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const todayKey = toDateKey(new Date());

  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(year, month, day);
    cells.push({
      day,
      dateKey: toDateKey(dateObj),
    });
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Header Bulan */}
      <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#ee4d2d] flex items-center justify-center">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {formatMonthYear(year, month)}
            </h2>
            <p className="text-[11px] text-slate-500">Klik tanggal untuk lihat/upload video</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onGoToday}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => onChangeMonth(-1)}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onChangeMonth(1)}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Nama Hari */}
      <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/70">
        {getDayHeaders().map((dayName, idx) => (
          <div
            key={dayName}
            className={`py-2 text-center text-[11px] font-bold uppercase tracking-wider ${
              idx === 0 ? 'text-red-500' : 'text-slate-500'
            }`}
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* Grid Tanggal */}
      <div className="grid grid-cols-7 p-2 sm:p-3 gap-1 sm:gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-14 sm:h-16" />;
          }

          const stats = videosByDate[cell.dateKey] || { pending: 0, posted: 0 };
          const isSelected = cell.dateKey === selectedDateKey;
          const isToday = cell.dateKey === todayKey;
          const hasAny = stats.pending > 0 || stats.posted > 0;

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate(cell.dateKey)}
              className={`h-14 sm:h-16 rounded-xl p-1.5 flex flex-col items-center justify-between border transition-all cursor-pointer relative ${
                isSelected
                  ? 'bg-[#ee4d2d] text-white border-[#ee4d2d] shadow-md shadow-orange-200/80'
                  : isToday
                    ? 'bg-orange-50/80 text-slate-900 border-orange-300 hover:border-[#ee4d2d]'
                    : hasAny
                      ? 'bg-white text-slate-800 border-slate-200 hover:border-orange-300 hover:bg-orange-50/30'
                      : 'bg-white text-slate-600 border-transparent hover:bg-slate-50 hover:border-slate-200'
              }`}
            >
              <span
                className={`text-xs sm:text-sm font-bold leading-none mt-0.5 ${
                  isSelected ? 'text-white' : isToday ? 'text-[#ee4d2d]' : 'text-slate-800'
                }`}
              >
                {cell.day}
              </span>

              {/* Indikator jumlah video */}
              <div className="flex items-center gap-1 mb-0.5">
                {stats.pending > 0 && (
                  <span
                    title={`${stats.pending} belum diposting`}
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                      isSelected
                        ? 'bg-white text-[#ee4d2d]'
                        : 'bg-orange-100 text-[#ee4d2d]'
                    }`}
                  >
                    {stats.pending}
                  </span>
                )}
                {stats.posted > 0 && (
                  <span
                    title={`${stats.posted} sudah diposting`}
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                      isSelected
                        ? 'bg-emerald-300/30 text-white'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    ✓{stats.posted}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ee4d2d]" />
            Belum diposting
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Sudah diposting
          </span>
        </div>
      </div>
    </div>
  );
}
