"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/app/actions/members";
import { Button, useToast } from "@/components/ui";

type DeleteConfirmProps = {
  question: string;
  description: string;
  /** Silinince çıkan bildirim */
  doneMessage: string;
  onDelete: () => Promise<ActionResult>;
  onCancel: () => void;
  onDone: () => void;
};

/** Düzenleme penceresinde düğmelerin yerine geçen silme onayı */
export function DeleteConfirm({
  question,
  description,
  doneMessage,
  onDelete,
  onCancel,
  onDone,
}: DeleteConfirmProps) {
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const result = await onDelete();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast(doneMessage);
      onDone();
    });
  }

  return (
    <div className="border-line mt-1 flex flex-col gap-2 border-t pt-3">
      <p className="text-sm">
        <span className="font-medium">{question}</span>{" "}
        <span className="text-muted">{description}</span>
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
