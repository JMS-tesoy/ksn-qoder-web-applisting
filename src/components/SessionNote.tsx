import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

export function SessionNote({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <p className={cn('text-label-md text-muted', className)}>
      {children ?? 'Demo session — offers and reservations stay in this browser tab only.'}
    </p>
  );
}
