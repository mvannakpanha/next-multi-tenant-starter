import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/db/client";
import { getOrgBranches } from "@/lib/branch";
import { getAvailableRoles } from "@/lib/permissions";
import { BranchRow } from "./branch-row";
import { CreateBranchForm } from "./create-branch-form";

export async function BranchesSection({
  organizationId,
  isAdmin,
}: {
  organizationId: string;
  isAdmin: boolean;
}) {
  const t = await getTranslations("branch");

  const [branches, orgMembers, roles, branchUsers] = await Promise.all([
    getOrgBranches(organizationId),
    prisma.userOrganization.findMany({
      where: { organizationId },
      include: { user: true },
    }),
    getAvailableRoles(organizationId),
    prisma.branchUser.findMany({
      where: { branch: { organizationId } },
      include: { user: true, role: true },
    }),
  ]);

  const membersByBranch = new Map<
    string,
    { userId: string; name: string | null; email: string; roleId: string; roleName: string }[]
  >();
  for (const bu of branchUsers) {
    const list = membersByBranch.get(bu.branchId) ?? [];
    list.push({
      userId: bu.userId,
      name: bu.user.name,
      email: bu.user.email,
      roleId: bu.roleId,
      roleName: bu.role.name,
    });
    membersByBranch.set(bu.branchId, list);
  }

  const orgMemberOptions = orgMembers.map((m) => ({
    userId: m.userId,
    name: m.user.name,
    email: m.user.email,
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold">{t("title")}</h3>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>

      {branches.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noBranches")}</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-sm border">
          {branches.map((branch) => (
            <BranchRow
              key={branch.id}
              branch={branch}
              isAdmin={isAdmin}
              orgMembers={orgMemberOptions}
              roles={roles}
              members={membersByBranch.get(branch.id) ?? []}
            />
          ))}
        </ul>
      )}

      {isAdmin && (
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-medium">{t("createTitle")}</h4>
          <CreateBranchForm organizationId={organizationId} />
        </div>
      )}
    </div>
  );
}
