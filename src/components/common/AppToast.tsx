import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export type AppToastVariant = 'success' | 'warning' | 'error' | 'info';

interface ToastEntry {
  id: string;
  message: string;
  variant: AppToastVariant;
}

type ToastListener = (entry: ToastEntry) => void;

const listeners = new Set<ToastListener>();

export function inferToastVariant(message: string): AppToastVariant {
  const lower = message.toLowerCase();
  if (message.includes('🚨') || lower.includes('code red') || lower.includes('frozen') || lower.includes('stat ')) {
    return 'error';
  }
  if (message.includes('⚠') || lower.includes('please ') || lower.includes('empty') || lower.includes('rejected') || lower.includes('not supported')) {
    return 'warning';
  }
  if (message.includes('✓') || lower.includes('saved') || lower.includes('dispatched') || lower.includes('passed') || lower.includes('recorded') || lower.includes('verified')) {
    return 'success';
  }
  return 'info';
}

/** Dispatch a non-blocking toast notification from any portal or modal. */
export function showToast(message: string, variant?: AppToastVariant): void {
  const entry: ToastEntry = {
    id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    message,
    variant: variant || inferToastVariant(message)
  };
  listeners.forEach(fn => fn(entry));
}

export const AppToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  useEffect(() => {
    const handler: ToastListener = entry => {
      setToasts(prev => [...prev.slice(-3), entry]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== entry.id));
      }, 4200);
    };
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-4 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map(toast => {
        const tone =
          toast.variant === 'error'
            ? 'bg-rose-950/95 border-rose-500/60 text-rose-100'
            : toast.variant === 'warning'
              ? 'bg-amber-950/95 border-amber-400/60 text-amber-100'
              : toast.variant === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-100'
                : 'bg-slate-900/95 border-teal-500/50 text-slate-100';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3.5 rounded-2xl border shadow-2xl backdrop-blur-xl flex items-start gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 duration-200 ${tone}`}
          >
            {toast.variant === 'error' || toast.variant === 'warning' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            ) : toast.variant === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            ) : (
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-teal-400" />
            )}
            <span className="flex-1 whitespace-pre-line leading-relaxed">{toast.message}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="p-0.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
