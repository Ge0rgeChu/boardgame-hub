import Sanguosha from "@/components/sanguosha/online";
import { LangScope } from "@/lib/i18n/react";
import "../sanguosha-preview/sanguosha.css";
import "./table.css";
import "./card-table.css";
import "./play-table.css";
import "./presentation.css";
import "./modes.css";
export const metadata = { title: "三国杀 · 经典版 · 2–10人多种玩法 · 棋牌室" };
export default function Page() {
  // Sanguosha is Chinese only for now.
  return (
    <LangScope lang="zh">
      <Sanguosha />
    </LangScope>
  );
}
