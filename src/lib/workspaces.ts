import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { MemberRole, WorkspaceType } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/session";

/** Etkin çalışma alanının kimliğini tutan çerez */
export const ACTIVE_WORKSPACE_COOKIE = "akce-alan";

export type WorkspaceSummary = {
  id: string;
  name: string;
  type: WorkspaceType;
  role: MemberRole;
};

/** Kullanıcının üyesi olduğu alanlar, en eski önce */
export async function listWorkspaces(userId: string): Promise<WorkspaceSummary[]> {
  const memberships = await getDb().membership.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: { role: true, workspace: { select: { id: true, name: true, type: true } } },
  });
  return memberships.map((m) => ({ ...m.workspace, role: m.role }));
}

/**
 * Oturum, kullanıcının alanları ve etkin alan. Aynı istekte bir kez hesaplanır.
 * Giriş yoksa /giris'e, hiç alanı yoksa /alan/yeni'ye yönlendirir.
 */
export const getWorkspaceContext = cache(async () => {
  const session = await requireSession();
  const workspaces = await listWorkspaces(session.user.id);
  if (workspaces.length === 0) redirect("/alan/yeni");

  const cookieId = (await cookies()).get(ACTIVE_WORKSPACE_COOKIE)?.value;
  // Çerezdeki alan kullanıcıya ait değilse (silinmiş, üyelikten çıkarılmış) ilk alana düşülür
  const active = workspaces.find((w) => w.id === cookieId) ?? workspaces[0];

  return { user: session.user, workspaces, active };
});

/** Etkin alan çerezini yazar (yalnızca server action ve route handler içinde) */
export async function setActiveWorkspaceCookie(workspaceId: string) {
  (await cookies()).set(ACTIVE_WORKSPACE_COOKIE, workspaceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
