import type { Metadata } from "next";
import "./globals.css";
import "./enhancements.css";
import "./voyage.css";
import "./world.css";
import "./paper-board.css";

export const metadata: Metadata = {
  title: "同桌 · 大富翁与海屿棋局",
  description: "和朋友一起玩。世界巡游大富翁与海屿棋局，免登录开房、实战教学、刷新续局。",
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
