import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BOOKING_WINDOW_DAYS,
  WEEKDAY_LABELS,
  formatLongDate,
  formatMonthLabel,
  getCalendarCells,
  maxBookableDate,
  minBookableDate,
  parseDateKey,
  startOfMonth,
  todayKey,
} from '../lib/schedule';
import { cn } from '../lib/utils';
import { IconButton } from './IconButton';

interface ViewingCalendarProps {
  selectedDate: string;
  slotsByDate: Record<string, string[]>;
  loading?: boolean;
  onSelect: (dateKey: string) => void;
}

function initialMonth(selectedDate: string) {
  const base = selectedDate ? parseDateKey(selectedDate) : minBookableDate();
  return startOfMonth(base);
}

export function ViewingCalendar({
  selectedDate,
  slotsByDate,
  loading = false,
  onSelect,
}: ViewingCalendarProps) {
  const [viewMonth, setViewMonth] = useState(() => initialMonth(selectedDate));
  const minMonth = startOfMonth(minBookableDate());
  const maxMonth = startOfMonth(maxBookableDate());
  const cells = getCalendarCells(viewMonth.getFullYear(), viewMonth.getMonth());
  const currentDateKey = todayKey();

  const changeMonth = (direction: -1 | 1) => {
    setViewMonth((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
  };

  return (
    <div className="rounded-3xl border border-outline-variant bg-surface-low p-4 ">
      <div className="flex items-center justify-between gap-2">
        <IconButton
          className="border border-outline-variant hover:border-outline-variant "
          disabled={viewMonth <= minMonth}
          label="Previous month"
          onClick={() => changeMonth(-1)}
        >
          <ChevronLeft className="size-4" strokeWidth={1.8} />
        </IconButton>
        <p className="font-display text-title-md  text-on-surface ">
          {formatMonthLabel(viewMonth.getFullYear(), viewMonth.getMonth())}
        </p>
        <IconButton
          className="border border-outline-variant hover:border-outline-variant "
          disabled={viewMonth >= maxMonth}
          label="Next month"
          onClick={() => changeMonth(1)}
        >
          <ChevronRight className="size-4" strokeWidth={1.8} />
        </IconButton>
      </div>

      <div className="mt-4 grid grid-cols-7 text-center">
        {WEEKDAY_LABELS.map((label, index) => (
          <span
            className="text-label-sm font-bold uppercase  text-muted"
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

          const cellDate = parseDateKey(cell.key);
          const outside =
            cellDate < minBookableDate() || cellDate > maxBookableDate();
          const closed = cellDate.getDay() === 0;
          const hasSlots = (slotsByDate[cell.key]?.length ?? 0) > 0;
          const availability = outside
            ? 'outside'
            : closed
              ? 'closed'
              : loading
                ? 'loading'
                : hasSlots
                  ? 'available'
                  : 'fully-booked';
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
                  : availability === 'loading'
                    ? 'loading availability'
                    : 'outside the booking window';

          return (
            <button
              aria-label={`${formatLongDate(cell.key)}, ${availabilityLabel}`}
              aria-pressed={selected}
              className={cn(
 `hover-lift relative mx-auto grid size-10 place-items-center rounded-full text-body-md font-semibold transition-colors after:absolute after:-inset-0.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:cursor-not-allowed `,
                selected
                  ? 'bg-primary text-on-primary  hover:bg-primary '
                  : bookable
                    ? 'text-on-surface-variant hover:bg-primary-container hover:text-on-surface '
                    : 'text-outline ',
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
                  className="absolute bottom-1 size-1 rounded-full bg-secondary "
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-outline-variant pt-3 text-label-md font-medium text-muted ">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-primary " />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-surface-container " />
          Closed or full
        </span>
        <span className="ml-auto">Next {BOOKING_WINDOW_DAYS} days</span>
      </div>
    </div>
  );
}
