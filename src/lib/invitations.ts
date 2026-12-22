import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { memberRoles } from "@/lib/roles";

/** Davet bağlantısının geçerlilik süresi */
export const INVITATION_TTL_DAYS = 7;

export const inviteSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "E-posta adresi çok uzun.")
    .pipe(z.email({ error: "Geçerli bir e-posta adresi yaz." })),
  role: z.enum(memberRoles, { error: "Bir rol seç." }),
});

/** Bağlantıya konan rastgele belirteç ve veritabanına yazılan özeti */
export function createInvitationToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashInvitationToken(token) };
}

export function hashInvitationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Alanın kabul edilmemiş ve süresi dolmamış davetleri, en yeni önce */
export async function listPendingInvitations(workspaceId: string) {
  return getDb().invitation.findMany({
    where: { workspaceId, acceptedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      role: true,
      expiresAt: true,
      invitedBy: { select: { name: true } },
    },
  });
}

/** Bağlantıdaki belirteçle daveti bulur (süresi dolmuş ya da kabul edilmiş olabilir) */
export async function findInvitationByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  return getDb().invitation.findUnique({
    where: { tokenHash: hashInvitationToken(token) },
    select: {
      id: true,
      email: true,
      role: true,
      expiresAt: true,
      acceptedAt: true,
      workspace: { select: { id: true, name: true, type: true } },
      invitedBy: { select: { name: true } },
    },
  });
}
