"use client";

import { useTranslations } from "next-intl";
import { CreateOrgForm } from "@/app/dashboard/organization/create-org-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Blocking onboarding modal for users with zero organization memberships.
 * Always open, no close button, and outside presses/escape are ignored
 * (no `onOpenChange` is wired up) — creating an organization is the only
 * way out, per CLAUDE.md's authentication flow (Scenario A).
 */
export function CreateOrganizationGate() {
  const t = useTranslations("onboarding");

  return (
    <Dialog open modal>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("createTitle")}</DialogTitle>
          <DialogDescription>{t("createDescription")}</DialogDescription>
        </DialogHeader>
        <CreateOrgForm />
      </DialogContent>
    </Dialog>
  );
}
