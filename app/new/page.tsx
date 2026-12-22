"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { JOBS, MAKERS } from "@/lib/sample-data";
import { supabase } from "@/lib/supabase";
import type { ToolTag } from "@/lib/types";

export default function NewPostPage() {
  const { me, posts, addPost } = useStore();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [boxMaker, setBoxMaker] = useState("Snap-on");
  const [boxModel, setBoxModel] = useState("");
  const [job, setJob] = useState(JOBS[0]);
  const [images, setImages] = useState<string[]>([]);
  const [tools, setTools] = useState<ToolTag[]>([{ maker: "Snap-on", name: "" }]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  if (!me) {
    return (
      <main className="page">
        <h1>投稿する</h1>
        <div className="empty">
          投稿するには登録が必要です。
          <br />
          <Link href="/login" className="btn" style={{ maxWidth: 280, margin: "18px auto 0" }}>
            無料登録・ログイン
          </Link>
        </div>
      </main>
    );
  }

  const myThisMonth = posts.filter(
    (p) => p.authorId === me.id && p.createdAt.slice(0, 7) === new Date().toISOString().slice(0, 7)
  ).length;
  const freeLimitHit = me.plan === "free" && myThisMonth >= 3;
  const maxPhotos = me.plan === "free" ? 3 : 20;

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setUploading(true);
    setUploadError("");
    const picked = [...files].slice(0, maxPhotos - images.length);
    const urls: string[] = [];
    for (const file of picked) {
      if (supabase) {
        const safeName = file.name.replace(/[^\w.\-]/g, "_");
        const path = `${me!.id}/${Date.now()}-${safeName}`;
        const { error } = await supabase.storage.from("post-images").upload(path, file);
        if (!error) {
          const { data } = supabase.storage.from("post-images").getPublicUrl(path);
          urls.push(data.publicUrl);
        } else {
          // blob: URLを保存すると他の人に表示できないため、失敗はエラーとして伝える
          setUploadError("写真のアップロードに失敗しました。通信環境を確認して、もう一度お試しください。");
        }
      } else {
        urls.push(URL.createObjectURL(file)); // Supabase未接続時のプレビュー用
      }
    }
    setImages((prev) => [...prev, ...urls].slice(0, maxPhotos));
    setUploading(false);
  }

  function submit() {
    if (!title.trim() || freeLimitHit) return;
    const post = {
      id: `post-${Date.now()}`,
      authorId: me!.id,
      title: title.trim(),
      description: description.trim(),
      boxMaker,
      boxModel: boxModel.trim(),
      job,
      images,
      hue: Math.floor(Math.random() * 360),
      tools: tools.filter((t) => t.name.trim()),
      likeCount: 0,
      commentCount: 0,
      createdAt: new Date().toISOString(),
    };
    addPost(post);
    router.push(`/post/${post.id}`);
  }

  return (
    <main className="page">
      <h1>工具箱を投稿する</h1>
      {me.plan === "free" && (
        <p className="muted">
          無料プランは月3投稿・写真3枚まで（今月 {myThisMonth}/3 件）。
          <Link href="/plans" style={{ textDecoration: "underline" }}>会員プラン</Link>で無制限になります。
        </p>
      )}
      {freeLimitHit && (
        <div className="notice" style={{ marginTop: 14 }}>
          今月の無料投稿上限（3件）に達しています。来月まで待つか、会員プランをご検討ください。
        </div>
      )}

      <label htmlFor="photos">写真（{images.length}/{maxPhotos}枚）</label>
      <input id="photos" type="file" accept="image/*" multiple onChange={(e) => onFiles(e.target.files)} />
      {uploading && <p className="muted">アップロード中…</p>}
      {uploadError && <p className="notice" style={{ marginTop: 8 }}>{uploadError}</p>}
      {images.length > 0 && (
        <div className="chip-row">
          {images.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={src} alt={`${i + 1}枚目`} style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 10 }} />
          ))}
        </div>
      )}

      <label htmlFor="title">タイトル</label>
      <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例：10年かけて揃えた1段目" />

      <label htmlFor="desc">説明・こだわり</label>
      <textarea id="desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="並びの理由、愛着のある一本、工夫した点など" />

      <label htmlFor="maker">工具箱メーカー</label>
      <select id="maker" value={boxMaker} onChange={(e) => setBoxMaker(e.target.value)}>
        {[...new Set(MAKERS)].map((m) => (
          <option key={m}>{m}</option>
        ))}
        <option>その他</option>
      </select>

      <label htmlFor="model">工具箱モデル</label>
      <input id="model" value={boxModel} onChange={(e) => setBoxModel(e.target.value)} placeholder="例：KRA-4107" />

      <label htmlFor="job">職業カテゴリ</label>
      <select id="job" value={job} onChange={(e) => setJob(e.target.value)}>
        {JOBS.map((j) => (
          <option key={j}>{j}</option>
        ))}
      </select>

      <h2>工具タグ（購入リンクが自動で付きます）</h2>
      <p className="muted">タグ付けした工具には、MiMのアフィリエイト購入リンク（PR表記）が自動生成されます。URLの直接入力はできません。</p>
      {tools.map((t, i) => (
        <div key={i} style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <select
            style={{ width: 130 }}
            value={t.maker}
            onChange={(e) => setTools(tools.map((x, j) => (j === i ? { ...x, maker: e.target.value } : x)))}
          >
            {[...new Set(MAKERS)].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <input
            value={t.name}
            placeholder="工具名・型番"
            onChange={(e) => setTools(tools.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
          />
        </div>
      ))}
      <button className="btn sub" onClick={() => setTools([...tools, { maker: "KTC", name: "" }])}>
        ＋ 工具タグを追加
      </button>

      <button className="btn" disabled={!title.trim() || freeLimitHit} onClick={submit}>
        投稿する
      </button>
    </main>
  );
}
