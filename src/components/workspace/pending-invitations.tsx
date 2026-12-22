"use client";

import { useState, useTransition } from "react";
import { revokeInvitation } from "@/app/actions/invitations";
import { Badge, Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import { roleInfo, type Role } from "@/lib/roles";

export type PendingInvitation = {
  id: string;
  email: string;
  role: Role;
  expiresLabel: string;
  invitedBy: string | null;
};

/** Kabul edilmemiş davetler ve iptal düğmesi */
export function PendingInvitations({ invitations }: { invitations: PendingInvitation[] }) {
  if (invitations.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-muted text-xs font-medium">Bekleyen davetler</h3>
      <ul className="divide-line flex flex-col divide-y">
        {invitations.map((invitation) => (
          <InvitationItem key={invitation.id} invitation={invitation} />
        ))}
      </ul>
    </div>
  );
}

function InvitationItem({ invitation }: { invitation: PendingInvitation }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <li className={cn("flex flex-col gap-1 py-2.5", pending && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-sm font-medium">{invitation.email}</span>
          <span className="text-muted text-xs">
            {invitation.expiresLabel} tarihine kadar geçerli
            {invitation.invitedBy ? ` · ${invitation.invitedBy} davet etti` : ""}
          </span>
        </div>
        <Badge>{roleInfo[invitation.role].label}</Badge>
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          aria-label={`${invitation.email} davetini iptal et`}
          onClick={() =>
            startTransition(async () => {
              const result = await revokeInvitation(invitation.id);
              setError(result.ok ? null : result.error);
            })
          }
        >
          İptal et
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-error text-xs">
          {error}
        </p>
      )}
    </li>
  );
}
