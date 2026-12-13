import { cn } from '../lib/utils';

export function SessionNote({ className }: { className?: string }) {
  return (
    <p className={cn('text-label-md text-muted', className)}>
      Demo session — this prototype stores data only in this browser tab.
    </p>
  );
}
