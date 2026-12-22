"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import type { Announcement, Contest, ContestEntry, Plan, Post, Profile, Report } from "@/lib/types";
import BadgeChip from "@/components/BadgeChip";
import BadgeIcon from "@/components/BadgeIcon";
import { REWARD_BADGE_OPTIONS, makeWinBadge, rankForParticipants, rewardBadgeOption } from "@/lib/badges";

const PLAN_LABEL: Record<Plan, string> = { free: "無料", member: "会員", host: "HOST" };

function fmtDate(s?: string) {
  if (!s) return "-";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString("ja-JP");
}

export default function AdminPage() {
  const store = useStore();
  const { me, setMe } = store;
  // Supabase未接続時はサンプルデータで確認できるデモ表示
  const isAdmin = me?.isAdmin === true || !supabase;

  const [profiles, setProfiles] = useState<Profile[]>(store.profiles);
  const [posts, setPosts] = useState<Post[]>(store.posts);
  const [contests, setContests] = useState<Contest[]>(store.contests);
  const [entries, setEntries] = useState<ContestEntry[]>(store.entries);
  const [reports, setReports] = useState<Report[]>([]);
  const [loaded, setLoaded] = useState(!supabase);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // 公式杯作成フォーム
  const [cTitle, setCTitle] = useState("");
  const [cTheme, setCTheme] = useState("");
  const [cHost, setCHost] = useState("");
  const [cDeadline, setCDeadline] = useState("");
  const [cRewardBadge, setCRewardBadge] = useState("trophy");
  const [badgeInputs, setBadgeInputs] = useState<Record<string, string>>({});

  // お知らせ管理（storeと共有し、ホーム表示に即反映）
  const announcements = store.announcements;
  const [aTitle, setATitle] = useState("");
  const [aBody, setABody] = useState("");
  const [aPinned, setAPinned] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    try {
      const [profs, ps, cs, es, vs, rs, ans] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: true }),
        supabase.from("posts").select("*").order("created_at", { ascending: false }),
        supabase.from("contests").select("*").order("created_at", { ascending: false }),
        supabase.from("contest_entries").select("*"),
        supabase.from("contest_votes").select("entry_id"),
        supabase.from("reports").select("*").order("created_at", { ascending: false }),
        supabase.from("announcements").select("*").order("pinned", { ascending: false }).order("created_at", { ascending: false }),
      ]);
      const firstErr = [profs, ps, cs, es, vs, rs].find((r) => r.error)?.error;
      if (firstErr) throw firstErr;
      const voteCount = new Map<string, number>();
      for (const v of vs.data ?? []) voteCount.set(v.entry_id, (voteCount.get(v.entry_id) ?? 0) + 1);
      setProfiles((profs.data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id), name: String(r.name ?? ""), job: String(r.job ?? ""),
        bio: String(r.bio ?? ""), plan: (r.plan as Plan) ?? "free",
        badges: (r.badges as string[]) ?? [],
        displayBadges: (r.display_badges as string[]) ?? [],
        avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
        isAdmin: r.is_admin === true,
        createdAt: r.created_at ? String(r.created_at) : undefined,
      })));
      setPosts((ps.data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id), authorId: String(r.author_id), title: String(r.title ?? ""),
        description: String(r.description ?? ""), boxMaker: String(r.box_maker ?? ""),
        boxModel: String(r.box_model ?? ""), job: String(r.job ?? ""), images: [], hue: 220,
        tools: (r.tools as Post["tools"]) ?? [],
        likeCount: Number(r.like_count ?? 0), commentCount: Number(r.comment_count ?? 0),
        createdAt: String(r.created_at),
      })));
      setContests((cs.data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id), title: String(r.title ?? ""), theme: String(r.theme ?? ""),
        kind: (r.kind as Contest["kind"]) ?? "official",
        hostName: String(r.host_name ?? ""), hostId: String(r.host_id ?? ""),
        deadline: String(r.deadline ?? ""),
        status: (r.status as Contest["status"]) ?? "open",
        rewardBadge: r.reward_badge ? String(r.reward_badge) : undefined,
      })));
      setEntries((es.data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id), contestId: String(r.contest_id), postId: String(r.post_id),
        userId: String(r.user_id), votes: voteCount.get(String(r.id)) ?? 0,
      })));
      if (!ans.error && ans.data) {
        store.setAnnouncements(ans.data.map((r: Record<string, unknown>) => ({
          id: String(r.id), title: String(r.title ?? ""), body: String(r.body ?? ""),
          pinned: r.pinned === true, createdAt: String(r.created_at),
        })));
      }
      setReports((rs.data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id), postId: r.post_id ? String(r.post_id) : null,
        reporterId: String(r.reporter_id), reason: String(r.reason ?? ""),
        createdAt: String(r.created_at),
      })));
    } catch {
      setError("データの取得に失敗しました。管理者マイグレーション（is_admin）が未適用の可能性があります。");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  if (!isAdmin) {
    return (
      <main className="page">
        <h1>管理ページ</h1>
        <div className="empty">
          管理者専用です。
          {!me && (
            <>
              <br />
              <Link href="/login" style={{ textDecoration: "underline" }}>ログイン</Link>
              してください。
            </>
          )}
        </div>
      </main>
    );
  }

  const realProfiles = profiles.filter((p) => !p.isSample);
  const realPosts = posts.filter((p) => !p.isSample);
  const stats = [
    { label: "登録ユーザー", value: realProfiles.length },
    { label: "投稿", value: realPosts.length },
    { label: "会員（member+host）", value: realProfiles.filter((p) => p.plan !== "free").length },
    { label: "開催中グランプリ", value: contests.filter((c) => c.status === "open" && !c.isSample).length },
    { label: "未対応通報", value: reports.length },
  ];

  async function run(label: string, fn: () => PromiseLike<{ error: unknown }> | null) {
    setNotice("");
    setError("");
    if (!supabase) {
      setNotice(`${label}（デモモード：この画面内のみ反映）`);
      return true;
    }
    const res = fn();
    if (!res) return true;
    const { error: e } = await res;
    if (e) {
      setError(`${label}に失敗しました。権限（is_admin）とマイグレーション適用を確認してください。`);
      void load();
      return false;
    }
    setNotice(`${label}しました。`);
    return true;
  }

  function patchProfile(id: string, patch: Partial<Profile>) {
    setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    if (me && me.id === id) setMe({ ...me, ...patch });
  }

  async function createContest() {
    if (!cTitle.trim()) {
      setError("大会タイトルを入力してください。");
      return;
    }
    const local: Contest = {
      id: `local-${Date.now()}`, title: cTitle.trim(), theme: cTheme.trim(),
      kind: "official", hostName: cHost.trim() || "MiM公式", hostId: me?.id ?? "",
      deadline: cDeadline, status: "open", rewardBadge: cRewardBadge,
    };
    if (supabase) {
      const { data, error: e } = await supabase
        .from("contests")
        .insert({
          title: local.title, theme: local.theme, kind: "official",
          host_id: me?.id ?? null, host_name: local.hostName,
          deadline: cDeadline || null, status: "open",
          reward_badge: cRewardBadge,
        })
        .select("id")
        .single();
      if (e) {
        setError("公式杯の作成に失敗しました。権限（is_admin）とマイグレーション適用を確認してください。");
        return;
      }
      local.id = String(data.id);
    }
    setContests((prev) => [local, ...prev]);
    setCTitle("");
    setCTheme("");
    setCHost("");
    setCDeadline("");
    setNotice(supabase ? "公式杯を作成しました。" : "公式杯を作成しました（デモモード：この画面内のみ反映）。");
  }

  async function decideWinner(contest: Contest, entry: ContestEntry) {
    const winner = profiles.find((p) => p.id === entry.userId);
    if (!winner) return;
    // 参加者数（エントリーした人数）で規模ランクを自動判定。
    // 公式杯は作成時に選んだ報酬バッジ（金）、ユーザー杯は銀バッジを自動付与。
    const participants = new Set(
      entries.filter((e) => e.contestId === contest.id).map((e) => e.userId)
    ).size;
    const rank = rankForParticipants(participants);
    const badge = makeWinBadge(contest.kind, participants, contest.rewardBadge, contest.title);
    const rescue = contest.status === "closed";
    if (!confirm(
      rescue
        ? `終了済みの大会です。「${winner.name}」を優勝者として、参加者${participants}人 → 規模ランク ${rank.code}（${rank.label}）の優勝バッジを後付けで付与しますか？`
        : `「${winner.name}」を優勝者に決定しますか？\n参加者${participants}人 → 規模ランク ${rank.code}（${rank.label}）の優勝バッジを自動付与して大会を終了します（締切前でもその時点の参加者数・票数で確定）。`
    )) return;
    const badges = winner.badges.includes(badge) ? winner.badges : [...winner.badges, badge];
    const disp = winner.displayBadges ?? [];
    const displayBadges = disp.includes(badge) || disp.length >= 3 ? disp : [...disp, badge];
    patchProfile(winner.id, { badges, displayBadges });
    setContests((prev) => prev.map((c) => (c.id === contest.id ? { ...c, status: "closed" } : c)));
    if (supabase) {
      const sb = supabase;
      if (!rescue) {
        // RPCでサーバー側で付与＋終了（規模ランクもサーバーで再計算）
        const { error } = await sb.rpc("award_contest_winner", {
          p_contest_id: contest.id, p_entry_id: entry.id,
        });
        if (!error) {
          setNotice(`優勝者を決定し、${rank.code}（${rank.label}）優勝バッジを付与しました。`);
          return;
        }
      }
      // 終了済み大会の救済、またはRPC失敗時: 管理者権限で直接付与
      const okBadge = await run("優勝バッジ付与", () =>
        sb.from("profiles").update({ badges, display_badges: displayBadges }).eq("id", winner.id));
      if (okBadge) {
        if (!rescue) {
          await run("大会の終了", () =>
            sb.from("contests").update({ status: "closed" }).eq("id", contest.id));
        }
        setNotice(rescue
          ? `「${winner.name}」に${rank.code}（${rank.label}）優勝バッジを後付けで付与しました。`
          : `優勝者を決定し、${rank.code}（${rank.label}）優勝バッジを付与しました。`);
      }
    } else {
      setNotice(`優勝者を決定しました（デモモード：この画面内のみ反映）。${rank.code}（${rank.label}）優勝バッジ付与。`);
    }
  }

  async function createAnnouncement() {
    if (!aTitle.trim()) {
      setError("お知らせのタイトルを入力してください。");
      return;
    }
    const local: Announcement = {
      id: `local-${Date.now()}`, title: aTitle.trim(), body: aBody.trim(),
      pinned: aPinned, createdAt: new Date().toISOString(),
    };
    if (supabase) {
      const { data, error: e } = await supabase
        .from("announcements")
        .insert({ title: local.title, body: local.body, pinned: local.pinned })
        .select("id, created_at")
        .single();
      if (e) {
        setError("お知らせの作成に失敗しました。announcementsテーブルのマイグレーション適用を確認してください。");
        return;
      }
      local.id = String(data.id);
      local.createdAt = String(data.created_at);
    }
    store.setAnnouncements([local, ...announcements]);
    setATitle("");
    setABody("");
    setAPinned(false);
    setNotice(supabase ? "お知らせを作成しました。" : "お知らせを作成しました（デモモード：この画面内のみ反映）。");
  }

  async function togglePinAnnouncement(a: Announcement) {
    const next = announcements.map((x) => (x.id === a.id ? { ...x, pinned: !x.pinned } : x));
    store.setAnnouncements(next);
    await run(a.pinned ? "ピン留めの解除" : "ピン留め", () =>
      supabase?.from("announcements").update({ pinned: !a.pinned }).eq("id", a.id) ?? null);
  }

  async function deleteAnnouncement(a: Announcement) {
    if (!confirm(`お知らせ「${a.title}」を削除しますか？`)) return;
    store.setAnnouncements(announcements.filter((x) => x.id !== a.id));
    await run("お知らせの削除", () =>
      supabase?.from("announcements").delete().eq("id", a.id) ?? null);
  }

  async function deletePost(post: Post) {
    if (!confirm(`投稿「${post.title}」を削除しますか？`)) return;
    setPosts((prev) => prev.filter((p) => p.id !== post.id));
    setEntries((prev) => prev.filter((e) => e.postId !== post.id));
    await run("投稿の削除", () => supabase?.from("posts").delete().eq("id", post.id) ?? null);
  }

  // その大会の優勝バッジが既に誰かに付与されているか
  const badgeAwarded = (contest: Contest) =>
    profiles.some((p) =>
      p.badges.some((b) => b.startsWith("WIN:") && b.endsWith(`:${contest.title}`))
    );

  const nameOf = (id: string) => profiles.find((p) => p.id === id)?.name ?? "不明なユーザー";
  const postTitle = (id: string | null) =>
    id ? posts.find((p) => p.id === id)?.title ?? "（削除済み投稿）" : "（対象なし）";

  return (
    <main className="page">
      <h1>管理ページ</h1>
      {!supabase && (
        <div className="notice">デモモード（Supabase未接続）。サンプルデータ表示で、操作はこの画面内のみ反映されます。</div>
      )}
      {notice && <p style={{ color: "#8fd6a4", fontSize: 13, marginBottom: 12 }}>{notice}</p>}
      {error && <p style={{ color: "#ff8a9b", fontSize: 13, marginBottom: 12, lineHeight: 1.7 }}>{error}</p>}
      {!loaded && <p className="muted">読み込み中…</p>}

      <h2>ダッシュボード</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))", gap: 10 }}>
        {stats.map((s) => (
          <div key={s.label} className="plan-card" style={{ margin: 0, textAlign: "center", padding: 14 }}>
            <div style={{ fontSize: 26, fontWeight: 800 }}>{s.value}</div>
            <div className="muted">{s.label}</div>
          </div>
        ))}
      </div>

      <h2>お知らせ管理</h2>
      <section className="plan-card">
        <div style={{ fontWeight: 700 }}>運営からのお知らせを作成</div>
        <p className="muted">ホーム上部にピン留め優先・新しい順で最大3件表示されます。</p>
        <label htmlFor="a-title">タイトル</label>
        <input id="a-title" value={aTitle} onChange={(e) => setATitle(e.target.value)} placeholder="例：第2回グランプリ開催のお知らせ" />
        <label htmlFor="a-body">本文</label>
        <textarea id="a-body" rows={4} value={aBody} onChange={(e) => setABody(e.target.value)} placeholder="お知らせの詳細（タップで展開表示）" />
        <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 14 }}>
          <input
            type="checkbox"
            checked={aPinned}
            onChange={(e) => setAPinned(e.target.checked)}
            style={{ width: "auto" }}
          />
          ピン留めする（優先表示）
        </label>
        <button className="btn" onClick={createAnnouncement}>お知らせを作成する</button>
      </section>
      {announcements.length === 0 && <p className="muted">お知らせはありません。</p>}
      {[...announcements]
        .sort((a, b) => (a.pinned === b.pinned ? b.createdAt.localeCompare(a.createdAt) : a.pinned ? -1 : 1))
        .map((a) => (
          <section key={a.id} className="plan-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>
              {a.pinned ? "📌 " : ""}{a.title}
              {a.isSample && <span className="badge sample">サンプル</span>}
            </div>
            {a.body && <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{a.body}</p>}
            <div className="muted">{fmtDate(a.createdAt)}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              <button className="follow-btn" style={{ marginLeft: 0 }} onClick={() => togglePinAnnouncement(a)}>
                {a.pinned ? "ピン留めを解除" : "ピン留めする"}
              </button>
              <button className="follow-btn" style={{ marginLeft: 0 }} onClick={() => deleteAnnouncement(a)}>
                削除
              </button>
            </div>
          </section>
        ))}

      <h2>グランプリ管理</h2>
      <section className="plan-card">
        <div style={{ fontWeight: 700 }}>公式杯を新規作成</div>
        <label htmlFor="c-title">タイトル</label>
        <input id="c-title" value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="例：第2回 工具箱1段目グランプリ" />
        <label htmlFor="c-theme">テーマ</label>
        <input id="c-theme" value={cTheme} onChange={(e) => setCTheme(e.target.value)} placeholder="例：あなたの工具箱の1段目を見せてください" />
        <label htmlFor="c-host">主催者名</label>
        <input id="c-host" value={cHost} onChange={(e) => setCHost(e.target.value)} placeholder="例：MiM公式／◯◯杯" />
        <label>報酬バッジ（優勝者に付与・金）</label>
        <div className="reward-badge-picker" role="radiogroup" aria-label="報酬バッジ">
          {REWARD_BADGE_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={cRewardBadge === o.value}
              className={`reward-badge-option ${cRewardBadge === o.value ? "selected" : ""}`}
              onClick={() => setCRewardBadge(o.value)}
            >
              <BadgeIcon design={o.value} material="gold" rank={3} size={52} title={o.label} />
              {o.label}
            </button>
          ))}
        </div>
        <p className="muted">
          規模ランクは大会終了時の参加者数で自動判定（R1:10人未満／R2:10人以上／R3:50人以上／R4:100人以上／R5:300人以上）。
        </p>
        <label htmlFor="c-deadline">締切</label>
        <input id="c-deadline" type="date" value={cDeadline} onChange={(e) => setCDeadline(e.target.value)} />
        <button className="btn" onClick={createContest}>公式杯を作成する</button>
      </section>

      {contests.map((contest) => {
        const list = entries
          .filter((e) => e.contestId === contest.id)
          .sort((a, b) => b.votes - a.votes);
        return (
          <section key={contest.id} className="plan-card">
            <div>
              <span className={`badge ${contest.kind === "official" ? "gold" : "silver"}`} style={{ marginLeft: 0 }}>
                {contest.kind === "official" ? "公式杯" : "ユーザー杯"}
              </span>
              {contest.isSample && <span className="badge sample">サンプル</span>}
              <span className="badge member">{contest.status === "open" ? "開催中" : "終了"}</span>
            </div>
            <div style={{ fontWeight: 700, marginTop: 8 }}>{contest.title}</div>
            <p className="muted">
              テーマ：{contest.theme || "-"}／主催：{contest.hostName || "-"}
              <br />
              報酬バッジ：
              <BadgeIcon
                design={contest.kind === "official" ? rewardBadgeOption(contest.rewardBadge).value : "trophy"}
                material={contest.kind === "official" ? "gold" : "silver"}
                rank={3}
                size={26}
              />{" "}
              {contest.kind === "official"
                ? `${rewardBadgeOption(contest.rewardBadge).label}（金）`
                : "優勝バッジ（銀・自動付与）"}
              ／現在の参加者 {new Set(list.map((e) => e.userId)).size} 人
              （このまま終了すると {rankForParticipants(new Set(list.map((e) => e.userId)).size).code}
              ・{rankForParticipants(new Set(list.map((e) => e.userId)).size).label}）
            </p>
            <label htmlFor={`deadline-${contest.id}`}>締切</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                id={`deadline-${contest.id}`}
                type="date"
                defaultValue={contest.deadline?.slice(0, 10) ?? ""}
                style={{ flex: 1 }}
              />
              <button
                className="follow-btn"
                onClick={async () => {
                  const v = (document.getElementById(`deadline-${contest.id}`) as HTMLInputElement).value;
                  setContests((prev) => prev.map((c) => (c.id === contest.id ? { ...c, deadline: v } : c)));
                  await run("締切の変更", () =>
                    supabase?.from("contests").update({ deadline: v || null }).eq("id", contest.id) ?? null);
                }}
              >
                締切を変更
              </button>
            </div>
            {contest.status === "open" && (
              <button
                className="btn sub"
                onClick={async () => {
                  if (list.length === 0) {
                    if (!confirm("エントリーが無いため、優勝バッジなしで大会を終了しますか？")) return;
                    setContests((prev) => prev.map((c) => (c.id === contest.id ? { ...c, status: "closed" } : c)));
                    await run("大会の終了", () =>
                      supabase?.from("contests").update({ status: "closed" }).eq("id", contest.id) ?? null);
                    setNotice("エントリーが無いため、バッジなしで大会を終了しました。");
                    return;
                  }
                  // 終了＝最多票（同票は先着）を優勝者確定＋バッジ自動付与
                  await decideWinner(contest, list[0]);
                }}
              >
                {list.length === 0
                  ? "エントリーなしで終了する（バッジなし）"
                  : "終了して優勝者にバッジを付与する"}
              </button>
            )}
            {contest.status === "closed" && list.length > 0 && !badgeAwarded(contest) && (
              <p className="notice" style={{ marginTop: 12 }}>
                終了済みですが優勝バッジが未付与です。下のエントリーから優勝者を選んで後付けで付与できます。
              </p>
            )}
            <div style={{ marginTop: 12 }}>
              <div className="muted">エントリー {list.length} 件</div>
              {list.map((entry, i) => (
                <div
                  key={entry.id}
                  style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 0", borderTop: "1px solid var(--line)" }}
                >
                  <div style={{ fontWeight: 800, width: 32 }}>{i + 1}位</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{postTitle(entry.postId)}</div>
                    <div className="muted">{nameOf(entry.userId)} ・ {entry.votes} 票</div>
                  </div>
                  {contest.status === "closed" && badgeAwarded(contest) ? (
                    <span className="muted">バッジ付与済み</span>
                  ) : (
                    <button className="follow-btn" onClick={() => decideWinner(contest, entry)}>
                      {contest.status === "closed" ? "優勝者としてバッジ付与" : "優勝者に決定"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <h2>ユーザー管理</h2>
      {profiles.map((p) => (
        <section key={p.id} className="plan-card">
          <div style={{ fontWeight: 700 }}>
            {p.name || "（名前なし）"}
            {p.isSample && <span className="badge sample">サンプル</span>}
            {p.isAdmin && <span className="badge gold">管理者</span>}
            {me?.id === p.id && <span className="badge member">自分</span>}
          </div>
          <p className="muted">
            {p.job || "-"}／プラン：{PLAN_LABEL[p.plan]}／登録日：{fmtDate(p.createdAt)}
          </p>
          <div style={{ marginTop: 8 }}>
            {p.badges.length === 0 && <span className="muted">バッジなし</span>}
            {p.badges.map((b) => (
              <span key={b} style={{ display: "inline-flex", alignItems: "center", marginRight: 6, marginBottom: 4 }}>
                <BadgeChip badge={b} long />
                <button
                  aria-label={`バッジ「${b}」を削除`}
                  style={{ background: "none", border: "none", color: "inherit", fontWeight: 800, marginLeft: 4, padding: 0 }}
                  onClick={async () => {
                    const badges = p.badges.filter((x) => x !== b);
                    patchProfile(p.id, { badges });
                    await run("バッジの削除", () =>
                      supabase?.from("profiles").update({ badges }).eq("id", p.id) ?? null);
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <label htmlFor={`plan-${p.id}`}>プラン変更</label>
          <div style={{ display: "flex", gap: 8 }}>
            <select id={`plan-${p.id}`} defaultValue={p.plan} style={{ flex: 1 }}>
              <option value="free">無料（free）</option>
              <option value="member">会員（member）</option>
              <option value="host">HOST（host）</option>
            </select>
            <button
              className="follow-btn"
              onClick={async () => {
                const v = (document.getElementById(`plan-${p.id}`) as HTMLSelectElement).value as Plan;
                patchProfile(p.id, { plan: v });
                await run("プランの変更", () =>
                  supabase?.from("profiles").update({ plan: v }).eq("id", p.id) ?? null);
              }}
            >
              変更
            </button>
          </div>
          <label htmlFor={`badge-${p.id}`}>バッジを手動付与</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              id={`badge-${p.id}`}
              value={badgeInputs[p.id] ?? ""}
              onChange={(e) => setBadgeInputs((prev) => ({ ...prev, [p.id]: e.target.value }))}
              placeholder="例：FOUNDING MEMBER"
              style={{ flex: 1 }}
            />
            <button
              className="follow-btn"
              onClick={async () => {
                const b = (badgeInputs[p.id] ?? "").trim();
                if (!b || p.badges.includes(b)) return;
                const badges = [...p.badges, b];
                patchProfile(p.id, { badges });
                setBadgeInputs((prev) => ({ ...prev, [p.id]: "" }));
                await run("バッジの付与", () =>
                  supabase?.from("profiles").update({ badges }).eq("id", p.id) ?? null);
              }}
            >
              付与
            </button>
          </div>
          <button
            className="btn sub"
            disabled={me?.id === p.id && p.isAdmin}
            onClick={async () => {
              const next = !p.isAdmin;
              if (!confirm(next ? `「${p.name}」に管理者権限を付与しますか？` : `「${p.name}」の管理者権限を剥奪しますか？`)) return;
              patchProfile(p.id, { isAdmin: next });
              await run(next ? "管理者権限の付与" : "管理者権限の剥奪", () =>
                supabase?.from("profiles").update({ is_admin: next }).eq("id", p.id) ?? null);
            }}
          >
            {p.isAdmin
              ? me?.id === p.id
                ? "自分の管理者権限は剥奪できません"
                : "管理者権限を剥奪する"
              : "管理者権限を付与する"}
          </button>
        </section>
      ))}

      <h2>通報対応</h2>
      {reports.length === 0 && <p className="muted">未対応の通報はありません。</p>}
      {reports.map((r) => {
        const target = r.postId ? posts.find((p) => p.id === r.postId) : undefined;
        return (
          <section key={r.id} className="plan-card">
            <div style={{ fontWeight: 700, fontSize: 14 }}>{postTitle(r.postId)}</div>
            <p className="muted">
              理由：{r.reason || "-"}
              <br />
              通報者：{nameOf(r.reporterId)}／日時：{fmtDate(r.createdAt)}
            </p>
            <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              {target && (
                <>
                  <Link href={`/post/${target.id}`} className="follow-btn" style={{ marginLeft: 0 }}>
                    投稿を見る
                  </Link>
                  <button className="follow-btn" style={{ marginLeft: 0 }} onClick={() => deletePost(target)}>
                    対象投稿を削除
                  </button>
                </>
              )}
              <button
                className="follow-btn"
                style={{ marginLeft: 0 }}
                onClick={async () => {
                  setReports((prev) => prev.filter((x) => x.id !== r.id));
                  await run("通報の削除（対応済み）", () =>
                    supabase?.from("reports").delete().eq("id", r.id) ?? null);
                }}
              >
                対応済みとして通報を削除
              </button>
            </div>
          </section>
        );
      })}

      <h2>投稿管理（最近の投稿）</h2>
      {posts.slice(0, 30).map((post) => (
        <section key={post.id} className="plan-card" style={{ padding: 14 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Link href={`/post/${post.id}`} style={{ fontWeight: 700, fontSize: 14 }}>
                {post.title}
              </Link>
              {post.isSample && <span className="badge sample">サンプル</span>}
              <div className="muted">
                {nameOf(post.authorId)}／{fmtDate(post.createdAt)}／♥ {post.likeCount}・💬 {post.commentCount}
              </div>
            </div>
            <button className="follow-btn" onClick={() => deletePost(post)}>
              削除
            </button>
          </div>
        </section>
      ))}
    </main>
  );
}
