'use client';

import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ToastInput {
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface ToastContextValue {
  showToast: (toast: ToastInput) => void;
}

interface ToastItem extends ToastInput {
  id: string;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const TOAST_DURATION_MS = 4500;

const toastStyleByType: Record<
  ToastInput['type'],
  { container: string; iconColor: string; Icon: typeof CheckCircle2 }
> = {
  success: {
    container: 'bg-[#FFFFFF] border-[#C9EBD3] text-[#1D1D1F]',
    iconColor: 'text-[#1D7A34]',
    Icon: CheckCircle2,
  },
  error: {
    container: 'bg-[#FFFFFF] border-[#F6C8C8] text-[#1D1D1F]',
    iconColor: 'text-[#C62828]',
    Icon: AlertCircle,
  },
  info: {
    container: 'bg-[#FFFFFF] border-[#C7DBFF] text-[#1D1D1F]',
    iconColor: 'text-[#0C47BD]',
    Icon: Info,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const timersRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  const dismissToast = React.useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = React.useCallback(
    (toast: ToastInput) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);

      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, TOAST_DURATION_MS);

      timersRef.current.set(id, timer);
    },
    []
  );

  React.useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const value = React.useMemo<ToastContextValue>(
    () => ({ showToast }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2.5 sm:w-full sm:max-w-sm"
      >
        {toasts.map((toast) => {
          const { container, iconColor, Icon } = toastStyleByType[toast.type];
          return (
            <div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-[0_12px_32px_rgba(0,0,0,0.08)]',
                container
              )}
            >
              <Icon
                className={cn('mt-0.5 h-5 w-5 shrink-0', iconColor)}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1D1D1F]">
                  {toast.title}
                </p>
                {toast.description ? (
                  <p className="mt-0.5 text-sm text-[#6E6E73] leading-snug">
                    {toast.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
                className="inline-flex items-center justify-center min-h-11 min-w-11 -mr-2 -my-2 rounded-xl text-[#6E6E73] touch-manipulation transition-[background-color,color,transform] duration-100 ease-out hover:text-[#1D1D1F] hover:bg-[#F5F5F7] active:scale-[0.97] shrink-0"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast harus digunakan di dalam ToastProvider.');
  }
  return ctx;
}
