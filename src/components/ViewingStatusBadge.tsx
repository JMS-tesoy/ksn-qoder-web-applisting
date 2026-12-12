import type { ViewingStatus } from '../types';
import { cn } from '../lib/utils';

const STATUS_META: Record<
  ViewingStatus,
  { label: string; className: string; dotClassName: string }
> = {
  requested: {
    label: 'Awaiting confirmation',
    className:
      'border-clay/20 bg-clay/[0.08] text-clay dark:border-clay/25 dark:bg-clay/10 dark:text-[#E7A88D]',
    dotClassName: 'bg-clay',
  },
  confirmed: {
    label: 'Confirmed',
    className:
      'border-forest/20 bg-forest/[0.07] text-forest dark:border-sun/25 dark:bg-sun/10 dark:text-sun',
    dotClassName: 'bg-forest dark:bg-sun',
  },
  completed: {
    label: 'Completed',
    className:
      'border-ink/10 bg-ink/[0.04] text-ink/55 dark:border-white/10 dark:bg-white/[0.05] dark:text-canvas/50',
    dotClassName: 'bg-moss dark:bg-sage',
  },
  cancelled: {
    label: 'Cancelled',
    className:
      'border-ink/10 bg-transparent text-ink/40 dark:border-white/10 dark:text-canvas/35',
    dotClassName: 'bg-ink/25 dark:bg-canvas/25',
  },
};

export function ViewingStatusBadge({
  status,
  className,
}: {
  status: ViewingStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em]',
        meta.className,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dotClassName)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
