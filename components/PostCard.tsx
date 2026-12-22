"use client";

import Link from "next/link";
import type { Post } from "@/lib/types";
import { useStore } from "@/lib/store";
import Avatar from "@/components/Avatar";
import BadgeChip from "@/components/BadgeChip";
import BadgeIcon from "@/components/BadgeIcon";
import { selectedDisplayBadges } from "@/lib/badges";

export function PostVisual({ post }: { post: Post }) {
  if (post.images.length > 0) {
    return (
      <div className="post-img-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="post-img" src={post.images[0]} alt={post.title} />
        {post.isSample && <span className="sample-img-label">※画像はサンプルです</span>}
      </div>
    );
  }
  return (
    <div
      className="post-visual"
      style={{
        background: `linear-gradient(150deg, hsl(${post.hue} 45% 26%), hsl(${post.hue} 55% 12%))`,
      }}
    >
      <div className="maker">{post.boxMaker || "MY TOOLS"}</div>
      <div className="model">{post.boxModel}</div>
      <div className="model">工具箱の写真</div>
    </div>
  );
}

export function PlanBadge({
  plan, badges, displayBadges,
}: { plan: string; badges: string[]; displayBadges?: string[] }) {
  const selected = selectedDisplayBadges(badges, displayBadges);
  return (
    <>
      {plan === "host" && (<span className="badge-plan host"><BadgeIcon design="crown" material="silver" rank={3} size={18} title="HOST" />HOST</span>)}
      {plan === "member" && (<span className="badge-plan member"><BadgeIcon design="wrench" material="gray" rank={2} size={18} title="MEMBER" />MEMBER</span>)}
      {selected.length > 0
        ? selected.map((b) => <BadgeChip key={b} badge={b} />)
        : (<>
            {badges.includes("FOUNDING MEMBER") && (
              <BadgeChip badge="FOUNDING MEMBER" />
            )}
            {badges
              .filter((b) => b.startsWith("🏆") || b.startsWith("WIN:"))
              .slice(0, 3)
              .map((b) => <BadgeChip key={b} badge={b} />)}
          </>)}
    </>
  );
}

export function RepostButton({ postId }: { postId: string }) {
  const { me, reposted, repostCountOf, toggleRepost } = useStore();
  const count = repostCountOf(postId);
  if (!me) {
    return (
      <Link href="/login" className="action-btn" aria-label="リポストするにはログイン">
        🔁 {count}
      </Link>
    );
  }
  return (
    <button
      className={`action-btn ${reposted.has(postId) ? "repost-on" : ""}`}
      onClick={() => toggleRepost(postId)}
      aria-pressed={reposted.has(postId)}
    >
      🔁 {count}
    </button>
  );
}

export default function PostCard({
  post, repostedById,
}: { post: Post; repostedById?: string }) {
  const { profileOf, me, liked, saved, following, toggleLike, toggleSave, toggleFollow } =
    useStore();
  const author = profileOf(post.authorId);
  const reposter = repostedById ? profileOf(repostedById) : undefined;
  const isMine = me?.id === post.authorId;

  return (
    <article className="card">
      {repostedById && (
        <div className="repost-head">
          🔁{" "}
          <Link href={`/user/${repostedById}`}>{reposter?.name ?? "ユーザー"}さんがリポスト</Link>
        </div>
      )}
      <Link href={`/post/${post.id}`}>
        <PostVisual post={post} />
      </Link>
      <div className="card-body">
        <div className="author-row">
          <Link href={`/user/${post.authorId}`} aria-label={`${author?.name ?? "投稿者"}のプロフィール`}>
            <Avatar profile={author} />
          </Link>
          <div>
            <div className="author-name">
              <Link href={`/user/${post.authorId}`}>{author?.name ?? "不明なユーザー"}</Link>
              {author && <PlanBadge plan={author.plan} badges={author.badges} displayBadges={author.displayBadges} />}
              {post.isSample && <span className="badge sample">サンプル投稿</span>}
            </div>
            <div className="author-job">
              {author?.job} ・ {post.boxMaker} {post.boxModel}
            </div>
          </div>
          {me && !isMine && (
            <button
              className={`follow-btn ${following.has(post.authorId) ? "on" : ""}`}
              onClick={() => toggleFollow(post.authorId)}
            >
              {following.has(post.authorId) ? "フォロー中" : "フォロー"}
            </button>
          )}
        </div>
        <Link href={`/post/${post.id}`}>
          <div className="post-title">{post.title}</div>
          <p className="post-desc">{post.description}</p>
        </Link>
        <div className="actions">
          <button
            className={`action-btn ${liked.has(post.id) ? "on" : ""}`}
            onClick={() => toggleLike(post.id)}
          >
            {liked.has(post.id) ? "♥" : "♡"} {post.likeCount}
          </button>
          <Link href={`/post/${post.id}`} className="action-btn">
            💬 {post.commentCount}
          </Link>
          <RepostButton postId={post.id} />
          <button
            className={`action-btn ${saved.has(post.id) ? "saved-on" : ""}`}
            onClick={() => toggleSave(post.id)}
          >
            {saved.has(post.id) ? "★" : "☆"} 保存
          </button>
        </div>
      </div>
    </article>
  );
}
