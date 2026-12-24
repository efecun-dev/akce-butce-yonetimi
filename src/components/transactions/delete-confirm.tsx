"use client";

import { useState, useTransition } from "react";
import { removeTransaction } from "@/app/actions/transactions";
import { Button, useToast } from "@/components/ui";

type DeleteConfirmProps = { id: string; onCancel: () => void; onDone: () => void };

/** Düzenleme penceresinde düğmelerin yerine geçen silme onayı */
export function DeleteConfirm({ id, onCancel, onDone }: DeleteConfirmProps) {
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const result = await removeTransaction(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast("İşlem silindi");
      onDone();
    });
  }

  return (
    <div className="border-line mt-1 flex flex-col gap-2 border-t pt-3">
      <p className="text-sm">
        <span className="font-medium">Bu işlem silinsin mi?</span>{" "}
        <span className="text-muted">Geri alınamaz; hesap bakiyesi yeniden hesaplanır.</span>
      </p>
      {error && (
        <p role="alert" className="text-error text-sm">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {/* "Sil" düğmesi kaybolunca odak güvenli seçeneğe geçer */}
        <Button autoFocus variant="ghost" disabled={pending} onClick={onCancel}>
          Vazgeç
        </Button>
        <Button variant="danger" disabled={pending} onClick={handleDelete}>
          {pending ? "Siliniyor…" : "Evet, sil"}
        </Button>
      </div>
    </div>
  );
}
