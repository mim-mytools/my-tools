"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import PostCard from "@/components/PostCard";
import type { Post } from "@/lib/types";

type Tab = "new" | "popular" | "following";

interface FeedItem {
  key: string;
  post: Post;
  at: string;
  repostedById?: string;
}

function Announcements() {
  const { announcements } = useStore();
  const [openId, setOpenId] = useState<string | null>(null);
  const list = useMemo(
    () =>
      [...announcements]
        .sort((a, b) =>
          a.pinned === b.pinned
            ? b.createdAt.localeCompare(a.createdAt)
            : a.pinned
              ? -1
              : 1
        )
        .slice(0, 3),
    [announcements]
  );
  if (list.length === 0) return null;
  return (
    <section className="announce" aria-label="運営からのお知らせ">
      <div className="announce-head">運営からのお知らせ</div>
      {list.map((a) => {
        const open = openId === a.id;
        const date = new Date(a.createdAt);
        return (
          <button
            key={a.id}
            className="announce-item"
            onClick={() => setOpenId(open ? null : a.id)}
            aria-expanded={open}
          >
            <span className="announce-title">
              <span>
                {a.pinned ? "📌 " : ""}
                {a.title}
              </span>
              <span className="announce-date">
                {Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("ja-JP")}
                {open ? " ▲" : " ▼"}
              </span>
            </span>
            {open && a.body && <span className="announce-body" style={{ display: "block" }}>{a.body}</span>}
          </button>
        );
      })}
    </section>
  );
}

export default function HomePage() {
  const { posts, reposts, following, me, blocked } = useStore();
  const [tab, setTab] = useState<Tab>("new");

  const visible = useMemo<FeedItem[]>(() => {
    const base = posts.filter((p) => !blocked.has(p.authorId));
    if (tab === "popular")
      return [...base]
        .sort((a, b) => b.likeCount - a.likeCount)
        .map((post) => ({ key: post.id, post, at: post.createdAt }));
    if (tab === "following") {
      const own: FeedItem[] = base
        .filter((p) => following.has(p.authorId))
        .map((post) => ({ key: `post-${post.id}`, post, at: post.createdAt }));
      const reps: FeedItem[] = reposts
        .filter((r) => following.has(r.userId) && !blocked.has(r.userId))
        .flatMap((r) => {
          const post = base.find((p) => p.id === r.postId);
          return post
            ? [{ key: `repost-${r.userId}-${r.postId}`, post, at: r.createdAt, repostedById: r.userId }]
            : [];
        });
      return [...own, ...reps].sort((a, b) => b.at.localeCompare(a.at));
    }
    return [...base]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((post) => ({ key: post.id, post, at: post.createdAt }));
  }, [posts, reposts, tab, following, blocked]);

  return (
    <main>
      <Announcements />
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
        visible.map((item) => (
          <PostCard key={item.key} post={item.post} repostedById={item.repostedById} />
        ))
      )}
    </main>
  );
}
