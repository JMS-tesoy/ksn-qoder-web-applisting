import type { ViewingStatus } from '../types';
import { cn } from '../lib/utils';

const STATUS_META: Record<
  ViewingStatus,
  { label: string; className: string; dotClassName: string }
> = {
  requested: {
    label: 'Awaiting confirmation',
    className: 'bg-secondary-container text-on-secondary-container',
    dotClassName: 'bg-secondary',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'bg-primary-container text-on-primary-container',
    dotClassName: 'bg-primary',
  },
  completed: {
    label: 'Completed',
    className: 'bg-surface-container text-on-surface-variant',
    dotClassName: 'bg-outline',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-error-container text-on-error-container',
    dotClassName: 'bg-error',
  },
};

export function ViewingStatusBadge({
  status,
  label,
  className,
}: {
  status: ViewingStatus;
  label?: string;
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
      <span className={cn('size-1.5 rounded-full', meta.dotClassName)} aria-hidden="true" />
      {label ?? meta.label}
    </span>
  );
}
