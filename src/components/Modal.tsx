import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Dialog } from './Dialog';
import { IconButton } from './IconButton';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  className?: string;
}

export function Modal({ open, onClose, children, label, className }: ModalProps) {
  return (
    <Dialog
      ariaLabel={label}
      onClose={onClose}
      open={open}
      overlayClassName="z-[130] sm:items-center sm:p-6"
      panelClassName={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-outline-variant bg-surface pb-[env(safe-area-inset-bottom)] shadow-sheet animate-sheet-up sm:max-w-lg sm:rounded-3xl sm:pb-0 sm:animate-fade-in ${className ?? ''}`}
    >
      <IconButton
        className="absolute right-3 top-3 z-20 border border-outline-variant bg-surface/80 hover:border-primary"
        label="Close dialog"
        onClick={onClose}
      >
        <X className="size-4" strokeWidth={1.8} />
      </IconButton>
      <div
        aria-hidden="true"
        className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-outline-variant sm:hidden"
      />
      {children}
    </Dialog>
  );
}
