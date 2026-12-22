"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { createWorkspaceSchema } from "@/lib/workspace-schema";
import { setActiveWorkspaceCookie } from "@/lib/workspaces";

export type CreateWorkspaceState = {
  errors?: { name?: string; type?: string; form?: string };
  values?: { name: string; type: string };
};

/** Yeni çalışma alanı açar, kullanıcıyı sahibi yapar ve etkin alan olarak seçer */
export async function createWorkspace(
  _prev: CreateWorkspaceState,
  formData: FormData,
): Promise<CreateWorkspaceState> {
  const session = await requireSession();
  const values = {
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? ""),
  };

  const parsed = createWorkspaceSchema.safeParse(values);
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return { values, errors: { name: fields.name?.[0], type: fields.type?.[0] } };
  }

  let workspaceId: string;
  try {
    const workspace = await getDb().workspace.create({
      data: {
        name: parsed.data.name,
        type: parsed.data.type,
        memberships: { create: { userId: session.user.id, role: "OWNER" } },
      },
      select: { id: true },
    });
    workspaceId = workspace.id;
  } catch (error) {
    console.error("Çalışma alanı oluşturulamadı", error);
    return { values, errors: { form: "Çalışma alanı oluşturulamadı. Biraz sonra tekrar dene." } };
  }

  await setActiveWorkspaceCookie(workspaceId);
  redirect("/panel");
}

/** Etkin çalışma alanını değiştirir. Kullanıcı o alanın üyesi değilse hiçbir şey yapmaz. */
export async function switchWorkspace(workspaceId: string): Promise<{ ok: boolean }> {
  const session = await requireSession();
  const membership = await getDb().membership.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: session.user.id } },
    select: { id: true },
  });
  if (!membership) return { ok: false };

  await setActiveWorkspaceCookie(workspaceId);
  return { ok: true };
}
