"use client";

import { useActionState, useState } from "react";
import { createInvitation, type InviteState } from "@/app/actions/invitations";
import { FormAlert } from "@/components/auth/form-alert";
import { Button, Input, Select } from "@/components/ui";
import { roleInfo, type Role } from "@/lib/roles";

/** Üyeler kartındaki davet formu. E-posta gönderilemezse bağlantı kopyalanmak üzere gösterilir. */
export function InviteForm({ roles }: { roles: Role[] }) {
  const [state, formAction, pending] = useActionState<InviteState, FormData>(createInvitation, {});
  const [copied, setCopied] = useState(false);
  const defaultRole = roles.includes("MEMBER") ? "MEMBER" : roles[0];

  async function copy(link: string) {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col gap-3">
      <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <Input
          id="invite-email"
          name="email"
          type="email"
          label="E-posta"
          placeholder="ornek@eposta.com"
          autoComplete="off"
          defaultValue={state.sent ? "" : state.values?.email}
          key={state.sent ? state.sent.link : "form"}
          error={state.errors?.email}
          required
          className="flex-1"
        />
        <Select
          id="invite-role"
          name="role"
          label="Rol"
          defaultValue={state.values?.role ?? defaultRole}
          options={roles.map((r) => ({
            value: r,
            label: roleInfo[r].label,
            description: roleInfo[r].description,
          }))}
          error={state.errors?.role}
          className="sm:w-40"
        />
        <div className="sm:pt-field-label">
          <Button type="submit" disabled={pending} className="w-full sm:w-auto">
            {pending ? "Gönderiliyor…" : "Davet et"}
          </Button>
        </div>
      </form>

      <FormAlert message={state.errors?.form ?? null} />

      {state.sent && (
        <div
          role="status"
          className="border-line bg-surface-2 flex flex-col gap-2 rounded-md border px-2.5 py-2 text-sm"
        >
          <p>
            {state.sent.emailed ? (
              <>
                Davet <strong>{state.sent.email}</strong> adresine gönderildi.
              </>
            ) : (
              <>
                <strong>{state.sent.email}</strong> için davet hazır. E-posta gönderilemedi; bu
                bağlantıyı kendin ilet:
              </>
            )}
          </p>
          <div className="flex items-center gap-2">
            <input
              readOnly
              aria-label="Davet bağlantısı"
              value={state.sent.link}
              onFocus={(e) => e.currentTarget.select()}
              className="border-line bg-surface text-muted h-control-sm min-w-0 flex-1 rounded-md border px-2.5 font-mono text-xs"
            />
            <Button size="sm" variant="secondary" onClick={() => copy(state.sent!.link)}>
              {copied ? "Kopyalandı" : "Kopyala"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
