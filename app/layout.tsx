import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import BottomNav from "@/components/BottomNav";

export const metadata: Metadata = {
  title: "MY TOOLS | 好きな工具と、人を繋ぐ。",
  description:
    "工具箱の写真を共有する工具専門コミュニティ。自動車整備士をはじめ、工具を扱うすべての人へ。",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "MY TOOLS" },
  icons: { apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#101114",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <StoreProvider>
          <div className="shell">
            <header className="topbar">
              <Link href="/" className="logo">
                MY TOOLS
                <small>好きな工具と、人を繋ぐ。</small>
              </Link>
              <nav className="top-links">
                <Link href="/contests">グランプリ</Link>
                <Link href="/plans">プラン</Link>
              </nav>
            </header>
            {children}
            <footer className="footer-links">
              <Link href="/terms">利用規約</Link>
              <Link href="/privacy">プライバシー</Link>
              <Link href="/pr">PR表記について</Link>
              <span>運営：MiM</span>
            </footer>
          </div>
          <BottomNav />
        </StoreProvider>
      </body>
    </html>
  );
}
