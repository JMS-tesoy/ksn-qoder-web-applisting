import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  className?: string;
}

export function Modal({ open, onClose, children, label, className }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
    };

    document.addEventListener('keydown', handleKeyDown);
    const timer = window.setTimeout(() => panelRef.current?.focus(), 30);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
      previousFocus?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
      <button
        aria-label="Close dialog"
        className="absolute inset-0 cursor-default bg-forest-950/65 backdrop-blur-[3px] animate-fade-in"
        onClick={onClose}
        tabIndex={-1}
        type="button"
      />
      <div
        aria-label={label}
        aria-modal="true"
        className={cn(
          'relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[2rem] bg-canvas pb-[env(safe-area-inset-bottom)] shadow-2xl animate-sheet-up sm:max-w-lg sm:rounded-[2rem] sm:pb-0 sm:animate-scale-in dark:bg-night-card',
          className,
        )}
        ref={panelRef}
        role="dialog"
        tabIndex={-1}
      >
        <button
          aria-label="Close dialog"
          className="absolute right-4 top-4 z-20 grid size-9 place-items-center rounded-full border border-ink/10 bg-canvas/80 text-ink/60 backdrop-blur transition hover:border-ink/20 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:bg-night-card/80 dark:text-white/60 dark:hover:text-white"
          onClick={onClose}
          type="button"
        >
          <X className="size-4" strokeWidth={1.8} />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}
