"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/client";
import { isLocale, LOCALE_COOKIE } from "@/i18n/config";

export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;

  // Cookie keeps the preference working on public pages and before login.
  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  // Signed-in users: persist on the User record so the preference follows
  // them across devices.
  const session = await auth();
  if (session?.user?.id) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { locale },
    });
  }

  revalidatePath("/", "layout");
}
