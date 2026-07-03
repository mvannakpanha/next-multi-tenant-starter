import { createHash, randomInt } from "node:crypto";
import { prisma } from "@/lib/db/client";

const OTP_TTL_MS = 10 * 60 * 1000; // codes live 10 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // one code per email per minute
const MAX_ATTEMPTS = 5;

function hashCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

export type CreateCodeResult = { code: string } | { cooldown: true };

/**
 * Creates (or replaces) the signup OTP for an email. Refuses with `cooldown`
 * when a code was already issued less than a minute ago, which rate-limits
 * both accidental double-submits and abuse of the email sender.
 */
export async function createEmailVerificationCode(
  email: string,
): Promise<CreateCodeResult> {
  const existing = await prisma.emailVerificationCode.findUnique({
    where: { email },
  });
  if (
    existing &&
    Date.now() - existing.createdAt.getTime() < RESEND_COOLDOWN_MS
  ) {
    return { cooldown: true };
  }

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const data = {
    codeHash: hashCode(code),
    attempts: 0,
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
    createdAt: new Date(),
  };
  await prisma.emailVerificationCode.upsert({
    where: { email },
    create: { email, ...data },
    update: data,
  });
  return { code };
}

export type VerifyCodeResult =
  | "valid"
  | "invalid"
  | "expired"
  | "tooManyAttempts";

export async function verifyEmailCode(
  email: string,
  code: string,
): Promise<VerifyCodeResult> {
  const record = await prisma.emailVerificationCode.findUnique({
    where: { email },
  });
  if (!record) return "expired";

  if (record.expiresAt < new Date()) {
    await prisma.emailVerificationCode.delete({ where: { email } });
    return "expired";
  }
  if (record.attempts >= MAX_ATTEMPTS) {
    await prisma.emailVerificationCode.delete({ where: { email } });
    return "tooManyAttempts";
  }
  if (hashCode(code) !== record.codeHash) {
    await prisma.emailVerificationCode.update({
      where: { email },
      data: { attempts: { increment: 1 } },
    });
    return "invalid";
  }

  await prisma.emailVerificationCode.delete({ where: { email } });
  return "valid";
}
