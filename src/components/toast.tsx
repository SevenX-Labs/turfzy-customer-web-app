"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { X, CheckCircle, AlertCircle, Info, Trophy, Flame, Coins } from "lucide-react";

export type ToastType = "success" | "error" | "info" | "warning" | "gamification_decay" | "gamification_penalty" | "gamification_success";

export interface Toast {
  id: string;
  message: string;
  description?: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType, description?: string, duration?: number) => void;
  dismiss: (id: string) => void;
  toasts: Toast[];
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, type: ToastType = "info", description?: string, duration = 5000) => {
      const id = Math.random().toString(36).substring(2, 9);
      const newToast: Toast = { id, message, description, type, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          dismiss(id);
        }, duration);
      }
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss, toasts }}>
      {children}
      <ToastContainer toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

function ToastContainer({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: string) => void }) {
  return (
    <div className="pointer-events-none fixed bottom-20 left-4 right-4 z-[9999] flex flex-col gap-3 sm:left-auto sm:right-5 sm:w-full sm:max-w-sm lg:bottom-5">
      {toasts.map((t) => {
        let bgColor = "bg-surface border-line text-ink";
        let Icon = Info;
        let iconColor = "text-info bg-info/10";

        if (t.type === "success") {
          bgColor = "bg-surface border-brand/30 text-ink";
          Icon = CheckCircle;
          iconColor = "text-brand-deep bg-brand-soft";
        } else if (t.type === "error") {
          bgColor = "bg-surface border-error/30 text-ink";
          Icon = AlertCircle;
          iconColor = "text-error bg-error/10";
        } else if (t.type === "warning") {
          bgColor = "bg-surface border-warning/35 text-ink";
          Icon = AlertCircle;
          iconColor = "text-warning bg-warning/10";
        } else if (t.type === "gamification_success") {
          bgColor = "bg-brand-soft border-brand/30 text-ink";
          Icon = Trophy;
          iconColor = "text-brand-deep bg-surface";
        } else if (t.type === "gamification_decay") {
          bgColor = "bg-surface border-warning/40 text-ink";
          Icon = Flame;
          iconColor = "text-warning bg-warning/10";
        } else if (t.type === "gamification_penalty") {
          bgColor = "bg-surface border-error/35 text-ink";
          Icon = Coins;
          iconColor = "text-error bg-error/10";
        }

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex w-full items-start gap-3 rounded-2xl border p-4 shadow-sm transition-transform duration-150 animate-rise ${bgColor}`}
            role="alert"
          >
            <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconColor}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-5 text-ink">{t.message}</p>
              {t.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink-muted transition hover:bg-canvas hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
