"use client";

import { useState, useTransition } from "react";
import { deleteAccount, setAccountArchived } from "@/app/actions/accounts";
import type { ActionResult } from "@/app/actions/members";
import { Amount, Button, Dialog } from "@/components/ui";
import { cn } from "@/lib/cn";
import { accountTypeInfo } from "@/lib/account-schema";
import type { AccountSummary } from "@/lib/accounts";
import { AccountForm } from "./account-form";
import { AccountBadge } from "./account-type-icon";

/** Hesap satırları; yetkisi olana düzenleme, arşivleme ve silme düğmeleri */
export function AccountList({
  accounts,
  canEdit,
}: {
  accounts: AccountSummary[];
  canEdit: boolean;
}) {
  return (
    <ul className="divide-line flex flex-col divide-y">
      {accounts.map((account) => (
        <AccountItem key={account.id} account={account} canEdit={canEdit} />
      ))}
    </ul>
  );
}

function AccountItem({ account, canEdit }: { account: AccountSummary; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { name, type, color, isArchived, hasTransactions } = account;
  const isDebt = Number(account.balance) < 0;

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
      setConfirming(false);
    });
  }

  return (
    <li
      className={cn("flex flex-col gap-1.5 py-2.5 first:pt-0 last:pb-0", pending && "opacity-60")}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <AccountBadge type={type} color={color} />
        <div className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-sm font-medium">{name}</span>
          <span className="text-muted text-xs">{accountTypeInfo[type].label}</span>
        </div>
        <Amount
          value={account.balance}
          tone={isDebt ? "expense" : "neutral"}
          className={cn("text-sm font-semibold", isArchived && "text-muted")}
        />

        {canEdit && (
          <div className="flex w-full justify-end gap-1 sm:w-auto">
            {confirming ? (
              <>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={pending}
                  onClick={() => run(() => deleteAccount(account.id))}
                >
                  Evet, sil
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                  Vazgeç
                </Button>
              </>
            ) : (
              <>
                {!isArchived && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`${name} hesabını düzenle`}
                    onClick={() => setEditing(true)}
                  >
                    Düzenle
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  aria-label={
                    isArchived ? `${name} hesabını arşivden çıkar` : `${name} hesabını arşivle`
                  }
                  onClick={() => run(() => setAccountArchived(account.id, !isArchived))}
                >
                  {isArchived ? "Arşivden çıkar" : "Arşivle"}
                </Button>
                {!hasTransactions && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`${name} hesabını sil`}
                    onClick={() => setConfirming(true)}
                  >
                    Sil
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="text-error text-xs">
          {error}
        </p>
      )}

      <Dialog open={editing} onClose={() => setEditing(false)} title="Hesabı düzenle">
        <AccountForm account={account} onDone={() => setEditing(false)} />
      </Dialog>
    </li>
  );
}
