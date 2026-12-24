import { Suspense } from "react";
import { can } from "@/lib/roles";
import { getEntryFormData } from "@/lib/transactions";
import { getWorkspaceContext } from "@/lib/workspaces";
import { QuickAdd } from "./quick-add";

type Variant = "sidebar" | "floating";

async function Loader({ variant }: { variant: Variant }) {
  const { active, user } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) return null;
  const data = await getEntryFormData(active.id, user.id);
  return (
    <QuickAdd
      // Alan değişince açık form ve seçimler eski alandan kalmasın
      key={active.id}
      variant={variant}
      data={data}
      canAddAccount={can(active.role, "settings:write")}
    />
  );
}

/** Hesap ve kategorileri sunucuda okuyup "İşlem ekle" düğmesini gösterir; izleyicide hiç çizilmez */
export function QuickAddSlot({ variant }: { variant: Variant }) {
  return (
    <Suspense
      fallback={
        variant === "sidebar" ? (
          <div className="bg-surface h-control animate-pulse rounded-md" aria-hidden="true" />
        ) : null
      }
    >
      <Loader variant={variant} />
    </Suspense>
  );
}
