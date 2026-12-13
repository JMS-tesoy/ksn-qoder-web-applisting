import type { ReactNode } from 'react';

export function MobileBottomBar({ left, children }: { left: ReactNode; children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] border-t border-outline-variant bg-surface px-4 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pt-2.5 lg:hidden">
      <div className="mx-auto flex max-w-md items-center gap-3">
        <div className="min-w-0 shrink">{left}</div>
        <div className="flex flex-1 items-center justify-end gap-2">{children}</div>
      </div>
    </div>
  );
}
