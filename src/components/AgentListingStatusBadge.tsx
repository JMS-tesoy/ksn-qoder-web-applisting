import type { AgentListingStatus } from '../types';
import { cn } from '../lib/utils';

const STATUS_META: Record<
  AgentListingStatus,
  { label: string; className: string; dotClassName: string }
> = {
  active: {
    label: 'Live',
    className: 'bg-primary-container text-on-primary-container',
    dotClassName: 'bg-primary',
  },
  draft: {
    label: 'Draft',
    className: 'bg-surface-container text-on-surface-variant',
    dotClassName: 'bg-outline',
  },
  paused: {
    label: 'Paused',
    className: 'bg-secondary-container text-on-secondary-container',
    dotClassName: 'bg-secondary',
  },
  sold: {
    label: 'Sold',
    className: 'bg-primary text-on-primary',
    dotClassName: 'bg-on-primary',
  },
};

export function AgentListingStatusBadge({
  status,
  className,
}: {
  status: AgentListingStatus;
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
      {meta.label}
    </span>
  );
}
