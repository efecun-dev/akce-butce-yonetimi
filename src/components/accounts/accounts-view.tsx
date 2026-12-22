import { Amount, Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { listAccounts } from "@/lib/accounts";
import { can } from "@/lib/roles";
import { getWorkspaceContext } from "@/lib/workspaces";
import { AccountList } from "./account-list";
import { NewAccountButton } from "./new-account-button";

/** Yetkisi olana sayfa başlığındaki "Hesap ekle" düğmesi */
export async function NewAccountSlot() {
  const { active } = await getWorkspaceContext();
  return can(active.role, "settings:write") ? <NewAccountButton /> : null;
}

/** Etkin alanın hesapları ve toplamları */
export async function AccountsView() {
  const { active } = await getWorkspaceContext();
  const { accounts, totals } = await listAccounts(active.id);
  const canEdit = can(active.role, "settings:write");
  const open = accounts.filter((a) => !a.isArchived);
  const archived = accounts.filter((a) => a.isArchived);

  if (accounts.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-1 py-10 text-center">
        <p className="font-medium">Henüz hesap yok</p>
        <p className="text-muted max-w-sm text-sm">
          {canEdit
            ? "Banka hesabını, nakdini ya da kredi kartını ekle; gelir ve giderlerin bu hesaplara işlenecek."
            : "Alanın sahibi ya da yöneticisi hesap eklediğinde burada görünecek."}
        </p>
      </Card>
    );
  }

  const summary = [
    { label: "Varlıklar", value: totals.assets, tone: "neutral" },
    { label: "Borçlar", value: totals.debts, tone: Number(totals.debts) ? "expense" : "neutral" },
    { label: "Net durum", value: totals.net, tone: Number(totals.net) < 0 ? "expense" : "neutral" },
  ] as const;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {summary.map((item) => (
          <Card key={item.label} className="p-3.5 last:col-span-2 sm:last:col-span-1">
            <CardDescription>{item.label}</CardDescription>
            <Amount value={item.value} tone={item.tone} className="text-amount mt-0.5 block" />
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Hesaplar</CardTitle>
        </CardHeader>
        {open.length > 0 ? (
          <AccountList accounts={open} canEdit={canEdit} />
        ) : (
          <p className="text-muted text-sm">Tüm hesaplar arşivde.</p>
        )}
      </Card>

      {archived.length > 0 && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Arşiv</CardTitle>
              <CardDescription>
                Toplamlara katılmaz ve yeni işlemlerde seçilemez, geçmişi durur
              </CardDescription>
            </div>
          </CardHeader>
          <AccountList accounts={archived} canEdit={canEdit} />
        </Card>
      )}
    </div>
  );
}

export function AccountsSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="border-line bg-surface h-20 animate-pulse rounded-lg border last:col-span-2 sm:last:col-span-1"
          />
        ))}
      </div>
      <div className="border-line bg-surface h-52 animate-pulse rounded-lg border" />
    </div>
  );
}
