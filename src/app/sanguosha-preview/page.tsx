import type { Metadata } from "next";
import { cookies } from "next/headers";
import Preview from "@/components/sanguosha/preview";
import { LANG_COOKIE, detectLang, translate } from "@/lib/i18n/core";
import { sgsUi } from "@/lib/sanguosha/ui";
import "./sanguosha.css";
export async function generateMetadata(): Promise<Metadata> {
  const lang = detectLang((await cookies()).get(LANG_COOKIE)?.value);
  return {
    title: translate(sgsUi, lang, "sgs.ui.meta.previewTitle"),
    description: translate(sgsUi, lang, "sgs.ui.meta.previewDescription"),
  };
}
export default function Page() {
  return <Preview />;
}
