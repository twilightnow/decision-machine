import type { Metadata } from "next";
import "@fontsource-variable/noto-serif-sc/wght.css";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "決策機 002 · Decision Machine",
  description: "把一件拿不定的事交给容错、目标、选项、净值四道闸依次审议，由固定规则裁定结论，并写明下一步。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-Hans"
      data-lang="zh"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
