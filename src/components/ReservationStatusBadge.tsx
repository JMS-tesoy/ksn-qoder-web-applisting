import type { ReservationStatus } from '../types';
import { cn } from '../lib/utils';

const STATUS_META: Record<
  ReservationStatus,
  { label: string; className: string; dotClassName: string }
> = {
  reserved: {
    label: 'Reserved',
    className:
      'border-forest/20 bg-forest/[0.07] text-forest dark:border-sun/25 dark:bg-sun/10 dark:text-sun',
    dotClassName: 'bg-forest dark:bg-sun',
  },
  'due-diligence': {
    label: 'Verifying documents',
    className:
      'border-clay/20 bg-clay/[0.08] text-clay dark:border-clay/25 dark:bg-clay/10 dark:text-[#E7A88D]',
    dotClassName: 'bg-clay',
  },
  payments: {
    label: 'Down payment',
    className:
      'border-forest/20 bg-forest/[0.07] text-forest dark:border-sun/25 dark:bg-sun/10 dark:text-sun',
    dotClassName: 'bg-forest dark:bg-sun',
  },
  completed: {
    label: 'Turned over',
    className:
      'border-ink/10 bg-ink/[0.04] text-ink/55 dark:border-white/10 dark:bg-white/[0.05] dark:text-canvas/50',
    dotClassName: 'bg-moss dark:bg-sage',
  },
  cancelled: {
    label: 'Released',
    className:
      'border-ink/10 bg-transparent text-ink/40 dark:border-white/10 dark:text-canvas/35',
    dotClassName: 'bg-ink/25 dark:bg-canvas/25',
  },
};

export function ReservationStatusBadge({
  status,
  className,
}: {
  status: ReservationStatus;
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
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', meta.dotClassName)} />
      {meta.label}
    </span>
  );
}
