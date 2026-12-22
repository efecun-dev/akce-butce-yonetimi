"use client";

import { useState, useTransition } from "react";
import { addDefaultCategories } from "@/app/actions/categories";
import { Button } from "@/components/ui";

/** Kategorisi olmayan alana hazır seti ekler */
export function AddDefaultsButton() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-3 flex flex-col items-center gap-2">
      <Button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await addDefaultCategories();
            setError(result.ok ? null : result.error);
          })
        }
      >
        {pending ? "Ekleniyor…" : "Hazır kategorileri ekle"}
      </Button>
      {error && (
        <p role="alert" className="text-error text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
