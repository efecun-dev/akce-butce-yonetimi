import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { MemberRole, WorkspaceType } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { addDueTransactions } from "@/lib/recurring";
import { can, type Permission } from "@/lib/roles";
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
 * Günü gelen tekrarlayan işlemler burada eklenir ki her sayfa güncel bakiyeyi göstersin.
 * Giriş yoksa /giris'e, hiç alanı yoksa /alan/yeni'ye yönlendirir.
 */
export const getWorkspaceContext = cache(async () => {
  const session = await requireSession();
  const workspaces = await listWorkspaces(session.user.id);
  if (workspaces.length === 0) redirect("/alan/yeni");

  const cookieId = (await cookies()).get(ACTIVE_WORKSPACE_COOKIE)?.value;
  // Çerezdeki alan kullanıcıya ait değilse (silinmiş, üyelikten çıkarılmış) ilk alana düşülür
  const active = workspaces.find((w) => w.id === cookieId) ?? workspaces[0];

  try {
    await addDueTransactions(active.id);
  } catch (error) {
    // Sayfa yine açılsın; eklenemeyenler sonraki açılışta denenir
    console.error("Tekrarlayan işlemler eklenemedi", error);
  }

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

/** Etkin alan çerezini siler (alandan ayrılınca) */
export async function clearActiveWorkspaceCookie() {
  (await cookies()).delete(ACTIVE_WORKSPACE_COOKIE);
}

/**
 * Etkin alanda bu yetki yoksa hata fırlatır. Server action'ların başında kullanılır;
 * arayüzde düğmeyi gizlemek koruma sayılmaz.
 */
export async function requirePermission(permission: Permission) {
  const context = await getWorkspaceContext();
  if (!can(context.active.role, permission)) {
    throw new PermissionError(permission);
  }
  return context;
}

export class PermissionError extends Error {
  constructor(public permission: Permission) {
    super(`Bu işlem için yetkin yok (${permission})`);
    this.name = "PermissionError";
  }
}

export type MemberSummary = {
  id: string;
  role: MemberRole;
  createdAt: Date;
  user: { id: string; name: string; email: string; image: string | null };
};

/** Alanın üyeleri: önce yüksek roller, sonra katılma sırası */
export async function listMembers(workspaceId: string): Promise<MemberSummary[]> {
  const members = await getDb().membership.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      role: true,
      createdAt: true,
      user: { select: { id: true, name: true, email: true, image: true } },
    },
  });
  const order: Record<MemberRole, number> = { OWNER: 0, ADMIN: 1, MEMBER: 2, VIEWER: 3 };
  return members.sort((a, b) => order[a.role] - order[b.role]);
}
