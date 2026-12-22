"use client";

import { useState, useTransition } from "react";
import { leaveWorkspace } from "@/app/actions/members";
import { Button } from "@/components/ui";

/** Alandan ayrılma; iki adımlı onay ister */
export function LeaveWorkspace({ workspaceName }: { workspaceName: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function leave() {
    setError(null);
    startTransition(async () => {
      // Başarılı olursa sunucu /panel'e yönlendirir; buraya yalnızca hata döner
      const result = await leaveWorkspace();
      if (!result.ok) setError(result.error);
      setConfirming(false);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted text-sm">
          {confirming
            ? `“${workspaceName}” alanına bir daha ancak davetle girebilirsin.`
            : "Alandan ayrılırsan bu alanın verilerini artık göremezsin."}
        </p>
        <div className="flex gap-2">
          {confirming ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                Vazgeç
              </Button>
              <Button variant="danger" size="sm" disabled={pending} onClick={leave}>
                {pending ? "Ayrılınıyor…" : "Evet, ayrıl"}
              </Button>
            </>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setConfirming(true)}>
              Alandan ayrıl
            </Button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="text-error text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
