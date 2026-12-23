"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { PlanBadge, PostVisual, RepostButton } from "@/components/PostCard";
import Avatar from "@/components/Avatar";
import { AFFILIATE_LINKS_ENABLED } from "@/lib/features";

function purchaseLinks(maker: string, name: string) {
  const q = encodeURIComponent(`${maker} ${name}`);
  const amazonTag = process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG;
  const rakutenId = process.env.NEXT_PUBLIC_RAKUTEN_AFFILIATE_ID;
  return {
    amazon: `https://www.amazon.co.jp/s?k=${q}${amazonTag ? `&tag=${amazonTag}` : ""}`,
    rakuten: rakutenId
      ? `https://hb.afl.rakuten.co.jp/ichiba/${rakutenId}/?pc=${encodeURIComponent(`https://search.rakuten.co.jp/search/mall/${q}/`)}`
      : `https://search.rakuten.co.jp/search/mall/${q}/`,
  };
}

export default function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const store = useStore();
  const { posts, comments, profileOf, me, liked, saved, following } = store;
  const [body, setBody] = useState("");
  const [imgIdx, setImgIdx] = useState(0);
  const [reported, setReported] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const router = useRouter();

  const post = posts.find((p) => p.id === id);
  if (!post) {
    return (
      <main className="page">
        <div className="empty">投稿が見つかりませんでした。</div>
      </main>
    );
  }
  const author = profileOf(post.authorId);
  const postComments = comments.filter((c) => c.postId === post.id);
  const isMine = me?.id === post.authorId;

  return (
    <main>
      <article className="card">
        {post.images.length > 1 ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="post-img" src={post.images[imgIdx]} alt={post.title} />
            <div className="chip-row" style={{ padding: "10px 16px 0" }}>
              {post.images.map((_, i) => (
                <button key={i} className={`chip ${i === imgIdx ? "active" : ""}`} onClick={() => setImgIdx(i)}>
                  {i + 1}枚目
                </button>
              ))}
            </div>
          </>
        ) : (
          <PostVisual post={post} />
        )}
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
                onClick={() => store.toggleFollow(post.authorId)}
              >
                {following.has(post.authorId) ? "フォロー中" : "フォロー"}
              </button>
            )}
          </div>

          <div className="post-title">{post.title}</div>
          <p className="post-desc">{post.description}</p>

          <div className="actions">
            <button
              className={`action-btn ${liked.has(post.id) ? "on" : ""}`}
              onClick={() => store.toggleLike(post.id)}
            >
              {liked.has(post.id) ? "♥" : "♡"} {post.likeCount}
            </button>
            <span className="action-btn">💬 {post.commentCount}</span>
            <RepostButton postId={post.id} />
            <button
              className={`action-btn ${saved.has(post.id) ? "saved-on" : ""}`}
              onClick={() => store.toggleSave(post.id)}
            >
              {saved.has(post.id) ? "★" : "☆"} 保存
            </button>
          </div>

          {post.tools.length > 0 && (
            <>
              <h2 style={{ fontSize: 15, margin: "22px 0 4px" }}>
                この工具箱の工具{AFFILIATE_LINKS_ENABLED && <span className="pr-tag">PR</span>}
              </h2>
              {AFFILIATE_LINKS_ENABLED && (
                <p className="muted">購入リンクはMiMのアフィリエイトリンクです。</p>
              )}
              {post.tools.map((t) => {
                const links = purchaseLinks(t.maker, t.name);
                return (
                  <div key={`${t.maker}-${t.name}`} className="tool-link">
                    <span>
                      {t.maker} {t.name}
                    </span>
                    {AFFILIATE_LINKS_ENABLED && (
                      <span style={{ display: "flex", gap: 12, fontSize: 13 }}>
                        <a href={links.amazon} target="_blank" rel="noopener noreferrer sponsored">
                          Amazon
                        </a>
                        <a href={links.rakuten} target="_blank" rel="noopener noreferrer sponsored">
                          楽天
                        </a>
                      </span>
                    )}
                  </div>
                );
              })}
            </>
          )}

          {isMine && !post.isSample && (
            <div style={{ marginTop: 20 }}>
              <button
                className="action-btn"
                style={{ color: "#ff8a9b" }}
                disabled={deleting}
                onClick={async () => {
                  const entered = store.entries.some((e) => e.postId === post.id);
                  const msg = entered
                    ? "この投稿を削除しますか？元に戻せません。\nグランプリへのエントリーも一緒に取り消されます。"
                    : "この投稿を削除しますか？元に戻せません。";
                  if (!confirm(msg)) return;
                  setDeleting(true);
                  setDeleteError("");
                  const ok = await store.deletePost(post.id);
                  if (ok) {
                    router.push("/me");
                  } else {
                    setDeleting(false);
                    setDeleteError("削除に失敗しました。時間をおいて再度お試しください。");
                  }
                }}
              >
                {deleting ? "削除中…" : "この投稿を削除する"}
              </button>
              {deleteError && (
                <p style={{ color: "#ff8a9b", fontSize: 13, marginTop: 8 }}>{deleteError}</p>
              )}
            </div>
          )}

          {me && !isMine && (
            <div style={{ display: "flex", gap: 16, marginTop: 20 }}>
              <button
                className="action-btn"
                onClick={() => {
                  store.report(post.id, "不適切な投稿の疑い");
                  setReported(true);
                }}
              >
                {reported ? "通報しました" : "通報する"}
              </button>
              <button
                className="action-btn"
                onClick={() => {
                  if (confirm(`${author?.name}さんをブロックしますか？`)) store.block(post.authorId);
                }}
              >
                ブロックする
              </button>
            </div>
          )}
        </div>
      </article>

      <section className="page" style={{ paddingTop: 4 }}>
        <h2>コメント</h2>
        {postComments.length === 0 && <p className="muted">まだコメントがありません。</p>}
        {postComments.map((c) => {
          const ca = profileOf(c.authorId);
          return (
            <div key={c.id} style={{ display: "flex", gap: 10, marginBottom: 14 }}>
              <Link href={`/user/${c.authorId}`} aria-label={`${ca?.name ?? "コメント投稿者"}のプロフィール`}>
                <Avatar profile={ca} style={{ width: 32, height: 32, fontSize: 13 }} />
              </Link>
              <div>
                <div className="author-name" style={{ fontSize: 13 }}>
                  <Link href={`/user/${c.authorId}`}>{ca?.name ?? "ユーザー"}</Link>
                  {ca && <PlanBadge plan={ca.plan} badges={ca.badges} displayBadges={ca.displayBadges} />}
                </div>
                <p className="post-desc" style={{ fontSize: 14 }}>{c.body}</p>
              </div>
            </div>
          );
        })}

        {me ? (
          <>
            <label htmlFor="comment">コメントを書く</label>
            <textarea
              id="comment"
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="この工具箱、どう思いますか？"
            />
            <button
              className="btn"
              disabled={!body.trim()}
              onClick={() => {
                store.addComment(post.id, body.trim());
                setBody("");
              }}
            >
              コメントする
            </button>
          </>
        ) : (
          <p className="muted" style={{ marginTop: 16 }}>
            コメントするには<Link href="/login" style={{ textDecoration: "underline" }}>無料登録</Link>が必要です。
          </p>
        )}
      </section>
    </main>
  );
}
