"use client";

import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { CheckIcon } from "@/components/icons";

const VISIBLE_MS = 4000;

const ToastContext = createContext<(message: string) => void>(() => {});

/** Kısa süre görünen onay bildirimi: const toast = useToast(); toast("Kaydedildi") */
export const useToast = () => use(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const show = useCallback(
    (message: string) => setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message })),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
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
            className="border-line bg-surface animate-toast flex items-center gap-2 rounded-md border px-3 py-2 text-sm shadow-lg"
          >
            <CheckIcon width={16} height={16} className="text-primary shrink-0" />
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
