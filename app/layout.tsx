import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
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
import "./shell.css"; // Shared header, gutter and footer; keep last

// A saved choice (cookie) wins; otherwise English unless the browser asks for Chinese first.
async function requestLang() {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return detectLang(jar.get(LANG_COOKIE)?.value, head.get("accept-language"));
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await requestLang();
  return {
    title: translate(common, lang, "site.title"),
    description: translate(common, lang, "site.description"),
    icons: {
      icon: "/favicon.svg",
      shortcut: "/favicon.svg",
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
