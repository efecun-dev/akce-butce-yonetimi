"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { CloseIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

/**
 * Ekranın ortasında açılan pencere (tarayıcının <dialog> öğesi).
 * Odak içeride kalır, kapanınca açan düğmeye döner; Esc ve dışarı tıklama kapatır.
 * Açılınca data-autofocus verilen alan, yoksa ilk düğme odaklanır.
 * İçerik yalnızca açıkken çizilir, böylece form her açılışta sıfırdan başlar.
 */
export function Dialog({ open, onClose, title, description, children, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      // İçeride basılıp dışarıda bırakılan tıklama (metin seçerken) pencereyi kapatmaz
      onPointerDown={(e) => (pressedOutside.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (pressedOutside.current && e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "border-line bg-surface text-text m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg border shadow-lg backdrop:bg-black/60",
        className,
      )}
    >
      {open && (
        <div className="p-4 sm:p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 id={titleId} className="font-display text-base font-semibold">
                {title}
              </h2>
              {description && <p className="text-muted mt-0.5 text-sm">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="text-muted hover:bg-surface-2 hover:text-text focus-visible:outline-primary size-control-sm -mt-1 -mr-1 flex shrink-0 items-center justify-center rounded-md transition focus-visible:outline-2"
            >
              <CloseIcon width={16} height={16} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
