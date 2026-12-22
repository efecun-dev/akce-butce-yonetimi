import { Suspense } from "react";
import { getWorkspaceContext } from "@/lib/workspaces";
import { WorkspaceSwitcher, WorkspaceSwitcherSkeleton } from "./workspace-switcher";

type Variant = "sidebar" | "compact";

async function Loader({ variant }: { variant: Variant }) {
  // Giriş yoksa /giris'e, hiç alan yoksa /alan/yeni'ye yönlendirir
  const { workspaces, active } = await getWorkspaceContext();
  return (
    <WorkspaceSwitcher
      variant={variant}
      activeId={active.id}
      workspaces={workspaces.map(({ id, name, type, role }) => ({ id, name, type, role }))}
    />
  );
}

/** Alanları sunucuda okuyup seçiciyi gösterir; okunana kadar iskelet görünür */
export function WorkspaceSwitcherSlot({ variant = "sidebar" }: { variant?: Variant }) {
  return (
    <Suspense fallback={<WorkspaceSwitcherSkeleton variant={variant} />}>
      <Loader variant={variant} />
    </Suspense>
  );
}
