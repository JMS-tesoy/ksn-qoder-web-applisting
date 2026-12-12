import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../lib/utils';

type ToastTone = 'success' | 'info';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, number>());
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      counter.current += 1;
      const id = counter.current;
      setToasts((current) => [...current.slice(-2), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
        timers.current.delete(id);
      }, 3800);
      timers.current.set(id, timer);
    },
    [],
  );

  useEffect(() => {
    const activeTimers = timers.current;
    return () => activeTimers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-[120] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:items-end sm:px-0 lg:bottom-6"
      >
        {toasts.map((toast) => (
          <div
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-ink/10 bg-white/95 p-3.5 pr-2.5 text-ink shadow-card backdrop-blur-xl animate-fade-up dark:border-white/10 dark:bg-night-raised/95 dark:text-canvas"
            key={toast.id}
            role="status"
          >
            <span
              className={cn(
                'grid size-9 shrink-0 place-items-center rounded-full',
                toast.tone === 'success'
                  ? 'bg-forest/10 text-forest dark:bg-sun/10 dark:text-sun'
                  : 'bg-clay/10 text-clay',
              )}
            >
              {toast.tone === 'success' ? (
                <CheckCircle2 className="size-[18px]" strokeWidth={1.9} />
              ) : (
                <Info className="size-[18px]" strokeWidth={1.9} />
              )}
            </span>
            <p className="flex-1 text-sm font-medium leading-snug">{toast.message}</p>
            <button
              aria-label="Dismiss notification"
              className="grid size-8 place-items-center rounded-full text-ink/40 transition hover:bg-ink/5 hover:text-ink dark:text-white/40 dark:hover:bg-white/5 dark:hover:text-white"
              onClick={() => dismiss(toast.id)}
              type="button"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
