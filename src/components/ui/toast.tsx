"use client";

import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { AlertIcon, CheckIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

const VISIBLE_MS = 4000;
/** Uyarı da varsa okumaya yetecek kadar uzun durur */
const WARNING_MS = 8000;

export type ToastWarning = { status: "near" | "over"; text: string };
type ShowToast = (message: string, warning?: ToastWarning) => void;

const ToastContext = createContext<ShowToast>(() => {});

/** Kısa süre görünen onay bildirimi: const toast = useToast(); toast("Kaydedildi"). İkinci değer altına uyarı ekler. */
export const useToast = () => use(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    warning?: ToastWarning;
  } | null>(null);
  const show = useCallback<ShowToast>(
    (message, warning) => setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message, warning })),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.warning ? WARNING_MS : VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      {/* Ekran okuyucu duyurabilsin diye kapsayıcı hep sayfada durur */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(8rem+env(safe-area-inset-bottom))] z-50 flex justify-center md:right-6 md:bottom-6 md:left-auto"
      >
        {toast && (
          <div
            key={toast.id}
            className="border-line bg-surface animate-toast flex flex-col gap-1 rounded-md border px-3 py-2 text-sm shadow-lg"
          >
            <span className="flex items-center gap-2">
              <CheckIcon width={16} height={16} className="text-primary shrink-0" />
              {toast.message}
            </span>
            {toast.warning && <WarningLine {...toast.warning} />}
          </div>
        )}
      </div>
    </ToastContext>
  );
}

/** İkonlu, renkli uyarı satırı: limite yaklaşıldı ya da limit aşıldı */
export function WarningLine({ status, text }: ToastWarning) {
  return (
    <span
      className={cn(
        "flex items-center gap-2 text-sm font-medium",
        status === "over" ? "text-error" : "text-warn",
      )}
    >
      <AlertIcon width={16} height={16} className="shrink-0" />
      {text}
    </span>
  );
}
