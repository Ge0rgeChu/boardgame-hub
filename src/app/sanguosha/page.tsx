import type { Metadata } from "next";
import { cookies } from "next/headers";
import Sanguosha from "@/components/sanguosha/online";
import { LANG_COOKIE, detectLang, translate } from "@/lib/i18n/core";
import { sgsUi } from "@/lib/sanguosha/ui";
import "../sanguosha-preview/sanguosha.css";
import "./table.css";
import "./card-table.css";
import "./play-table.css";
import "./presentation.css";
import "./modes.css";
export async function generateMetadata(): Promise<Metadata> {
  const lang = detectLang((await cookies()).get(LANG_COOKIE)?.value);
  return { title: translate(sgsUi, lang, "sgs.ui.meta.title") };
}
export default function Page() {
  return <Sanguosha />;
}
