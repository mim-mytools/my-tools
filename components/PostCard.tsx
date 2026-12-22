"use client";

import Link from "next/link";
import type { Post } from "@/lib/types";
import { useStore } from "@/lib/store";
import Avatar from "@/components/Avatar";

export function PostVisual({ post }: { post: Post }) {
  if (post.images.length > 0) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="post-img" src={post.images[0]} alt={post.title} />;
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

export function PlanBadge({ plan, badges }: { plan: string; badges: string[] }) {
  return (
    <>
      {plan === "host" && <span className="badge gold">HOST</span>}
      {plan === "member" && <span className="badge member">MEMBER</span>}
      {badges.includes("FOUNDING MEMBER") && (
        <span className="badge gold">FOUNDING MEMBER</span>
      )}
      {badges
        .filter((b) => b.startsWith("🏆"))
        .map((b) => (
          <span key={b} className="badge gold">{b}</span>
        ))}
    </>
  );
}

export default function PostCard({ post }: { post: Post }) {
  const { profileOf, me, liked, saved, following, toggleLike, toggleSave, toggleFollow } =
    useStore();
  const author = profileOf(post.authorId);
  const isMine = me?.id === post.authorId;

  return (
    <article className="card">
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
              {author && <PlanBadge plan={author.plan} badges={author.badges} />}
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
