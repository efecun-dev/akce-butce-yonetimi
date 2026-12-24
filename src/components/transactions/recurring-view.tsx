import { Card } from "@/components/ui";
import { listRecurring } from "@/lib/recurring";
import { can } from "@/lib/roles";
import { getFilterOptions } from "@/lib/transaction-list";
import { getWorkspaceContext } from "@/lib/workspaces";
import { RecurringList } from "./recurring-list";

/** Etkin alanın tekrarlayan işlemleri */
export async function RecurringView() {
  const { active } = await getWorkspaceContext();
  const [rules, options] = await Promise.all([
    listRecurring(active.id),
    getFilterOptions(active.id),
  ]);
  const canEdit = can(active.role, "transactions:write");

  if (rules.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-1 py-10 text-center">
        <p className="font-medium">Tekrarlayan işlem yok</p>
        <p className="text-muted max-w-sm text-sm">
          {canEdit
            ? "Kira, maaş ya da abonelik girerken “İşlem ekle” penceresinde Tekrar alanını seç; günü geldikçe kendiliğinden eklenir."
            : "Alanın üyeleri tekrarlayan işlem kurunca burada görünecek."}
        </p>
      </Card>
    );
  }
  return (
    <Card>
      <RecurringList key={active.id} rules={rules} options={options} canEdit={canEdit} />
    </Card>
  );
}
