"use client";
import { useMemo } from "react";
import { useLang } from "@/lib/i18n/react";
import { isleText } from "@/lib/isle/text";

/** Catan text in the current language. */
export function useIsleText() {
  const { lang } = useLang();
  return useMemo(() => isleText(lang), [lang]);
}
