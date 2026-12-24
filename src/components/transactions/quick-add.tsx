"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PlusIcon } from "@/components/icons";
import { Button, Dialog } from "@/components/ui";
import type { EntryFormData } from "@/lib/transactions";
import { EntryForm } from "./entry-form";

type QuickAddProps = {
  /** Masaüstünde yan menü düğmesi, mobilde sağ altta yuvarlak düğme */
  variant: "sidebar" | "floating";
  data: EntryFormData;
  /** Hesabı olmayan alanda hesap eklemeye yönlendirilebilir mi */
  canAddAccount: boolean;
};

/** Her sayfadan açılan "İşlem ekle" düğmesi. Klavye kısayolu: N */
export function QuickAdd({ variant, data, canAddAccount }: QuickAddProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "n" || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      // Yazı yazılırken ya da başka pencere açıkken çalışmaz; yalnızca görünen düğme yanıt verir
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable], [role=combobox]")) return;
      if (document.querySelector("dialog[open], :popover-open")) return;
      if (!ref.current?.checkVisibility()) return;
      event.preventDefault();
      setOpen(true);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      {variant === "sidebar" ? (
        <Button
          ref={ref}
          onClick={() => setOpen(true)}
          aria-keyshortcuts="N"
          title="Kısayol: N"
          className="w-full"
        >
          <PlusIcon width={16} height={16} />
          İşlem ekle
        </Button>
      ) : (
        <button
          ref={ref}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="İşlem ekle"
          className="bg-primary text-primary-fg focus-visible:outline-primary fixed right-4 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 flex size-12 items-center justify-center rounded-full shadow-lg transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 md:hidden"
        >
          <PlusIcon width={22} height={22} />
        </button>
      )}

      <Dialog open={open} onClose={close} title="İşlem ekle">
        {data.accounts.length > 0 ? (
          <EntryForm data={data} onDone={close} />
        ) : (
          <NoAccount canAddAccount={canAddAccount} onDone={close} />
        )}
      </Dialog>
    </>
  );
}

function NoAccount({ canAddAccount, onDone }: { canAddAccount: boolean; onDone: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted text-sm">
        {canAddAccount
          ? "Her işlem bir hesaba yazılır. Önce banka hesabını, nakdini ya da kartını ekle."
          : "Her işlem bir hesaba yazılır. Alanın sahibi ya da yöneticisi hesap ekleyince işlem girebilirsin."}
      </p>
      {canAddAccount && (
        <Link
          href="/hesaplar"
          onClick={onDone}
          className="bg-primary text-primary-fg h-control flex items-center rounded-md px-3.5 text-sm font-semibold transition hover:brightness-110"
        >
          Hesaplar sayfasına git
        </Link>
      )}
    </div>
  );
}
