import type { ReactNode, RefObject } from 'react';
import { cn } from '../../lib/utils';
import { Dialog } from '../Dialog';

interface MobileSheetProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  ariaLabel?: string;
  labelledBy?: string;
  initialFocusRef?: RefObject<HTMLElement>;
  closeOnBackdrop?: boolean;
  panelClassName?: string;
}

export function MobileSheet({
  open,
  onClose,
  children,
  ariaLabel,
  labelledBy,
  initialFocusRef,
  closeOnBackdrop = true,
  panelClassName,
}: MobileSheetProps) {
  return (
    <Dialog
      ariaLabel={ariaLabel}
      closeOnBackdrop={closeOnBackdrop}
      initialFocusRef={initialFocusRef}
      labelledBy={labelledBy}
      onClose={onClose}
      open={open}
      overlayClassName="lg:hidden"
      panelClassName={cn(
        'relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border-t border-outline-variant bg-surface pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-sheet animate-sheet-up',
        panelClassName,
      )}
    >
      <div
        aria-hidden="true"
        className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-outline-variant"
      />
      {children}
    </Dialog>
  );
}
