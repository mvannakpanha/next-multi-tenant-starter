"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/client";
import { ACTIVE_BRANCH_COOKIE } from "@/lib/branch";
import { isOrganizationAdmin } from "@/lib/org";

export type BranchFormState =
  | {
      error?: string;
      fieldErrors?: Record<string, string[] | undefined>;
    }
  | undefined;

const branchNameSchema = z.object({
  name: z.string().trim().min(2).max(100),
});

const assignMemberSchema = z.object({
  userId: z.string().min(1),
  roleId: z.string().min(1),
});

/** Org Admins (or System Admins) manage branches — see CLAUDE.md's Branch Membership section. */
async function requireOrgAdmin(organizationId: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" as const };

  const isAdmin = await isOrganizationAdmin(
    session.user.id,
    organizationId,
    session.user.isSystemAdmin,
  );
  if (!isAdmin) {
    const t = await getTranslations("branch");
    return { error: t("adminOnly") };
  }
  return { userId: session.user.id };
}

export async function createBranch(
  organizationId: string,
  _prevState: BranchFormState,
  formData: FormData,
): Promise<BranchFormState> {
  const guard = await requireOrgAdmin(organizationId);
  if ("error" in guard) return { error: guard.error };

  const parsed = branchNameSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  await prisma.branch.create({
    data: { name: parsed.data.name, organizationId },
  });

  revalidatePath("/", "layout");
}

export async function renameBranch(
  branchId: string,
  _prevState: BranchFormState,
  formData: FormData,
): Promise<BranchFormState> {
  const branch = await prisma.branch.findUnique({ where: { id: branchId } });
  if (!branch) return { error: "Not found" };

  const guard = await requireOrgAdmin(branch.organizationId);
  if ("error" in guard) return { error: guard.error };

  const parsed = branchNameSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  await prisma.branch.update({
    where: { id: branchId },
    data: { name: parsed.data.name },
  });

  revalidatePath("/", "layout");
}

export async function archiveBranch(branchId: string) {
  const branch = await prisma.branch.findUnique({ where: { id: branchId } });
  if (!branch) return;

  const guard = await requireOrgAdmin(branch.organizationId);
  if ("error" in guard) return;

  await prisma.branch.update({
    where: { id: branchId },
    data: { archivedAt: new Date() },
  });

  revalidatePath("/", "layout");
}

/**
 * Switches the active branch cookie after verifying access: Org Admins (or
 * System Admins) may switch to any branch in the org, everyone else needs
 * an explicit BranchUser row (CLAUDE.md's Branch access bypass).
 */
export async function switchBranch(branchId: string) {
  const session = await auth();
  if (!session?.user?.id) return;

  const branch = await prisma.branch.findUnique({ where: { id: branchId } });
  if (!branch || branch.archivedAt) return;

  const isAdmin = await isOrganizationAdmin(
    session.user.id,
    branch.organizationId,
    session.user.isSystemAdmin,
  );
  if (!isAdmin) {
    const membership = await prisma.branchUser.findUnique({
      where: {
        branchId_userId: { branchId, userId: session.user.id },
      },
    });
    if (!membership) return;
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_BRANCH_COOKIE, branchId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
}

export async function assignBranchMember(
  branchId: string,
  _prevState: BranchFormState,
  formData: FormData,
): Promise<BranchFormState> {
  const branch = await prisma.branch.findUnique({ where: { id: branchId } });
  if (!branch) return { error: "Not found" };

  const guard = await requireOrgAdmin(branch.organizationId);
  if ("error" in guard) return { error: guard.error };

  const parsed = assignMemberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  // The assignee must already belong to the organization — branch
  // assignment is not itself an invitation mechanism.
  const orgMembership = await prisma.userOrganization.findUnique({
    where: {
      userId_organizationId: {
        userId: parsed.data.userId,
        organizationId: branch.organizationId,
      },
    },
  });
  if (!orgMembership) {
    const t = await getTranslations("branch");
    return { error: t("notOrgMember") };
  }

  await prisma.branchUser.upsert({
    where: {
      branchId_userId: { branchId, userId: parsed.data.userId },
    },
    update: { roleId: parsed.data.roleId },
    create: {
      branchId,
      userId: parsed.data.userId,
      roleId: parsed.data.roleId,
    },
  });

  revalidatePath("/", "layout");
}

export async function removeBranchMember(branchId: string, userId: string) {
  const branch = await prisma.branch.findUnique({ where: { id: branchId } });
  if (!branch) return;

  const guard = await requireOrgAdmin(branch.organizationId);
  if ("error" in guard) return;

  await prisma.branchUser.deleteMany({ where: { branchId, userId } });

  revalidatePath("/", "layout");
}
