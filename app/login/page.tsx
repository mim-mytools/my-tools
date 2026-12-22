"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { JOBS } from "@/lib/sample-data";

export default function LoginPage() {
  const { setMe } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [job, setJob] = useState(JOBS[0]);
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError("");
    setBusy(true);
    try {
      if (supabase) {
        if (mode === "signup") {
          const { data, error: e } = await supabase.auth.signUp({ email, password });
          if (e) throw e;
          const uid = data.user?.id;
          if (!uid) throw new Error("確認メールを送信しました。メール内のリンクから登録を完了してください。");
          await supabase.from("profiles").insert({ id: uid, name, job, bio, plan: "free" });
          setMe({ id: uid, name, job, bio, plan: "free", badges: [] });
        } else {
          const { data, error: e } = await supabase.auth.signInWithPassword({ email, password });
          if (e) throw e;
          const { data: prof } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", data.user.id)
            .single();
          setMe({
            id: data.user.id,
            name: prof?.name ?? "ユーザー",
            job: prof?.job ?? "",
            bio: prof?.bio ?? "",
            plan: prof?.plan ?? "free",
            badges: prof?.badges ?? [],
          });
        }
      } else {
        // Supabase未接続時：デモ登録（この端末内のみ）
        if (mode === "signup" && !name.trim()) throw new Error("表示名を入力してください。");
        setMe({
          id: `demo-${Date.now()}`,
          name: name.trim() || "ゲスト整備士",
          job,
          bio,
          plan: "free",
          badges: [],
        });
      }
      router.push("/me");
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <h1>{mode === "signup" ? "無料登録" : "ログイン"}</h1>
      <p className="muted">閲覧・投稿・投票は無料です。グランプリへのエントリーは会員プラン（近日開始）で解放されます。</p>
      {!supabase && (
        <div className="notice" style={{ marginTop: 14 }}>
          現在はデモモードです（Supabase未接続）。登録内容はこの端末内にのみ保存されます。
        </div>
      )}

      <div className="tabs" style={{ padding: "16px 0 4px" }}>
        <button className={`tab ${mode === "signup" ? "active" : ""}`} onClick={() => setMode("signup")}>
          新規登録
        </button>
        <button className={`tab ${mode === "login" ? "active" : ""}`} onClick={() => setMode("login")}>
          ログイン
        </button>
      </div>

      {mode === "signup" && (
        <>
          <label htmlFor="name">表示名</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="例：ケンジ" />
          <label htmlFor="job">職業</label>
          <select id="job" value={job} onChange={(e) => setJob(e.target.value)}>
            {JOBS.map((j) => (
              <option key={j}>{j}</option>
            ))}
          </select>
          <label htmlFor="bio">自己紹介</label>
          <textarea id="bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="整備士歴、好きなメーカー、こだわりなど" />
        </>
      )}

      <label htmlFor="email">メールアドレス</label>
      <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      <label htmlFor="password">パスワード</label>
      <input
        id="password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
      />

      {error && <p style={{ color: "#ff8a9b", fontSize: 13, marginTop: 14, lineHeight: 1.7 }}>{error}</p>}
      <button className="btn" disabled={busy} onClick={submit}>
        {busy ? "処理中…" : mode === "signup" ? "登録する" : "ログインする"}
      </button>
    </main>
  );
}
