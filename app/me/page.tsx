"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import PostCard, { PlanBadge } from "@/components/PostCard";

export default function MyPage() {
  const { me, setMe, posts, following, saved } = useStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");

  if (!me) {
    return (
      <main className="page">
        <h1>マイページ</h1>
        <div className="empty">
          まだ登録していません。
          <br />
          工具箱を投稿して、グランプリに挑戦しましょう。
          <Link href="/login" className="btn" style={{ maxWidth: 280, margin: "18px auto 0" }}>
            無料登録・ログイン
          </Link>
        </div>
      </main>
    );
  }

  const myPosts = posts.filter((p) => p.authorId === me.id);
  const planLabel = me.plan === "host" ? "HOSTプラン" : me.plan === "member" ? "会員プラン" : "無料プラン";

  async function saveProfile() {
    const updated = { ...me!, name: name.trim() || me!.name, bio };
    setMe(updated);
    setEditing(false);
    if (supabase) await supabase.from("profiles").update({ name: updated.name, bio }).eq("id", me!.id);
  }

  return (
    <main>
      <div className="page" style={{ paddingBottom: 0 }}>
        <div className="author-row">
          <div className="avatar" style={{ width: 56, height: 56, fontSize: 22 }}>
            {me.name.slice(0, 1)}
          </div>
          <div>
            <div className="author-name" style={{ fontSize: 18 }}>
              {me.name}
              <PlanBadge plan={me.plan} badges={me.badges} />
            </div>
            <div className="author-job">
              {me.job} ・ {planLabel}
            </div>
          </div>
        </div>
        {me.bio && <p className="post-desc" style={{ marginTop: 12 }}>{me.bio}</p>}
        <p className="muted" style={{ marginTop: 10 }}>
          投稿 {myPosts.length} 件 ・ フォロー中 {following.size} 人 ・ 保存 {saved.size} 件
        </p>

        {editing ? (
          <>
            <label htmlFor="edit-name">表示名</label>
            <input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} />
            <label htmlFor="edit-bio">自己紹介</label>
            <textarea id="edit-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
            <button className="btn" onClick={saveProfile}>保存する</button>
            <button className="btn sub" onClick={() => setEditing(false)}>キャンセル</button>
          </>
        ) : (
          <>
            <button
              className="btn sub"
              onClick={() => {
                setName(me.name);
                setBio(me.bio);
                setEditing(true);
              }}
            >
              プロフィールを編集
            </button>
            <Link href="/plans" className="btn sub" style={{ textAlign: "center" }}>
              プランを見る
            </Link>
            <button
              className="btn sub"
              onClick={async () => {
                if (supabase) await supabase.auth.signOut();
                setMe(null);
              }}
            >
              ログアウト
            </button>
          </>
        )}

        <h2>自分の投稿</h2>
      </div>
      {myPosts.length === 0 ? (
        <div className="empty">
          まだ投稿がありません。
          <br />
          <Link href="/new" style={{ textDecoration: "underline" }}>最初の工具箱を投稿する</Link>
        </div>
      ) : (
        myPosts.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </main>
  );
}
