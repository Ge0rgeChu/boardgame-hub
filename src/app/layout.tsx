import { withBase } from "@/lib/base-path";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LANG_COOKIE, detectLang, htmlLang, translate } from "@/lib/i18n/core";
import { common } from "@/lib/i18n/common";
import { LangProvider } from "@/lib/i18n/react";
import "./globals.css";
import "./enhancements.css";
import "./voyage.css";
import "./world.css";
import "./paper-board.css";
import "./jail.css";
import "./isle-upgrades.css";
import "./tabletop.css";
import "./playing-print.css"; // Shared game surfaces
import "./font-faces.css";
import "./typography.css";
import "./seafarers.css";
import "./avalon.css";
import "./avalon-art.css";
import "./isle-duo.css"; // Two-player ISLE only
import "./isle-table.css"; // The Catan table on the shared table skeleton
import "./world-table.css"; // The World Tour table on the shared table skeleton
import "./avalon-table.css"; // The Avalon table on the shared table skeleton
import "./shell.css"; // Shared gutter, dialogs and hub shelf from before the UI system
import "./ui.css"; // Design variables and shared components; keep last

// A saved choice (cookie) wins; otherwise English.
async function requestLang() {
  return detectLang((await cookies()).get(LANG_COOKIE)?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await requestLang();
  return {
    title: translate(common, lang, "site.title"),
    description: translate(common, lang, "site.description"),
    icons: {
      icon: withBase("/favicon.svg"),
      shortcut: withBase("/favicon.svg"),
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = await requestLang();
  return (
    <html lang={htmlLang(lang)}>
      <body className="antialiased">
        <LangProvider initial={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
