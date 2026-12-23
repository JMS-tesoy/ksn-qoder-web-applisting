import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

export function SessionNote({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <p className={cn('text-label-md text-muted', className)}>
      {children ?? 'Offers and reservations are saved to your KSN account and stay here when you refresh.'}
    </p>
  );
}
