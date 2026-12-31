"use client";
import { useLang, useT } from "@/lib/i18n/react";
import { common } from "@/lib/i18n/common";
import type { Lang } from "@/lib/i18n/core";

// Each language is named in its own language, so the labels are not translated.
const OPTIONS: { lang: Lang; label: string; html: string }[] = [
  { lang: "en", label: "EN", html: "en" },
  { lang: "zh", label: "中文", html: "zh-CN" },
];

export function LanguageToggle() {
  const { lang, setLang, choosable } = useLang(),
    t = useT(common);
  if (!choosable) return null;
  return (
    <div className="lang-toggle" role="group" aria-label={t("lang.label")}>
      {OPTIONS.map((o) => (
        <button
          key={o.lang}
          type="button"
          lang={o.html}
          aria-pressed={lang === o.lang}
          onClick={() => setLang(o.lang)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
