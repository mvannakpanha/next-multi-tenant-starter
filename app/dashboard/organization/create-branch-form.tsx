"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { createBranch, type BranchFormState } from "@/app/actions/branch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CreateBranchForm({
  organizationId,
}: {
  organizationId: string;
}) {
  const t = useTranslations("branch");
  const createBranchForOrg = createBranch.bind(null, organizationId);
  const [state, formAction, isPending] = useActionState<
    BranchFormState,
    FormData
  >(createBranchForOrg, undefined);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-2">
      <div className="flex gap-2">
        <Input
          name="name"
          placeholder={t("branchNamePlaceholder")}
          required
          minLength={2}
          maxLength={100}
          disabled={isPending}
        />
        <Button type="submit" disabled={isPending}>
          {t("add")}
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
