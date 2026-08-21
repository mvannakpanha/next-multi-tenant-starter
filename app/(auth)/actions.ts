"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { APP_NAME } from "@/lib/config";
import { prisma } from "@/lib/db/client";
import { sendEmail } from "@/lib/email";
import {
  createLoginSchema,
  createOtpSchema,
  createSignupSchema,
} from "@/lib/validation/auth";
import {
  createEmailVerificationCode,
  verifyEmailCode,
} from "@/lib/verification";

export type AuthFormState =
  | {
      error?: string;
      info?: string;
      fieldErrors?: Record<string, string[] | undefined>;
      /** Signup only: "verify" = OTP was emailed, show the code step. */
      step?: "verify";
      /** Signup only: email the OTP was sent to (for display). */
      email?: string;
    }
  | undefined;

export async function login(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const tValidation = await getTranslations("auth.validation");
  const parsed = createLoginSchema(tValidation).safeParse(
    Object.fromEntries(formData),
  );
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      const t = await getTranslations("auth.errors");
      return {
        error:
          error.type === "CredentialsSignin"
            ? t("invalidCredentials")
            : t("somethingWentWrong"),
      };
    }
    // signIn redirects on success by throwing — let Next.js handle it.
    throw error;
  }
}

async function sendVerificationCode(
  email: string,
): Promise<"sent" | "cooldown"> {
  const result = await createEmailVerificationCode(email);
  if ("cooldown" in result) return "cooldown";

  await sendEmail({
    to: email,
    subject: `${APP_NAME} verification code: ${result.code}`,
    text: `Your ${APP_NAME} verification code is: ${result.code}\n\nIt expires in 10 minutes. If you didn't request this, you can ignore this email.`,
  });
  return "sent";
}

/**
 * Two-phase signup with email ownership verification:
 *  1. No `otp` in the form data → validate, email a 6-digit code, return
 *     the "verify" step. The account is NOT created yet.
 *  2. `otp` present → re-validate everything, check the code server-side,
 *     and only then create the account and sign in.
 * A submit with `intent=resend` re-issues the code (60s cooldown).
 */
export async function signup(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const tValidation = await getTranslations("auth.validation");
  const parsed = createSignupSchema(tValidation).safeParse(
    Object.fromEntries(formData),
  );
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const { name, email, password } = parsed.data;
  const t = await getTranslations("auth");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: t("errors.emailExists") };
  }

  if (formData.get("intent") === "resend") {
    const sent = await sendVerificationCode(email);
    return sent === "sent"
      ? { step: "verify", email, info: t("verify.codeSent") }
      : { step: "verify", email, error: t("verify.resendCooldown") };
  }

  const otp = formData.get("otp");
  if (typeof otp !== "string" || otp.trim() === "") {
    // Phase 1 — prove email ownership before any account exists.
    const sent = await sendVerificationCode(email);
    return sent === "sent"
      ? { step: "verify", email, info: t("verify.codeSent") }
      : { step: "verify", email, info: t("verify.codeAlreadySent") };
  }

  const otpParsed = createOtpSchema(tValidation).safeParse({
    otp: otp.trim(),
  });
  if (!otpParsed.success) {
    return {
      step: "verify",
      email,
      fieldErrors: z.flattenError(otpParsed.error).fieldErrors,
    };
  }

  // Phase 2 — the code must match what we emailed.
  const verdict = await verifyEmailCode(email, otpParsed.data.otp);
  if (verdict !== "valid") {
    return { step: "verify", email, error: t(`verify.${verdict}`) };
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await prisma.user.create({
      data: { name, email, passwordHash, emailVerified: new Date() },
    });
  } catch {
    // Unique-constraint race: the email registered between check and create.
    return { error: t("errors.emailExists") };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: t("errors.signInAfterSignupFailed") };
    }
    throw error;
  }
}

export async function loginWithGoogle() {
  await signIn("google", { redirectTo: "/dashboard" });
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
