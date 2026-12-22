import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { listPendingInvitations } from "@/lib/invitations";
import { assignableRoles, can, memberRoles, roleInfo } from "@/lib/roles";
import { workspaceTypeInfo } from "@/lib/workspace-schema";
import { getWorkspaceContext, listMembers } from "@/lib/workspaces";
import { InviteForm } from "./invite-form";
import { LeaveWorkspace } from "./leave-workspace";
import { MembersList } from "./members-list";
import { PendingInvitations } from "./pending-invitations";
import { WorkspaceNameForm } from "./workspace-name-form";

/** Ayarlar sayfasında etkin alanın bilgileri, üyeleri ve ayrılma bölümü */
export async function WorkspaceSettings() {
  const { user, active } = await getWorkspaceContext();
  const canManage = can(active.role, "members:manage");
  const [members, invitations] = await Promise.all([
    listMembers(active.id),
    canManage ? listPendingInvitations(active.id) : Promise.resolve([]),
  ]);

  return (
    <>
      <Card>
        <CardHeader className="mb-3">
          <div>
            <CardTitle>Çalışma alanı</CardTitle>
            <CardDescription>
              {workspaceTypeInfo[active.type].label} alanı · Senin rolün:{" "}
              <span className="text-text font-medium">{roleInfo[active.role].label}</span>
            </CardDescription>
          </div>
        </CardHeader>
        <WorkspaceNameForm name={active.name} canEdit={can(active.role, "workspace:update")} />
      </Card>

      <Card>
        <CardHeader className="mb-3">
          <div>
            <CardTitle>Üyeler</CardTitle>
            <CardDescription>{members.length} kişi bu alana erişebiliyor</CardDescription>
          </div>
        </CardHeader>
        {canManage && (
          <div className="border-line mb-4 flex flex-col gap-4 border-b pb-4">
            <InviteForm roles={assignableRoles(active.role)} />
            <PendingInvitations
              invitations={invitations.map((i) => ({
                id: i.id,
                email: i.email,
                role: i.role,
                expiresLabel: formatDate(i.expiresAt, "long"),
                invitedBy: i.invitedBy?.name ?? null,
              }))}
            />
          </div>
        )}
        <MembersList
          currentUserId={user.id}
          currentRole={active.role}
          members={members.map(({ id, role, user: u }) => ({ id, role, user: u }))}
        />
        <dl className="border-line mt-4 grid gap-x-6 gap-y-2 border-t pt-4 text-xs sm:grid-cols-2">
          {memberRoles.map((role) => (
            <div key={role} className="flex gap-1.5">
              <dt className="shrink-0 font-semibold">{roleInfo[role].label}:</dt>
              <dd className="text-muted">{roleInfo[role].description}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <CardHeader className="mb-3">
          <CardTitle>Alandan ayrıl</CardTitle>
        </CardHeader>
        <LeaveWorkspace workspaceName={active.name} />
      </Card>
    </>
  );
}

export function WorkspaceSettingsSkeleton() {
  return (
    <>
      {[140, 220, 96].map((h) => (
        <div
          key={h}
          aria-hidden="true"
          className="border-line bg-surface animate-pulse rounded-lg border"
          style={{ height: h }}
        />
      ))}
    </>
  );
}
