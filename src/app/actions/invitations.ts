"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { invitationEmail } from "@/lib/invitation-email";
import {
  createInvitationToken,
  findInvitationByToken,
  INVITATION_TTL_DAYS,
  inviteSchema,
} from "@/lib/invitations";
import { appUrl, isMailEnabled, sendMail } from "@/lib/mail";
import { assignableRoles, can, roleInfo } from "@/lib/roles";
import { requireSession } from "@/lib/session";
import { getWorkspaceContext, setActiveWorkspaceCookie } from "@/lib/workspaces";
import type { ActionResult } from "./members";

export type InviteState = {
  values?: { email: string; role: string };
  errors?: { email?: string; role?: string; form?: string };
  /** Başarılı davetten sonra: kime gitti, e-posta gönderildi mi, elle paylaşmak için bağlantı */
  sent?: { email: string; emailed: boolean; link: string };
};

/** Etkin alana bir e-posta adresini davet eder (sahip ve yönetici) */
export async function createInvitation(
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const { user, active } = await getWorkspaceContext();
  const values = {
    email: String(formData.get("email") ?? ""),
    role: String(formData.get("role") ?? ""),
  };
  if (!can(active.role, "members:manage")) {
    return { values, errors: { form: "Davet göndermek için yetkin yok." } };
  }

  const parsed = inviteSchema.safeParse(values);
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return { values, errors: { email: fields.email?.[0], role: fields.role?.[0] } };
  }
  const { email, role } = parsed.data;
  if (!assignableRoles(active.role).includes(role)) {
    return { values, errors: { role: "Bu rolü verme yetkin yok." } };
  }

  const db = getDb();
  const existingMember = await db.membership.findFirst({
    where: { workspaceId: active.id, user: { email } },
    select: { id: true },
  });
  if (existingMember) {
    return { values, errors: { email: "Bu kişi zaten alanın üyesi." } };
  }

  const { token, tokenHash } = createInvitationToken();
  const expiresAt = new Date(Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);
  // Aynı adrese bekleyen eski davetler geçersiz olur; son gönderilen bağlantı geçerlidir
  await db.$transaction([
    db.invitation.deleteMany({ where: { workspaceId: active.id, email, acceptedAt: null } }),
    db.invitation.create({
      data: { workspaceId: active.id, email, role, tokenHash, expiresAt, invitedById: user.id },
    }),
  ]);

  const link = `${appUrl()}/davet/${token}`;
  let emailed = false;
  if (isMailEnabled()) {
    try {
      await sendMail({
        to: email,
        ...invitationEmail({
          workspaceName: active.name,
          inviterName: user.name,
          roleLabel: roleInfo[role].label,
          link,
          expiresLabel: formatDate(expiresAt, "long"),
        }),
      });
      emailed = true;
    } catch (error) {
      console.error("Davet e-postası gönderilemedi", error);
    }
  }

  refresh();
  return { sent: { email, emailed, link } };
}

/** Bekleyen bir daveti iptal eder; bağlantı artık çalışmaz */
export async function revokeInvitation(invitationId: string): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "members:manage")) return { ok: false, error: "Bu işlem için yetkin yok." };

  const { count } = await getDb().invitation.deleteMany({
    where: { id: invitationId, workspaceId: active.id, acceptedAt: null },
  });
  if (count === 0) return { ok: false, error: "Davet bulunamadı. Sayfayı yenileyip tekrar dene." };
  refresh();
  return { ok: true };
}

/** Giriş yapmış kullanıcı daveti kabul eder ve alana katılır */
export async function acceptInvitation(token: string): Promise<ActionResult> {
  const session = await requireSession();
  const invitation = await findInvitationByToken(token);
  if (!invitation || invitation.acceptedAt || invitation.expiresAt <= new Date()) {
    return { ok: false, error: "Bu davet artık geçerli değil." };
  }
  if (invitation.email !== session.user.email.toLowerCase()) {
    return { ok: false, error: `Bu davet ${invitation.email} adresi için gönderildi.` };
  }

  const db = getDb();
  await db.$transaction(async (tx) => {
    // Aynı anda iki kez tıklanırsa yalnızca ilki işlenir
    const { count } = await tx.invitation.updateMany({
      where: { id: invitation.id, acceptedAt: null },
      data: { acceptedAt: new Date() },
    });
    if (count === 0) return;
    await tx.membership.upsert({
      where: {
        workspaceId_userId: { workspaceId: invitation.workspace.id, userId: session.user.id },
      },
      // Zaten üyeyse rolü değişmez
      update: {},
      create: {
        workspaceId: invitation.workspace.id,
        userId: session.user.id,
        role: invitation.role,
      },
    });
  });

  await setActiveWorkspaceCookie(invitation.workspace.id);
  redirect("/panel");
}
