import type { LeadStatus } from '../types';
import { cn } from '../lib/utils';
import { LEAD_STATUS_META } from '../lib/leads';

export function LeadStatusBadge({
  status,
  className,
}: {
  status: LeadStatus;
  className?: string;
}) {
  const meta = LEAD_STATUS_META[status];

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
