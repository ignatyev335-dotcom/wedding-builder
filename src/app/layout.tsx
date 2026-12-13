import type { Metadata } from "next";

import { CookieBanner } from "@/features/legal/ui/cookie-banner";

import "./globals.css";
import "./studio-foundation.css";

export const metadata: Metadata = {
  title: "Vowly · Студия свадебных приглашений",
  description:
    "Соберите свадебное приглашение, отправьте ссылку и получайте ответы гостей в одном месте.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
