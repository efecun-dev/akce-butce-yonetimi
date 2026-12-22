"use client";

import { useState, useTransition } from "react";
import { changeMemberRole, removeMember, type ActionResult } from "@/app/actions/members";
import { Avatar, Badge, Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import { assignableRoles, canManageMember, roleInfo, type Role } from "@/lib/roles";

export type MemberRow = {
  id: string;
  role: Role;
  user: { id: string; name: string; email: string; image: string | null };
};

type Props = { members: MemberRow[]; currentUserId: string; currentRole: Role };

/** Üye listesi: rol değiştirme ve alandan çıkarma (yetki varsa) */
export function MembersList({ members, currentUserId, currentRole }: Props) {
  return (
    <ul className="divide-line flex flex-col divide-y">
      {members.map((member) => (
        <MemberItem
          key={member.id}
          member={member}
          isSelf={member.user.id === currentUserId}
          actorRole={currentRole}
        />
      ))}
    </ul>
  );
}

function MemberItem({
  member,
  isSelf,
  actorRole,
}: {
  member: MemberRow;
  isSelf: boolean;
  actorRole: Role;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const manageable = canManageMember(actorRole, member.role, isSelf);
  const options = assignableRoles(actorRole);

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
      setConfirming(false);
    });
  }

  return (
    <li className={cn("flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0", pending && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={member.user.name} image={member.user.image} size={30} />
        <div className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="flex items-center gap-2 text-sm font-medium">
            <span className="truncate">{member.user.name}</span>
            {isSelf && <span className="text-muted shrink-0 text-xs font-normal">(sen)</span>}
          </span>
          <span className="text-muted truncate text-xs">{member.user.email}</span>
        </div>

        <div className="flex items-center gap-2">
          {manageable ? (
            <div className="relative">
              <select
                aria-label={`${member.user.name} için rol`}
                value={member.role}
                disabled={pending}
                onChange={(e) => run(() => changeMemberRole(member.id, e.target.value))}
                className="border-line bg-surface-2 hover:bg-surface focus-visible:outline-primary h-control-sm appearance-none rounded-md border pr-7 pl-2.5 text-xs font-medium transition focus-visible:outline-2"
              >
                {options.map((role) => (
                  <option key={role} value={role}>
                    {roleInfo[role].label}
                  </option>
                ))}
              </select>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="text-muted pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </div>
          ) : (
            <Badge tone={member.role === "OWNER" ? "income" : "neutral"}>
              {roleInfo[member.role].label}
            </Badge>
          )}

          {manageable &&
            (confirming ? (
              <>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={pending}
                  onClick={() => run(() => removeMember(member.id))}
                >
                  Çıkar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                  Vazgeç
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                aria-label={`${member.user.name} adlı üyeyi alandan çıkar`}
                onClick={() => setConfirming(true)}
              >
                Çıkar
              </Button>
            ))}
        </div>
      </div>
      {error && (
        <p role="alert" className="text-error text-xs">
          {error}
        </p>
      )}
    </li>
  );
}
