import type { Metadata } from "next";

import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { CookieBanner } from "@/features/legal/ui/cookie-banner";

import "./globals.css";
import "./cover-fonts.css";
import "./villa-fonts.css";
import "@/features/constructor/ui/theme/cover.module.css";
import "./studio-foundation.css";

export const metadata: Metadata = {
  icons: { apple: { url: "/studio-180.png?v=2", sizes: "180x180", type: "image/png" } },
  title: "Пара зовёт · Студия свадебных приглашений",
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
        <CookieBanner templates={selectableEditorialThemes.map(theme => theme.slug)} />
      </body>
    </html>
  );
}
