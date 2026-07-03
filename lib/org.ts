import { cookies } from "next/headers";
import { prisma } from "@/lib/db/client";

// The active organization is tracked in a cookie and validated against the
// user's memberships on every request. TODO: move to a JWT session claim
// together with activeBranchId (see lib/branch.ts).
export const ACTIVE_ORG_COOKIE = "active_org";

export async function getUserMemberships(userId: string) {
  return prisma.userOrganization.findMany({
    where: { userId, organization: { archivedAt: null } },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });
}

export type Membership = Awaited<ReturnType<typeof getUserMemberships>>[number];

/**
 * Picks the active membership from an already-loaded list, given the
 * `active_org` cookie value: the cookie's organization when it's a valid
 * membership, otherwise the sole membership when there's exactly one.
 * Returns null when the user belongs to no organization, or belongs to
 * several with no cookie-recorded choice yet — that's ambiguous and the
 * caller must ask the user to pick a workspace rather than silently
 * guessing one.
 */
export function pickActiveMembership(
  memberships: Membership[],
  activeOrgCookieValue: string | undefined,
): Membership | null {
  if (memberships.length === 0) return null;
  const cookiePick = memberships.find(
    (m) => m.organizationId === activeOrgCookieValue,
  );
  if (cookiePick) return cookiePick;
  return memberships.length === 1 ? memberships[0] : null;
}

/**
 * Resolves the user's active organization membership: the one in the
 * `active_org` cookie when it's a valid membership, the sole membership
 * when there's exactly one, otherwise null (no org, or an unresolved
 * choice among several — see `pickActiveMembership`).
 */
export async function getActiveMembership(userId: string) {
  const memberships = await getUserMemberships(userId);
  const cookieStore = await cookies();
  return pickActiveMembership(
    memberships,
    cookieStore.get(ACTIVE_ORG_COOKIE)?.value,
  );
}

/**
 * Whether the user is an Organization Admin for this org (or a System
 * Admin, who bypasses everything). Per CLAUDE.md's authorization flow, Org
 * Admins bypass branch-membership and branch-role checks within their org —
 * this is the single source of truth for that bypass.
 */
export async function isOrganizationAdmin(
  userId: string,
  organizationId: string,
  isSystemAdmin: boolean,
): Promise<boolean> {
  if (isSystemAdmin) return true;
  const membership = await prisma.userOrganization.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
  });
  return membership?.role === "ADMIN";
}
