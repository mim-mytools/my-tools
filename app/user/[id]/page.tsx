"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/lib/types";
import PostCard, { PlanBadge } from "@/components/PostCard";
import Avatar from "@/components/Avatar";
import FollowCounts from "@/components/FollowList";
import { BadgeCollectionCard } from "@/components/BadgeChip";

export default function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { profileOf, posts, reposts, me, following, toggleFollow } = useStore();
  const [tab, setTab] = useState<"posts" | "reposts">("posts");
  const [fetched, setFetched] = useState<Profile | null>(null);
  const [checked, setChecked] = useState(false);

  const fromStore = profileOf(id) ?? (me?.id === id ? me : undefined);
  const profile = fromStore ?? fetched ?? undefined;

  // storeに無いユーザー（直接URLアクセス等）はDBから取得する
  useEffect(() => {
    if (fromStore || !supabase) {
      setChecked(true);
      return;
    }
    let cancelled = false;
    void supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        if (data) {
          setFetched({
            id: String(data.id),
            name: String(data.name ?? ""),
            job: String(data.job ?? ""),
            bio: String(data.bio ?? ""),
            plan: (data.plan as Profile["plan"]) ?? "free",
            badges: (data.badges as string[]) ?? [],
            displayBadges: (data.display_badges as string[]) ?? [],
            avatarUrl: data.avatar_url ? String(data.avatar_url) : undefined,
            createdAt: data.created_at ? String(data.created_at) : undefined,
          });
        }
        setChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id, fromStore]);

  if (!profile) {
    return (
      <main className="page">
        <div className="empty">
          {checked ? "ユーザーが見つかりませんでした。" : "読み込み中…"}
          {checked && (
            <>
              <br />
              <Link href="/" style={{ textDecoration: "underline" }}>ホームへ戻る</Link>
            </>
          )}
        </div>
      </main>
    );
  }

  const userPosts = posts.filter((p) => p.authorId === profile.id);
  const userReposts = reposts
    .filter((r) => r.userId === profile.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .flatMap((r) => {
      const post = posts.find((p) => p.id === r.postId);
      return post ? [{ post, at: r.createdAt }] : [];
    });
  const isMine = me?.id === profile.id;
  const planLabel =
    profile.plan === "host" ? "HOSTプラン" : profile.plan === "member" ? "会員プラン" : "無料プラン";

  return (
    <main>
      <div className="page" style={{ paddingBottom: 0 }}>
        <div className="author-row">
          <Avatar profile={profile} style={{ width: 64, height: 64, fontSize: 26 }} />
          <div>
            <div className="author-name" style={{ fontSize: 19 }}>
              {profile.name}
              <PlanBadge plan={profile.plan} badges={profile.badges} displayBadges={profile.displayBadges} />
              {profile.isSample && <span className="badge sample">サンプル</span>}
            </div>
            <div className="author-job">
              {profile.job ? `${profile.job} ・ ` : ""}{planLabel}
            </div>
          </div>
        </div>
        {profile.bio && <p className="post-desc" style={{ marginTop: 12 }}>{profile.bio}</p>}
        <p className="muted" style={{ marginTop: 10 }}>
          投稿 {userPosts.length} 件 ・ <FollowCounts userId={profile.id} />
        </p>

        {isMine ? (
          <Link href="/me" className="btn sub" style={{ textAlign: "center" }}>
            マイページへ（プロフィール編集）
          </Link>
        ) : me ? (
          <button
            className={`btn ${following.has(profile.id) ? "sub" : ""}`}
            onClick={() => toggleFollow(profile.id)}
          >
            {following.has(profile.id) ? "フォロー中（タップで解除）" : "フォローする"}
          </button>
        ) : (
          <p className="muted" style={{ marginTop: 16 }}>
            フォローするには<Link href="/login" style={{ textDecoration: "underline" }}>無料登録</Link>が必要です。
          </p>
        )}

        {profile.badges.length > 0 && (
          <>
            <h2>獲得バッジ</h2>
            <div className="badge-case-grid">
              {profile.badges.map((b) => <BadgeCollectionCard key={b} badge={b} />)}
            </div>
          </>
        )}

      </div>
      <div className="tabs">
        <button className={`tab ${tab === "posts" ? "active" : ""}`} onClick={() => setTab("posts")}>
          投稿 {userPosts.length}
        </button>
        <button className={`tab ${tab === "reposts" ? "active" : ""}`} onClick={() => setTab("reposts")}>
          リポスト {userReposts.length}
        </button>
      </div>
      {tab === "posts" ? (
        userPosts.length === 0 ? (
          <div className="empty">まだ投稿がありません。</div>
        ) : (
          userPosts.map((post) => <PostCard key={post.id} post={post} />)
        )
      ) : userReposts.length === 0 ? (
        <div className="empty">まだリポストがありません。</div>
      ) : (
        userReposts.map(({ post }) => (
          <PostCard key={`repost-${post.id}`} post={post} repostedById={profile.id} />
        ))
      )}
    </main>
  );
}
