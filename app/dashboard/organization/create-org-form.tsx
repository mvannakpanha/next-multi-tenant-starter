"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import {
  createOrganization,
  type OrgFormState,
} from "@/app/actions/organization";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CreateOrgForm() {
  const t = useTranslations("org");
  const [state, formAction, isPending] = useActionState<
    OrgFormState,
    FormData
  >(createOrganization, undefined);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-2">
      <div className="flex gap-2">
        <Input
          name="name"
          placeholder={t("orgNamePlaceholder")}
          required
          minLength={2}
          maxLength={100}
          disabled={isPending}
        />
        <Button type="submit" disabled={isPending}>
          {t("create")}
        </Button>
      </div>
      {state?.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}
      {state?.fieldErrors?.name?.[0] && (
        <p className="text-sm text-destructive">{state.fieldErrors.name[0]}</p>
      )}
    </form>
  );
}
