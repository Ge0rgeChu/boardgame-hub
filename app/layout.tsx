import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "棋牌室 · 阿瓦隆、大富翁、卡坦岛与三国杀",
  description: "阿瓦隆、大富翁、卡坦岛与三国杀在线桌游，免登录开房、规则速查、刷新续局。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
