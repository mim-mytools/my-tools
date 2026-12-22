"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { JOBS } from "@/lib/sample-data";

function toJapaneseError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("email not confirmed")) {
    return "メールアドレスの確認が完了していません。登録時に送られた確認メールのリンクを開いてから、もう一度ログインしてください。メールが届いていない場合は、下のボタンから再送できます。";
  }
  if (m.includes("invalid login credentials")) {
    return "メールアドレスまたはパスワードが違います。入力内容を確認してください。";
  }
  if (m.includes("user already registered") || m.includes("already been registered")) {
    return "このメールアドレスはすでに登録されています。ログインタブからログインしてください。";
  }
  if (m.includes("password should be at least") || m.includes("password is too short")) {
    return "パスワードが短すぎます。6文字以上で設定してください。";
  }
  if (m.includes("invalid email") || m.includes("unable to validate email")) {
    return "メールアドレスの形式が正しくありません。";
  }
  if (m.includes("email rate limit") || m.includes("too many requests") || m.includes("rate limit")) {
    return "短時間に操作が集中しています。少し時間をおいてから、もう一度お試しください。";
  }
  if (m.includes("network") || m.includes("fetch")) {
    return "通信に失敗しました。電波の良い場所で、もう一度お試しください。";
  }
  return "エラーが発生しました。時間をおいて、もう一度お試しください。";
}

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
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function resendConfirm() {
    if (!supabase || !email.trim()) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { error: e } = await supabase.auth.resend({ type: "signup", email: email.trim() });
      if (e) throw e;
      setNotice("確認メールを再送しました。メール内のリンクを開いてからログインしてください。");
    } catch (e) {
      setError(toJapaneseError(e instanceof Error ? e.message : ""));
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setError("");
    setNotice("");
    setNeedsConfirm(false);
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
            displayBadges: prof?.display_badges ?? [],
            avatarUrl: prof?.avatar_url ?? undefined,
            isAdmin: prof?.is_admin === true,
            createdAt: prof?.created_at ?? undefined,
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
      const msg = e instanceof Error ? e.message : "";
      // 自前で投げた日本語メッセージはそのまま表示する
      if (/[ぁ-んァ-ヶ一-龠]/.test(msg)) {
        setError(msg);
      } else {
        setError(toJapaneseError(msg));
        if (msg.toLowerCase().includes("email not confirmed")) setNeedsConfirm(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <h1>{mode === "signup" ? "無料登録" : "ログイン"}</h1>
      <p className="muted">閲覧・投稿・投票は無料です。公式杯へのエントリーは今だけ無料、ユーザー杯へのエントリーは会員プラン（近日開始）で解放されます。</p>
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
      {notice && <p style={{ color: "#8fd6a4", fontSize: 13, marginTop: 14, lineHeight: 1.7 }}>{notice}</p>}
      {needsConfirm && supabase && (
        <button className="btn sub" disabled={busy || !email.trim()} onClick={resendConfirm}>
          確認メールを再送する
        </button>
      )}
      <button className="btn" disabled={busy} onClick={submit}>
        {busy ? "処理中…" : mode === "signup" ? "登録する" : "ログインする"}
      </button>
    </main>
  );
}
