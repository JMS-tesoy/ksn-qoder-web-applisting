import type { AgentListingStatus } from '../types';
import { cn } from '../lib/utils';

const STATUS_META: Record<
  AgentListingStatus,
  { label: string; className: string; dotClassName: string }
> = {
  active: {
    label: 'Live',
    className:
      'border-forest/20 bg-forest/[0.07] text-forest dark:border-sun/25 dark:bg-sun/10 dark:text-sun',
    dotClassName: 'bg-forest dark:bg-sun',
  },
  draft: {
    label: 'Draft',
    className:
      'border-ink/12 bg-ink/[0.04] text-ink/55 dark:border-white/12 dark:bg-white/[0.06] dark:text-canvas/50',
    dotClassName: 'bg-ink/35 dark:bg-canvas/35',
  },
  paused: {
    label: 'Paused',
    className:
      'border-clay/20 bg-clay/[0.08] text-clay dark:border-clay/25 dark:bg-clay/10 dark:text-[#E7A88D]',
    dotClassName: 'bg-clay',
  },
  sold: {
    label: 'Sold',
    className:
      'border-forest/25 bg-forest px-2.5 text-canvas dark:border-sun dark:bg-sun dark:text-forest-950',
    dotClassName: 'bg-sun dark:bg-forest-950',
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
