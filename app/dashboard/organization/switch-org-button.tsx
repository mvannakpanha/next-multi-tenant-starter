"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { switchOrganization } from "@/app/actions/organization";
import { Button } from "@/components/ui/button";

export function SwitchOrgButton({ organizationId }: { organizationId: string }) {
  const t = useTranslations("org");
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={() => startTransition(() => switchOrganization(organizationId))}
    >
      {t("switch")}
    </Button>
  );
}
