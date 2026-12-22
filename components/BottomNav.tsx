"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav">
      <Link href="/" className={`nav-item ${pathname === "/" ? "active" : ""}`}>
        <span className="icon">⌂</span>ホーム
      </Link>
      <Link href="/search" className={`nav-item ${pathname === "/search" ? "active" : ""}`}>
        <span className="icon">⌕</span>検索
      </Link>
      <Link href="/new" className="nav-post">
        <span className="plus">＋</span>投稿
      </Link>
      <Link href="/favorites" className={`nav-item ${pathname === "/favorites" ? "active" : ""}`}>
        <span className="icon">★</span>お気に入り
      </Link>
      <Link href="/me" className={`nav-item ${pathname === "/me" ? "active" : ""}`}>
        <span className="icon">◉</span>マイページ
      </Link>
    </nav>
  );
}
