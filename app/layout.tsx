import type { Metadata } from "next";
import { Google_Sans, JetBrains_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { auth } from "@/auth";
import { APP_NAME } from "@/lib/config";
import { getActiveMembership } from "@/lib/org";
import { themeStyle } from "@/lib/theme";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

// Google Sans covers both Latin and Khmer scripts, so a single font
// serves both locales.
const googleSans = Google_Sans({
  variable: "--font-google-sans",
  subsets: ["latin", "khmer"],
});

// Used for displayed numbers (stats, amounts, IDs).
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description: `${APP_NAME} — multi-tenant SaaS application`,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  // The active organization's theme color drives `--primary` app-wide.
  // Applied on <body> so portaled UI (popups, dialogs) inherits it too.
  const session = await auth();
  const membership = session?.user?.id
    ? await getActiveMembership(session.user.id)
    : null;

  return (
    <html
      lang={locale}
      className={`${googleSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body
        className="min-h-full flex flex-col"
        style={themeStyle(membership?.organization.themeColor)}
      >
        <NextIntlClientProvider locale={locale} messages={messages}>
          <TooltipProvider>{children}</TooltipProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
