"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { switchOrganization } from "@/app/actions/organization";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Membership } from "@/lib/org";
import { resolveThemeColor } from "@/lib/theme";

/**
 * Blocking workspace selector for users with more than one organization
 * membership and no active choice recorded yet — CLAUDE.md's authentication
 * flow Scenario C ("Select Workspace", Slack/Notion/Linear-style). Always
 * open and non-dismissable: picking a workspace is the only way out.
 */
export function SelectWorkspaceGate({
  memberships,
}: {
  memberships: Membership[];
}) {
  const t = useTranslations("onboarding");
  const tOrg = useTranslations("org");
  const [isPending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function select(organizationId: string) {
    setSelectedId(organizationId);
    startTransition(() => switchOrganization(organizationId));
  }

  return (
    <Dialog open modal>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("selectTitle")}</DialogTitle>
          <DialogDescription>{t("selectDescription")}</DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col divide-y rounded-sm border">
          {memberships.map((membership) => (
            <li key={membership.id}>
              <button
                type="button"
                disabled={isPending}
                onClick={() => select(membership.organizationId)}
                className="flex w-full cursor-pointer items-center gap-3 p-4 text-left transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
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
                      ? tOrg("roleAdmin")
                      : tOrg("roleMember")}
                  </span>
                </div>
                {isPending && selectedId === membership.organizationId && (
                  <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
                )}
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
