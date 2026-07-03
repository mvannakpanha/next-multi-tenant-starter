import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { auth } from "@/auth";
import { Separator } from "@/components/ui/separator";
import { getActiveMembership, getUserMemberships } from "@/lib/org";
import { resolveThemeColor } from "@/lib/theme";
import { BranchesSection } from "./branches-section";
import { CreateOrgForm } from "./create-org-form";
import { SwitchOrgButton } from "./switch-org-button";
import { ThemeColorPicker } from "./theme-color-picker";

export const metadata: Metadata = {
  title: "Organization",
};

export default async function OrganizationPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [memberships, active, t] = await Promise.all([
    getUserMemberships(session.user.id),
    getActiveMembership(session.user.id),
    getTranslations("org"),
  ]);

  const isAdmin =
    session.user.isSystemAdmin || active?.role === "ADMIN";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <h2 className="text-3xl font-bold tracking-tight">{t("title")}</h2>

      {active ? (
        <>
          <div className="flex flex-col gap-1">
            <p className="text-sm text-muted-foreground">{t("activeOrg")}</p>
            <p className="text-lg font-semibold">{active.organization.name}</p>
            <p className="text-sm text-muted-foreground">
              {active.role === "ADMIN" ? t("roleAdmin") : t("roleMember")}
            </p>
          </div>

          <Separator />

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-semibold">{t("themeColor")}</h3>
              <p className="text-sm text-muted-foreground">
                {isAdmin ? t("themeColorDescription") : t("adminOnly")}
              </p>
            </div>
            <ThemeColorPicker
              organizationId={active.organizationId}
              color={active.organization.themeColor}
              disabled={!isAdmin}
            />
          </div>

          <Separator />

          <BranchesSection
            organizationId={active.organizationId}
            isAdmin={isAdmin}
          />

          <Separator />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t("noOrg")}</p>
      )}

      {memberships.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-lg font-semibold">{t("yourOrgs")}</h3>
            <p className="text-sm text-muted-foreground">
              {t("yourOrgsDescription")}
            </p>
          </div>
          <ul className="flex flex-col divide-y rounded-xl border">
            {memberships.map((membership) => (
              <li
                key={membership.id}
                className="flex items-center gap-3 p-4"
              >
                <span
                  aria-hidden
                  className="size-3.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: resolveThemeColor(
                      membership.organization.themeColor,
                    ),
                  }}
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">
                    {membership.organization.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {membership.role === "ADMIN"
                      ? t("roleAdmin")
                      : t("roleMember")}
                  </span>
                </div>
                {membership.organizationId === active?.organizationId ? (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    {t("active")}
                  </span>
                ) : (
                  <SwitchOrgButton
                    organizationId={membership.organizationId}
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {memberships.length > 0 && <Separator />}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold">{t("createTitle")}</h3>
          <p className="text-sm text-muted-foreground">
            {t("createDescription")}
          </p>
        </div>
        <CreateOrgForm />
      </div>
    </div>
  );
}
