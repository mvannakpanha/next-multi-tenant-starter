import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { auth } from "@/auth";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { DashboardBreadcrumbs } from "@/components/dashboard/breadcrumbs";
import { CreateOrganizationGate } from "@/components/dashboard/onboarding/create-organization-gate";
import { SelectWorkspaceGate } from "@/components/dashboard/onboarding/select-workspace-gate";
import { UserMenu } from "@/components/dashboard/user-menu";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  ACTIVE_BRANCH_COOKIE,
  getAccessibleBranches,
  getBranchRoleName,
  pickActiveBranch,
} from "@/lib/branch";
import {
  ACTIVE_ORG_COOKIE,
  getUserMemberships,
  isOrganizationAdmin,
  pickActiveMembership,
} from "@/lib/org";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const cookieStore = await cookies();
  // Restore the sidebar open/closed state persisted by SidebarProvider.
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  // Authentication flow (CLAUDE.md): Scenario A (no orgs) and Scenario C
  // (multiple orgs, no active choice yet) block the dashboard behind an
  // onboarding modal until resolved; Scenario B (exactly one org) resolves
  // automatically via `pickActiveMembership`.
  const memberships = await getUserMemberships(session.user.id);
  const activeMembership = pickActiveMembership(
    memberships,
    cookieStore.get(ACTIVE_ORG_COOKIE)?.value,
  );

  // Branch selection follows org selection (CLAUDE.md's Branch Selection):
  // a persistent switcher in the sidebar, not another blocking gate —
  // non-admin members who aren't assigned to any branch yet aren't
  // stranded, they just see a "no branch access" state until an admin
  // assigns them one. null = no active org resolved yet (onboarding gate
  // showing), so the switcher renders nothing.
  let accessibleBranches: Awaited<
    ReturnType<typeof getAccessibleBranches>
  > | null = null;
  let activeBranchId: string | null = null;
  // Shown under the username in the header instead of the org name — the
  // role that actually governs what this user can do right now. System
  // Admin is checked first and short-circuits regardless of org/branch
  // context, per CLAUDE.md's authorization flow ordering.
  let currentRoleName: string | null = session.user.isSystemAdmin
    ? (await getTranslations("userMenu"))("systemAdmin")
    : null;
  if (activeMembership) {
    const bypass = await isOrganizationAdmin(
      session.user.id,
      activeMembership.organizationId,
      session.user.isSystemAdmin,
    );
    accessibleBranches = await getAccessibleBranches(
      session.user.id,
      activeMembership.organizationId,
      bypass,
    );
    activeBranchId =
      pickActiveBranch(
        accessibleBranches,
        cookieStore.get(ACTIVE_BRANCH_COOKIE)?.value,
      )?.id ?? null;

    if (!session.user.isSystemAdmin) {
      if (bypass) {
        // Org Admins bypass per-branch roles entirely (CLAUDE.md), so
        // there's no BranchUser row to read a title from — their org role
        // is it.
        const t = await getTranslations("org");
        currentRoleName = t("roleAdmin");
      } else if (activeBranchId) {
        currentRoleName = await getBranchRoleName(
          session.user.id,
          activeBranchId,
        );
      }
    }
  }

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        organizationName={activeMembership?.organization.name ?? null}
        branches={accessibleBranches}
        activeBranchId={activeBranchId}
      />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <DashboardBreadcrumbs />
          <div className="ml-auto">
            <UserMenu user={session.user} roleName={currentRoleName} />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-6 p-6">{children}</div>
      </SidebarInset>
      {memberships.length === 0 && <CreateOrganizationGate />}
      {memberships.length > 0 && !activeMembership && (
        <SelectWorkspaceGate memberships={memberships} />
      )}
    </SidebarProvider>
  );
}
