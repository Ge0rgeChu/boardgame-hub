import type { Metadata } from "next";
import Preview from "@/components/sanguosha/preview";
import "./sanguosha.css";
export const metadata: Metadata = {
  title: "三国杀 · 牌桌预览 | 棋牌室",
  description: "经典标准版武将与牌面图鉴，以及本地操作演示。",
};
export default function Page() {
  return <Preview />;
}
