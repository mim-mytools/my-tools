"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import PostCard, { PlanBadge } from "@/components/PostCard";
import Avatar from "@/components/Avatar";
import FollowCounts from "@/components/FollowList";

export default function MyPage() {
  const { me, setMe, posts, saved } = useStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarError, setAvatarError] = useState("");
  const [saving, setSaving] = useState(false);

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

  function pickAvatar(file: File | null) {
    setAvatarError("");
    setAvatarFile(null);
    setAvatarPreview("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAvatarError("画像ファイルを選んでください。");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError("画像は5MB以下にしてください。");
      return;
    }
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  }

  async function saveProfile() {
    setAvatarError("");
    setSaving(true);
    try {
      let avatarUrl = me!.avatarUrl;
      if (avatarFile) {
        if (supabase) {
          const ext = (avatarFile.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
          const path = `avatars/${me!.id}-${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("post-images")
            .upload(path, avatarFile, { contentType: avatarFile.type });
          if (upErr) throw new Error("画像のアップロードに失敗しました。もう一度お試しください。");
          avatarUrl = supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl;
        } else {
          avatarUrl = avatarPreview || avatarUrl;
        }
      }
      const updated = { ...me!, name: name.trim() || me!.name, bio, avatarUrl };
      setMe(updated);
      setEditing(false);
      setAvatarFile(null);
      setAvatarPreview("");
      if (supabase) {
        await supabase
          .from("profiles")
          .update({ name: updated.name, bio, avatar_url: avatarUrl ?? null })
          .eq("id", me!.id);
      }
    } catch (e) {
      setAvatarError(e instanceof Error ? e.message : "保存に失敗しました。");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <div className="page" style={{ paddingBottom: 0 }}>
        <div className="author-row">
          <Avatar
            profile={avatarPreview ? { ...me, avatarUrl: avatarPreview } : me}
            style={{ width: 56, height: 56, fontSize: 22 }}
          />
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
          投稿 {myPosts.length} 件 ・ <FollowCounts userId={me.id} /> ・ 保存 {saved.size} 件
        </p>

        {editing ? (
          <>
            <label htmlFor="edit-avatar">プロフィール画像（全プランで変更できます）</label>
            <input
              id="edit-avatar"
              type="file"
              accept="image/*"
              onChange={(e) => pickAvatar(e.target.files?.[0] ?? null)}
            />
            {avatarError && (
              <p style={{ color: "#ff8a9b", fontSize: 13, marginTop: 8 }}>{avatarError}</p>
            )}
            <label htmlFor="edit-name">表示名</label>
            <input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} />
            <label htmlFor="edit-bio">自己紹介</label>
            <textarea id="edit-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
            <button className="btn" disabled={saving} onClick={saveProfile}>
              {saving ? "保存中…" : "保存する"}
            </button>
            <button
              className="btn sub"
              onClick={() => {
                setEditing(false);
                setAvatarFile(null);
                setAvatarPreview("");
                setAvatarError("");
              }}
            >
              キャンセル
            </button>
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
            {me.isAdmin && (
              <Link href="/admin" className="btn sub" style={{ textAlign: "center" }}>
                管理ページ
              </Link>
            )}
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
