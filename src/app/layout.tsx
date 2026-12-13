import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WorldOS // AI Simulation Text RPG",
  description:
    "ローカルJSONで世界状態を管理するWorldOS風AIシミュレーション・テキストRPG",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="dark h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full bg-[#060911] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
