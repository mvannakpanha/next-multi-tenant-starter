import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/client";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "./config";

export default getRequestConfig(async () => {
  let locale: string | undefined;

  // Signed-in users: the locale stored on their User record wins.
  const session = await auth();
  if (session?.user?.id) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { locale: true },
    });
    locale = user?.locale;
  }

  // Anonymous visitors (or missing user row): fall back to the cookie.
  if (!locale) {
    locale = (await cookies()).get(LOCALE_COOKIE)?.value;
  }

  const resolved = isLocale(locale) ? locale : defaultLocale;

  return {
    locale: resolved,
    messages: (await import(`../messages/${resolved}.json`)).default,
  };
});
