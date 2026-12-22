"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { can, canChangeRole, canManageMember, memberRoles, type Role } from "@/lib/roles";
import { renameWorkspaceSchema } from "@/lib/workspace-schema";
import { clearActiveWorkspaceCookie, getWorkspaceContext } from "@/lib/workspaces";

export type ActionResult = { ok: true } | { ok: false; error: string };

const NO_PERMISSION: ActionResult = { ok: false, error: "Bu işlem için yetkin yok." };
const NOT_FOUND: ActionResult = {
  ok: false,
  error: "Üye bulunamadı. Sayfayı yenileyip tekrar dene.",
};

/** Etkin alandaki bir üyeliği ve sahip sayısını getirir; başka alanın üyeliği asla dönmez */
async function loadTarget(membershipId: string, workspaceId: string) {
  const db = getDb();
  const [target, ownerCount] = await Promise.all([
    db.membership.findFirst({
      where: { id: membershipId, workspaceId },
      select: { id: true, role: true, userId: true },
    }),
    db.membership.count({ where: { workspaceId, role: "OWNER" } }),
  ]);
  return { target, ownerCount };
}

/** Bir üyenin rolünü değiştirir (sahip ve yönetici) */
export async function changeMemberRole(
  membershipId: string,
  nextRole: string,
): Promise<ActionResult> {
  const { user, active } = await getWorkspaceContext();
  const next = z.enum(memberRoles).safeParse(nextRole);
  if (!next.success) return { ok: false, error: "Geçersiz rol." };
  if (!can(active.role, "members:manage")) return NO_PERMISSION;

  const { target, ownerCount } = await loadTarget(membershipId, active.id);
  if (!target) return NOT_FOUND;

  const allowed = canChangeRole({
    actor: active.role,
    target: target.role,
    next: next.data,
    isSelf: target.userId === user.id,
    ownerCount,
  });
  if (!allowed) {
    if (target.role === "OWNER" && ownerCount <= 1) {
      return { ok: false, error: "Alanın en az bir sahibi olmalı." };
    }
    return NO_PERMISSION;
  }

  await getDb().membership.update({ where: { id: target.id }, data: { role: next.data } });
  refresh();
  return { ok: true };
}

/** Bir üyeyi alandan çıkarır (sahip ve yönetici) */
export async function removeMember(membershipId: string): Promise<ActionResult> {
  const { user, active } = await getWorkspaceContext();
  if (!can(active.role, "members:manage")) return NO_PERMISSION;

  const { target, ownerCount } = await loadTarget(membershipId, active.id);
  if (!target) return NOT_FOUND;
  if (!canManageMember(active.role, target.role as Role, target.userId === user.id)) {
    return NO_PERMISSION;
  }
  if (target.role === "OWNER" && ownerCount <= 1) {
    return { ok: false, error: "Alanın en az bir sahibi olmalı." };
  }

  await getDb().membership.delete({ where: { id: target.id } });
  refresh();
  return { ok: true };
}

/** Kullanıcı etkin alandan kendi isteğiyle ayrılır */
export async function leaveWorkspace(): Promise<ActionResult> {
  const { user, active } = await getWorkspaceContext();
  const db = getDb();

  if (active.role === "OWNER") {
    const [ownerCount, memberCount] = await Promise.all([
      db.membership.count({ where: { workspaceId: active.id, role: "OWNER" } }),
      db.membership.count({ where: { workspaceId: active.id } }),
    ]);
    if (memberCount === 1) {
      return { ok: false, error: "Bu alanda tek kişisin. Ayrılırsan alana kimse erişemez." };
    }
    if (ownerCount <= 1) {
      return { ok: false, error: "Ayrılmadan önce başka bir üyeyi sahip yap." };
    }
  }

  await db.membership.delete({
    where: { workspaceId_userId: { workspaceId: active.id, userId: user.id } },
  });
  await clearActiveWorkspaceCookie();
  redirect("/panel");
}

export type RenameWorkspaceState = { error?: string; saved?: boolean; name?: string };

/** Etkin alanın adını değiştirir (sahip ve yönetici) */
export async function renameWorkspace(
  _prev: RenameWorkspaceState,
  formData: FormData,
): Promise<RenameWorkspaceState> {
  const { active } = await getWorkspaceContext();
  const name = String(formData.get("name") ?? "");
  if (!can(active.role, "workspace:update")) return { name, error: "Bu işlem için yetkin yok." };

  const parsed = renameWorkspaceSchema.safeParse({ name });
  if (!parsed.success) {
    return { name, error: z.flattenError(parsed.error).fieldErrors.name?.[0] };
  }

  await getDb().workspace.update({ where: { id: active.id }, data: { name: parsed.data.name } });
  refresh();
  return { name: parsed.data.name, saved: true };
}
