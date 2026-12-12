import type { OfferStatus } from '../types';
import { cn } from '../lib/utils';
import { OFFER_STATUS_META } from '../lib/offers';

export function OfferStatusBadge({
  status,
  className,
}: {
  status: OfferStatus;
  className?: string;
}) {
  const meta = OFFER_STATUS_META[status];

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
