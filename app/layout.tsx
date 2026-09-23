import type { Metadata } from "next";
import "./globals.css";
import "./enhancements.css";
import "./voyage.css";

export const metadata: Metadata = {
  title: "ISLE · 海屿棋局",
  description: "和朋友围坐一座岛。建造、交易与探索，附互动新手教学。",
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

