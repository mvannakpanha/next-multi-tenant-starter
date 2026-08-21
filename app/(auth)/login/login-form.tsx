"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { login, type AuthFormState } from "@/app/(auth)/actions";
import { FieldErrors } from "@/app/(auth)/_components/field-errors";
import { GoogleButton } from "@/app/(auth)/_components/google-button";
import { PasswordInput } from "@/app/(auth)/_components/password-input";
import { RequiredMark } from "@/app/(auth)/_components/required-mark";
import { useInlineValidation } from "@/app/(auth)/_components/use-inline-validation";
import { createLoginSchema } from "@/lib/validation/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export function LoginForm() {
  const t = useTranslations("auth.login");
  const tValidation = useTranslations("auth.validation");
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    login,
    undefined,
  );
  const { validateField, fieldErrors } = useInlineValidation(
    createLoginSchema(tValidation).shape,
  );

  // Controlled values: React 19 resets uncontrolled inputs after a form
  // action, which would wipe what the user typed right when a submit fails
  // and they need to recheck it.
  const [values, setValues] = useState({ email: "", password: "" });

  function updateField(name: keyof typeof values, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));
    validateField(name, value);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <GoogleButton label={t("google")} />
        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-xs text-muted-foreground">{t("or")}</span>
          <Separator className="flex-1" />
        </div>
        <form action={formAction} noValidate className="flex flex-col gap-4">
          {state?.error && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">
              {t("email")} <RequiredMark />
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={values.email}
              onChange={(e) => updateField("email", e.target.value)}
            />
            <FieldErrors
              errors={fieldErrors("email", state?.fieldErrors?.email)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">
              {t("password")} <RequiredMark />
            </Label>
            <PasswordInput
              id="password"
              name="password"
              placeholder="••••••••"
              autoComplete="current-password"
              value={values.password}
              onChange={(e) => updateField("password", e.target.value)}
            />
            <FieldErrors
              errors={fieldErrors("password", state?.fieldErrors?.password)}
            />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            {t("submit")}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        {t("noAccount")}&nbsp;
        <Link
          href="/signup"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("signUp")}
        </Link>
      </CardFooter>
    </Card>
  );
}
