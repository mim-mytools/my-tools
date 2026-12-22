"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import PostCard from "@/components/PostCard";

type Tab = "new" | "popular" | "following";

export default function HomePage() {
  const { posts, following, me, blocked } = useStore();
  const [tab, setTab] = useState<Tab>("new");

  const visible = useMemo(() => {
    const base = posts.filter((p) => !blocked.has(p.authorId));
    if (tab === "popular") return [...base].sort((a, b) => b.likeCount - a.likeCount);
    if (tab === "following")
      return base
        .filter((p) => following.has(p.authorId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return [...base].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [posts, tab, following, blocked]);

  return (
    <main>
      <div className="tabs">
        <button className={`tab ${tab === "new" ? "active" : ""}`} onClick={() => setTab("new")}>
          新着
        </button>
        <button
          className={`tab ${tab === "popular" ? "active" : ""}`}
          onClick={() => setTab("popular")}
        >
          人気
        </button>
        <button
          className={`tab ${tab === "following" ? "active" : ""}`}
          onClick={() => setTab("following")}
        >
          フォロー
        </button>
      </div>

      {tab === "following" && visible.length === 0 ? (
        <div className="empty">
          {me ? (
            <>
              まだフォロー中のアカウントの投稿がありません。
              <br />
              気になる投稿者を見つけたらフォローしてみましょう。
            </>
          ) : (
            <>
              フォロータブを使うには登録が必要です。
              <br />
              <Link href="/login" style={{ textDecoration: "underline" }}>
                無料登録はこちら
              </Link>
            </>
          )}
          <br />
          <button className="btn sub" style={{ maxWidth: 260, margin: "18px auto 0" }} onClick={() => setTab("new")}>
            新着の投稿を見る
          </button>
        </div>
      ) : (
        visible.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </main>
  );
}
