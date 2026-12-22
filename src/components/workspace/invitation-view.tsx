import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { formatDate } from "@/lib/format";
import { findInvitationByToken } from "@/lib/invitations";
import { roleInfo } from "@/lib/roles";
import { requireSession } from "@/lib/session";
import { workspaceTypeInfo } from "@/lib/workspace-schema";
import { AcceptInvitation, SwitchAccountButton } from "./accept-invitation";

const panelLink = (
  <Link
    href="/panel"
    className="border-line bg-surface hover:bg-surface-2 h-control flex items-center justify-center rounded-md border px-3.5 text-sm font-semibold transition"
  >
    Panele git
  </Link>
);

/** /davet/[token]: davetin durumuna göre kabul ekranı ya da açıklama */
export async function InvitationView({ token: tokenPromise }: { token: Promise<string> }) {
  const token = await tokenPromise;
  const session = await requireSession();
  const invitation = await findInvitationByToken(token);

  if (!invitation || invitation.acceptedAt || invitation.expiresAt <= new Date()) {
    const reason = !invitation
      ? "Bağlantı hatalı ya da davet iptal edilmiş."
      : invitation.acceptedAt
        ? "Bu davet daha önce kabul edilmiş."
        : "Davetin süresi dolmuş.";
    return (
      <AuthCard
        title="Davet geçerli değil"
        description={`${reason} Alanın sahibinden ya da yöneticisinden yeni bir davet isteyebilirsin.`}
      >
        {panelLink}
      </AuthCard>
    );
  }

  const userEmail = session.user.email.toLowerCase();
  if (invitation.email !== userEmail) {
    return (
      <AuthCard
        title="Bu davet başka bir hesap için"
        description={`Davet ${invitation.email} adresine gönderildi, sen ise ${userEmail} ile giriş yaptın. Daveti kabul etmek için o adresle giriş yap ya da kayıt ol.`}
      >
        <div className="flex flex-col gap-2">
          <SwitchAccountButton token={token} />
          {panelLink}
        </div>
      </AuthCard>
    );
  }

  const inviter = invitation.invitedBy?.name ?? "Bir yönetici";
  return (
    <AuthCard
      title={`“${invitation.workspace.name}” alanına davet edildin`}
      description={`${inviter}, seni bu ${workspaceTypeInfo[invitation.workspace.type].label.toLocaleLowerCase("tr-TR")} alanına ${roleInfo[invitation.role].label.toLocaleLowerCase("tr-TR")} olarak ekledi.`}
    >
      <div className="flex flex-col gap-4">
        <p className="text-muted text-sm">{roleInfo[invitation.role].description}</p>
        <AcceptInvitation token={token} />
        <p className="text-muted text-center text-xs">
          Davet {formatDate(invitation.expiresAt, "long")} tarihine kadar geçerli.
        </p>
      </div>
    </AuthCard>
  );
}
