"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/client";
import { ACTIVE_ORG_COOKIE, isOrganizationAdmin } from "@/lib/org";
import { isThemeColor } from "@/lib/theme";

export type OrgFormState =
  | {
      error?: string;
      fieldErrors?: Record<string, string[] | undefined>;
    }
  | undefined;

const createOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(100),
});

async function setActiveOrgCookie(organizationId: string) {
  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ORG_COOKIE, organizationId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function createOrganization(
  _prevState: OrgFormState,
  formData: FormData,
): Promise<OrgFormState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };

  const parsed = createOrganizationSchema.safeParse(
    Object.fromEntries(formData),
  );
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  // Creator becomes the Organization Admin; every new organization gets a
  // default branch so it never exists branch-less (see CLAUDE.md).
  const organization = await prisma.organization.create({
    data: {
      name: parsed.data.name,
      members: {
        create: { userId: session.user.id, role: "ADMIN" },
      },
      branches: {
        create: { name: "HQ" },
      },
    },
  });

  await setActiveOrgCookie(organization.id);
  revalidatePath("/", "layout");
}

export async function switchOrganization(organizationId: string) {
  const session = await auth();
  if (!session?.user?.id) return;

  const membership = await prisma.userOrganization.findUnique({
    where: {
      userId_organizationId: {
        userId: session.user.id,
        organizationId,
      },
    },
    include: { organization: true },
  });
  if (!membership || membership.organization.archivedAt) return;

  await setActiveOrgCookie(organizationId);
  revalidatePath("/", "layout");
}

export async function setOrganizationTheme(
  organizationId: string,
  color: string,
): Promise<{ error?: string } | undefined> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };
  if (!isThemeColor(color)) return { error: "Invalid color" };

  // Only Organization Admins (or system admins) may change org settings.
  const isAdmin = await isOrganizationAdmin(
    session.user.id,
    organizationId,
    session.user.isSystemAdmin,
  );
  if (!isAdmin) {
    const t = await getTranslations("org");
    return { error: t("adminOnly") };
  }

  await prisma.organization.update({
    where: { id: organizationId },
    data: { themeColor: color },
  });

  revalidatePath("/", "layout");
}
