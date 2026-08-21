import { z } from "zod";

/** Matches both `useTranslations` and `getTranslations`'s return type. */
type Translator = (key: string) => string;

// Used only by auth.ts's Credentials `authorize()`, where a failed parse
// just returns `null` — the message text is never surfaced, so no
// translation is needed there.
export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export function createLoginSchema(t: Translator) {
  return z.object({
    email: z.email(t("emailInvalid")),
    password: z.string().min(1, t("passwordRequired")),
  });
}

// Per-field rules, shared by the server action (full parse) and the forms'
// inline validation (field-by-field parse via `.shape`).
export function createSignupFieldsSchema(t: Translator) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(2, t("nameMin"))
      .max(100, t("nameMax")),
    email: z.email(t("emailInvalid")),
    password: z
      .string()
      .min(8, t("passwordMin"))
      .max(72, t("passwordMax")),
    confirmPassword: z.string().min(1, t("confirmPasswordRequired")),
  });
}

export function createSignupSchema(t: Translator) {
  return createSignupFieldsSchema(t).refine(
    (data) => data.password === data.confirmPassword,
    {
      message: t("passwordsMismatch"),
      path: ["confirmPassword"],
    },
  );
}

export function createOtpSchema(t: Translator) {
  return z.object({
    otp: z.string().regex(/^\d{6}$/, t("otpInvalid")),
  });
}

export type LoginInput = z.infer<ReturnType<typeof createLoginSchema>>;
export type SignupInput = z.infer<ReturnType<typeof createSignupSchema>>;
