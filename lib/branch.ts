import { cookies } from "next/headers";
import { prisma } from "@/lib/db/client";

// The active branch is tracked in a cookie, scoped per organization only by
// convention (switching org should re-resolve the active branch — callers
// re-derive it from the user's accessible branches in the *current* org on
// every request, same pattern as ACTIVE_ORG_COOKIE in lib/org.ts).
export const ACTIVE_BRANCH_COOKIE = "active_branch";

export async function getOrgBranches(organizationId: string) {
  return prisma.branch.findMany({
    where: { organizationId, archivedAt: null },
    orderBy: { createdAt: "asc" },
  });
}

export type Branch = Awaited<ReturnType<typeof getOrgBranches>>[number];

export async function getBranchMemberships(
  userId: string,
  organizationId: string,
) {
  return prisma.branchUser.findMany({
    where: { userId, branch: { organizationId, archivedAt: null } },
    include: { branch: true, role: true },
    orderBy: { createdAt: "asc" },
  });
}

export type BranchMembership = Awaited<
  ReturnType<typeof getBranchMemberships>
>[number];

/**
 * Branches the user may act in within an organization: every branch when
 * `bypass` is true (Organization Admin or System Admin — CLAUDE.md's branch
 * access bypass, so admins never need a manual BranchUser row per branch),
 * otherwise only the branches they have an explicit BranchUser row for.
 */
export async function getAccessibleBranches(
  userId: string,
  organizationId: string,
  bypass: boolean,
): Promise<Branch[]> {
  if (bypass) return getOrgBranches(organizationId);
  const memberships = await getBranchMemberships(userId, organizationId);
  return memberships.map((m) => m.branch);
}

/**
 * Picks the active branch from an already-loaded list, given the
 * `active_branch` cookie value: the cookie's branch when it's still
 * accessible, otherwise the sole branch when there's exactly one.
 * Returns null when the user has no accessible branch, or has several with
 * no cookie-recorded choice yet — ambiguous, caller must ask the user to
 * pick (see components/dashboard/branch-switcher.tsx).
 */
export function pickActiveBranch(
  branches: Branch[],
  activeBranchCookieValue: string | undefined,
): Branch | null {
  if (branches.length === 0) return null;
  const cookiePick = branches.find((b) => b.id === activeBranchCookieValue);
  if (cookiePick) return cookiePick;
  return branches.length === 1 ? branches[0] : null;
}

export async function getActiveBranchCookie() {
  const cookieStore = await cookies();
  return cookieStore.get(ACTIVE_BRANCH_COOKIE)?.value;
}

/** The user's role name for one specific branch (e.g. "Sales", "Branch Admin"), or null if they have no BranchUser row there. */
export async function getBranchRoleName(userId: string, branchId: string) {
  const membership = await prisma.branchUser.findUnique({
    where: { branchId_userId: { branchId, userId } },
    include: { role: true },
  });
  return membership?.role.name ?? null;
}
