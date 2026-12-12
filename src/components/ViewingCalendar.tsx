import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BOOKING_WINDOW_DAYS,
  WEEKDAY_LABELS,
  formatLongDate,
  formatMonthLabel,
  getCalendarCells,
  getDateAvailability,
  maxBookableDate,
  minBookableDate,
  parseDateKey,
  startOfMonth,
  todayKey,
} from '../lib/schedule';
import { cn } from '../lib/utils';

interface ViewingCalendarProps {
  selectedDate: string;
  onSelect: (dateKey: string) => void;
}

function initialMonth(selectedDate: string) {
  const base = selectedDate ? parseDateKey(selectedDate) : minBookableDate();
  return startOfMonth(base);
}

export function ViewingCalendar({ selectedDate, onSelect }: ViewingCalendarProps) {
  const [viewMonth, setViewMonth] = useState(() => initialMonth(selectedDate));
  const minMonth = startOfMonth(minBookableDate());
  const maxMonth = startOfMonth(maxBookableDate());
  const cells = getCalendarCells(viewMonth.getFullYear(), viewMonth.getMonth());
  const currentDateKey = todayKey();

  const changeMonth = (direction: -1 | 1) => {
    setViewMonth((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
  };

  return (
    <div className="rounded-[1.35rem] border border-ink/[0.07] bg-white p-4 dark:border-white/[0.07] dark:bg-white/[0.025]">
      <div className="flex items-center justify-between gap-2">
        <button
          aria-label="Previous month"
          className="grid size-8 place-items-center rounded-full border border-ink/10 text-ink/50 transition hover:border-ink/20 hover:text-ink disabled:pointer-events-none disabled:opacity-25 dark:border-white/10 dark:text-canvas/50 dark:hover:border-white/20 dark:hover:text-canvas"
          disabled={viewMonth <= minMonth}
          onClick={() => changeMonth(-1)}
          type="button"
        >
          <ChevronLeft className="size-4" strokeWidth={1.8} />
        </button>
        <p className="font-display text-[1.05rem] tracking-[-0.02em] text-ink dark:text-canvas">
          {formatMonthLabel(viewMonth.getFullYear(), viewMonth.getMonth())}
        </p>
        <button
          aria-label="Next month"
          className="grid size-8 place-items-center rounded-full border border-ink/10 text-ink/50 transition hover:border-ink/20 hover:text-ink disabled:pointer-events-none disabled:opacity-25 dark:border-white/10 dark:text-canvas/50 dark:hover:border-white/20 dark:hover:text-canvas"
          disabled={viewMonth >= maxMonth}
          onClick={() => changeMonth(1)}
          type="button"
        >
          <ChevronRight className="size-4" strokeWidth={1.8} />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-7 text-center">
        {WEEKDAY_LABELS.map((label, index) => (
          <span
            className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25"
            key={`${label}-${index}`}
          >
            {label}
          </span>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-y-1">
        {cells.map((cell, index) => {
          if (!cell.inMonth) {
            return <span aria-hidden="true" key={`empty-${index}`} />;
          }

          const availability = getDateAvailability(cell.key);
          const bookable = availability === 'available';
          const selected = selectedDate === cell.key;
          const isToday = currentDateKey === cell.key;
          const availabilityLabel =
            availability === 'available'
              ? 'available'
              : availability === 'closed'
                ? 'closed on Sunday'
                : availability === 'fully-booked'
                  ? 'fully booked'
                  : 'outside the booking window';

          return (
            <button
              aria-label={`${formatLongDate(cell.key)}, ${availabilityLabel}`}
              aria-pressed={selected}
              className={cn(
                'relative mx-auto grid size-9 place-items-center rounded-full text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-1 disabled:cursor-not-allowed dark:focus-visible:ring-sun dark:focus-visible:ring-offset-night-card',
                selected
                  ? 'bg-forest text-white shadow-sm hover:bg-forest dark:bg-sun dark:text-forest-950 dark:hover:bg-sun'
                  : bookable
                    ? 'text-ink/75 hover:bg-forest/[0.07] hover:text-ink dark:text-canvas/70 dark:hover:bg-white/[0.07] dark:hover:text-canvas'
                    : 'text-ink/20 dark:text-canvas/15',
              )}
              data-bookable={bookable}
              data-date={cell.key}
              disabled={!bookable}
              key={cell.key}
              onClick={() => onSelect(cell.key)}
              type="button"
            >
              {cell.day}
              {isToday && !selected && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 size-1 rounded-full bg-clay dark:bg-sun"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-ink/[0.06] pt-3 text-[9px] font-medium text-ink/35 dark:border-white/[0.06] dark:text-canvas/30">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-forest dark:bg-sun" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-ink/15 dark:bg-canvas/15" />
          Closed or full
        </span>
        <span className="ml-auto">Next {BOOKING_WINDOW_DAYS} days</span>
      </div>
    </div>
  );
}
