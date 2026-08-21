"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { signup, type AuthFormState } from "@/app/(auth)/actions";
import { FieldErrors } from "@/app/(auth)/_components/field-errors";
import { GoogleButton } from "@/app/(auth)/_components/google-button";
import { PasswordInput } from "@/app/(auth)/_components/password-input";
import { RequiredMark } from "@/app/(auth)/_components/required-mark";
import { useInlineValidation } from "@/app/(auth)/_components/use-inline-validation";
import {
  createOtpSchema,
  createSignupFieldsSchema,
} from "@/lib/validation/auth";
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

export function SignupForm() {
  const t = useTranslations("auth.signup");
  const tVerify = useTranslations("auth.verify");
  const tValidation = useTranslations("auth.validation");
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signup,
    undefined,
  );
  const { validateField, setFieldError, fieldErrors } = useInlineValidation({
    ...createSignupFieldsSchema(tValidation).shape,
    ...createOtpSchema(tValidation).shape,
  });

  // "Change details" flips back to the fields while state.step stays
  // "verify"; any new action result returns the user to the server's step.
  const [editing, setEditing] = useState(false);
  useEffect(() => setEditing(false), [state]);
  const inVerifyStep = state?.step === "verify" && !editing;

  // Controlled values: React 19 resets uncontrolled inputs after a form
  // action, which would wipe the hidden fields during the verify step and
  // block the second submit.
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    otp: "",
  });

  function updateField(name: keyof typeof values, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));
    validateField(name, value);
  }

  // Cross-field check mirroring the schema's `refine` on the server.
  function validateConfirm(password: string, confirm: string) {
    if (!confirm) return;
    setFieldError(
      "confirmPassword",
      confirm === password ? null : tValidation("passwordsMismatch"),
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{inVerifyStep ? tVerify("title") : t("title")}</CardTitle>
        <CardDescription>
          {inVerifyStep
            ? tVerify("description", { email: state?.email ?? "" })
            : t("description")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!inVerifyStep && (
          <>
            <GoogleButton label={t("google")} />
            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-muted-foreground">{t("or")}</span>
              <Separator className="flex-1" />
            </div>
          </>
        )}
        <form action={formAction} noValidate className="flex flex-col gap-4">
          {state?.error && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          {inVerifyStep && state?.info && (
            <Alert>
              <AlertDescription>{state.info}</AlertDescription>
            </Alert>
          )}
          {/* Kept mounted (hidden) during the verify step so the values are
              re-submitted alongside the OTP for full server re-validation. */}
          <div
            className={inVerifyStep ? "hidden" : "flex flex-col gap-4"}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">
                {t("name")} <RequiredMark />
              </Label>
              <Input
                id="name"
                name="name"
                placeholder={t("namePlaceholder")}
                autoComplete="name"
                value={values.name}
                onChange={(e) => updateField("name", e.target.value)}
              />
              <FieldErrors
                errors={fieldErrors("name", state?.fieldErrors?.name)}
              />
            </div>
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
                autoComplete="new-password"
                value={values.password}
                onChange={(e) => {
                  updateField("password", e.target.value);
                  validateConfirm(e.target.value, values.confirmPassword);
                }}
              />
              <FieldErrors
                errors={fieldErrors("password", state?.fieldErrors?.password)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirmPassword">
                {t("confirmPassword")} <RequiredMark />
              </Label>
              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                placeholder="••••••••"
                autoComplete="new-password"
                value={values.confirmPassword}
                onChange={(e) => {
                  updateField("confirmPassword", e.target.value);
                  validateConfirm(values.password, e.target.value);
                }}
              />
              <FieldErrors
                errors={fieldErrors(
                  "confirmPassword",
                  state?.fieldErrors?.confirmPassword,
                )}
              />
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              {t("submit")}
            </Button>
          </div>
          {inVerifyStep && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="otp">
                  {tVerify("codeLabel")} <RequiredMark />
                </Label>
                <Input
                  id="otp"
                  name="otp"
                  inputMode="numeric"
                  placeholder="000000"
                  autoComplete="one-time-code"
                  value={values.otp}
                  onChange={(e) =>
                    updateField("otp", e.target.value)
                  }
                  className="text-center font-mono text-lg tracking-[0.4em]"
                />
                <FieldErrors
                  errors={fieldErrors("otp", state?.fieldErrors?.otp)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending && <Loader2 className="size-4 animate-spin" />}
                {tVerify("submit")}
              </Button>
              <div className="flex items-center justify-between">
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  name="intent"
                  value="resend"
                  disabled={pending}
                >
                  {tVerify("resend")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() => setEditing(true)}
                >
                  {tVerify("back")}
                </Button>
              </div>
            </div>
          )}
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        {t("hasAccount")}&nbsp;
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("signIn")}
        </Link>
      </CardFooter>
    </Card>
  );
}
