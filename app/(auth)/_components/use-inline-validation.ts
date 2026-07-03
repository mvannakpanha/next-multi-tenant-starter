"use client";

import { useState } from "react";
import type { z } from "zod";

/**
 * Field-by-field client-side validation against the same Zod schemas the
 * server actions use. Purely a UX layer — the server action re-validates
 * the whole payload, so bypassing this changes nothing security-wise.
 */
export function useInlineValidation(shape: Record<string, z.ZodType>) {
  // undefined = not yet validated (fall back to server errors),
  // null = validated and valid, string = validation message.
  const [clientErrors, setClientErrors] = useState<
    Record<string, string | null>
  >({});

  function validateField(name: string, value: unknown) {
    const schema = shape[name];
    if (!schema) return;
    const result = schema.safeParse(value);
    setFieldError(
      name,
      result.success ? null : (result.error.issues[0]?.message ?? null),
    );
  }

  function setFieldError(name: string, message: string | null) {
    setClientErrors((prev) => ({ ...prev, [name]: message }));
  }

  /** Client result once the field has been touched, server errors before. */
  function fieldErrors(
    name: string,
    serverErrors?: string[],
  ): string[] | undefined {
    if (name in clientErrors) {
      const message = clientErrors[name];
      return message ? [message] : undefined;
    }
    return serverErrors;
  }

  return { validateField, setFieldError, fieldErrors };
}
