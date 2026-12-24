import Link from "next/link";
import { buttonClass, Card } from "@/components/ui";
import { can } from "@/lib/roles";
import { getEntryFormData } from "@/lib/transactions";
import { getWorkspaceContext } from "@/lib/workspaces";
import { ImportForm } from "./import-form";

/** Etkin alana ekstre aktarma; izleyiciye ve hesabı olmayan alana neden aktarılamadığını söyler */
export async function ImportView() {
  const { active, user } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) {
    return (
      <Card className="flex flex-col items-center gap-1 py-10 text-center">
        <p className="font-medium">İçe aktarma yetkin yok</p>
        <p className="text-muted max-w-sm text-sm">
          Bu alanda izleyicisin; işlemleri alanın üyeleri ekleyebilir.
        </p>
      </Card>
    );
  }

  const data = await getEntryFormData(active.id, user.id);
  if (data.accounts.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-1 py-10 text-center">
        <p className="font-medium">Önce bir hesap ekle</p>
        <p className="text-muted max-w-sm text-sm">
          Ekstredeki işlemler, ekstrenin ait olduğu hesaba yazılır.
        </p>
        <Link href="/hesaplar" className={buttonClass({ variant: "secondary" }, "mt-3")}>
          Hesaplar
        </Link>
      </Card>
    );
  }
  return <ImportForm key={active.id} data={data} />;
}
