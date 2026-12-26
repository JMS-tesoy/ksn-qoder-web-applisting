import type { ReactNode } from 'react';

export function MobileBottomBar({
  left,
  actions,
  children,
}: {
  left: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] border-t border-outline-variant bg-surface px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5 lg:hidden">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">{left}</div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
        <div className="mt-2.5 flex items-center gap-2 [&>*]:flex-1">{children}</div>
      </div>
    </div>
  );
}
