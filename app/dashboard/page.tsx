import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { auth } from "@/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { user } = session;
  const t = await getTranslations("dashboard");

  return (
    <>
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-tight">
          {t("welcome", { name: user.name ?? user.email ?? "" })}
        </h2>
        <p className="text-sm text-muted-foreground">{t("overview")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>{t("stats.organizations")}</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">—</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>{t("stats.branches")}</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">—</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>{t("stats.members")}</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">—</CardTitle>
          </CardHeader>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t("session.title")}</CardTitle>
          <CardDescription>{t("session.description")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-1 text-sm">
          <p>
            <span className="text-muted-foreground">{t("session.userId")}</span>{" "}
            <span className="font-mono text-xs">{user.id}</span>
          </p>
          <p>
            <span className="text-muted-foreground">{t("session.email")}</span>{" "}
            {user.email}
          </p>
          <p>
            <span className="text-muted-foreground">
              {t("session.systemAdmin")}
            </span>{" "}
            {user.isSystemAdmin ? t("session.yes") : t("session.no")}
          </p>
        </CardContent>
      </Card>
    </>
  );
}
