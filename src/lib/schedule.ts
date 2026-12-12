export const TIME_SLOTS = [
  { value: '09:00', label: '9:00 AM' },
  { value: '10:30', label: '10:30 AM' },
  { value: '13:00', label: '1:00 PM' },
  { value: '14:30', label: '2:30 PM' },
  { value: '16:00', label: '4:00 PM' },
] as const;

export const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const BOOKING_WINDOW_DAYS = 75;

const DAY_MS = 86_400_000;

export type DateAvailability = 'available' | 'closed' | 'fully-booked' | 'outside';

export interface CalendarCell {
  key: string;
  day: number;
  inMonth: boolean;
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

export function toDateKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateKey(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function todayKey() {
  return toDateKey(new Date());
}

export function minBookableDate() {
  return startOfDay(addDays(new Date(), 1));
}

export function maxBookableDate() {
  return startOfDay(addDays(new Date(), BOOKING_WINDOW_DAYS));
}

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function isFullyBooked(key: string) {
  return hashString(`full:${key}`) % 19 === 0;
}

export function getDateAvailability(key: string): DateAvailability {
  const date = startOfDay(parseDateKey(key));
  if (date < minBookableDate() || date > maxBookableDate()) return 'outside';
  if (date.getDay() === 0) return 'closed';
  if (isFullyBooked(key)) return 'fully-booked';
  return 'available';
}

export function isDateBookable(key: string) {
  return getDateAvailability(key) === 'available';
}

export function getAvailableSlots(key: string) {
  if (!isDateBookable(key)) return [] as string[];

  const seed = hashString(`slots:${key}`);
  const blockedCount = seed % 3;
  const blocked = new Set<number>();

  for (let index = 0; index < blockedCount; index += 1) {
    blocked.add(hashString(`${key}:${index}:${seed}`) % TIME_SLOTS.length);
  }

  return TIME_SLOTS.filter((_, index) => !blocked.has(index)).map((slot) => slot.value);
}

export function getCalendarCells(year: number, month: number): CalendarCell[] {
  const first = new Date(year, month, 1);
  const gridStart = addDays(first, -first.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(gridStart, index);
    return {
      key: toDateKey(date),
      day: date.getDate(),
      inMonth: date.getMonth() === month,
    };
  });
}

const monthFormatter = new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' });
const viewingDateFormatter = new Intl.DateTimeFormat('en-PH', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const longDateFormatter = new Intl.DateTimeFormat('en-PH', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});
const monthShortFormatter = new Intl.DateTimeFormat('en-PH', { month: 'short' });
const dayFormatter = new Intl.DateTimeFormat('en-PH', { day: 'numeric' });
const timeFormatter = new Intl.DateTimeFormat('en-PH', {
  hour: 'numeric',
  minute: '2-digit',
});

export function formatMonthLabel(year: number, month: number) {
  return monthFormatter.format(new Date(year, month, 1));
}

export function formatViewingDate(key: string) {
  return viewingDateFormatter.format(parseDateKey(key));
}

export function formatLongDate(key: string) {
  return longDateFormatter.format(parseDateKey(key));
}

export function formatMonthShort(key: string) {
  return monthShortFormatter.format(parseDateKey(key));
}

export function formatDayOfMonth(key: string) {
  return dayFormatter.format(parseDateKey(key));
}

export function formatViewingTime(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return timeFormatter.format(new Date(2000, 0, 1, hour, minute));
}

export function relativeDayLabel(key: string) {
  const difference = Math.round(
    (startOfDay(parseDateKey(key)).getTime() - startOfDay(new Date()).getTime()) / DAY_MS,
  );

  if (difference === 0) return 'Today';
  if (difference === 1) return 'Tomorrow';
  if (difference === -1) return 'Yesterday';
  if (difference > 1) return `In ${difference} days`;
  return `${Math.abs(difference)} days ago`;
}
