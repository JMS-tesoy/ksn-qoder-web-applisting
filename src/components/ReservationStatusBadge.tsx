import type { ReservationStatus } from '../types';
import { cn } from '../lib/utils';

const STATUS_META: Record<
  ReservationStatus,
  { label: string; className: string; dotClassName: string }
> = {
  reserved: {
    label: 'Reserved',
    className: 'bg-primary-container text-on-primary-container',
    dotClassName: 'bg-primary',
  },
 'due-diligence': {
    label: 'Verifying documents',
    className: 'bg-secondary-container text-on-secondary-container',
    dotClassName: 'bg-secondary',
  },
  payments: {
    label: 'Down payment',
    className: 'bg-primary-container text-on-primary-container',
    dotClassName: 'bg-primary',
  },
  completed: {
    label: 'Turned over',
    className: 'bg-surface-container text-on-surface-variant',
    dotClassName: 'bg-outline',
  },
  cancelled: {
    label: 'Released',
    className: 'bg-error-container text-on-error-container',
    dotClassName: 'bg-error',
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
 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label-sm font-semibold uppercase',
        meta.className,
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', meta.dotClassName)} />
      {meta.label}
    </span>
  );
}
