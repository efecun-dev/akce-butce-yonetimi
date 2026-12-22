"use client";

import { useActionState } from "react";
import { renameWorkspace, type RenameWorkspaceState } from "@/app/actions/members";
import { Button, Input } from "@/components/ui";

/** Alan adını değiştirme formu; yetkisi olmayan kullanıcıda salt okunur */
export function WorkspaceNameForm({ name, canEdit }: { name: string; canEdit: boolean }) {
  const [state, formAction, pending] = useActionState<RenameWorkspaceState, FormData>(
    renameWorkspace,
    {},
  );

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <Input
        id="workspace-name"
        name="name"
        label="Alanın adı"
        defaultValue={state.name ?? name}
        key={state.name ?? name}
        error={state.error}
        hint={canEdit ? undefined : "Adı yalnızca sahip ve yöneticiler değiştirebilir."}
        readOnly={!canEdit}
        maxLength={60}
        required
        className="flex-1"
      />
      {canEdit && (
        <div className="sm:pt-field-label flex items-center gap-3">
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "Kaydediliyor…" : "Kaydet"}
          </Button>
          {state.saved && !pending && (
            <span role="status" className="text-income text-sm">
              Kaydedildi
            </span>
          )}
        </div>
      )}
    </form>
  );
}
