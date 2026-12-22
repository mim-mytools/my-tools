"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { PostVisual } from "@/components/PostCard";

export default function ContestsPage() {
  const { contests, entries, posts, me, votedEntryIds, vote, enterContest, closeContest, profileOf } =
    useStore();
  const myPosts = me ? posts.filter((p) => p.authorId === me.id) : [];

  return (
    <main className="page">
      <h1>グランプリ</h1>
      <p className="muted">
        毎月テーマ回替わりで開催。投票は無料ユーザーを含め誰でも可能。
        公式杯は今だけ無料エントリーOK。ユーザー杯へのエントリーは会員プラン（月額550円）の特典です。
      </p>

      {contests.map((contest) => {
        const contestEntries = entries
          .filter((e) => e.contestId === contest.id)
          .sort((a, b) => b.votes - a.votes);
        const isHost = me?.id === contest.hostId;
        const alreadyEntered = me
          ? contestEntries.some((e) => e.userId === me.id)
          : false;
        const winner = contest.status === "closed" ? contestEntries[0] : undefined;

        return (
          <section key={contest.id} className="plan-card" style={{ marginTop: 18 }}>
            <div>
              <span className={`badge ${contest.kind === "official" ? "gold" : "silver"}`}>
                {contest.kind === "official" ? "公式杯" : "ユーザー杯"}
              </span>
              {contest.isSample && <span className="badge sample">サンプル</span>}
              {contest.kind === "official" && contest.status === "open" && (
                <span className="badge gold">今だけ無料エントリー</span>
              )}
              {contest.status === "closed" && <span className="badge member">終了</span>}
            </div>
            <h2 style={{ margin: "10px 0 4px", fontSize: 18 }}>{contest.title}</h2>
            <p className="muted">
              テーマ：{contest.theme}
              <br />
              主催：
              {contest.hostId ? (
                <Link href={`/user/${contest.hostId}`} style={{ textDecoration: "underline" }}>
                  {contest.hostName}
                </Link>
              ) : (
                contest.hostName
              )}
              {" "}／ 賞品：{contest.prize}
              <br />
              締め切り：{contest.deadline}
            </p>

            {winner && (
              <div className="notice" style={{ marginTop: 14 }}>
                🏆 優勝：{posts.find((p) => p.id === winner.postId)?.title ?? "エントリー作品"}
                （{winner.votes}票）
              </div>
            )}

            <div style={{ marginTop: 14 }}>
              {contestEntries.length === 0 && <p className="muted">まだエントリーがありません。</p>}
              {contestEntries.map((entry, i) => {
                const post = posts.find((p) => p.id === entry.postId);
                if (!post) return null;
                const voted = votedEntryIds.has(entry.id);
                return (
                  <div
                    key={entry.id}
                    style={{
                      display: "flex", gap: 12, alignItems: "center",
                      padding: "10px 0", borderTop: "1px solid var(--line)",
                    }}
                  >
                    <div style={{ fontWeight: 800, width: 28 }}>{i + 1}位</div>
                    <Link href={`/post/${post.id}`} style={{ width: 64, flexShrink: 0 }}>
                      <PostVisual post={post} />
                    </Link>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link href={`/post/${post.id}`} style={{ fontWeight: 700, fontSize: 14 }}>
                        {post.title}
                      </Link>
                      <div className="muted">
                        <Link href={`/user/${entry.userId}`} style={{ textDecoration: "underline" }}>
                          {profileOf(entry.userId)?.name ?? "エントリー者"}
                        </Link>
                        {" "}・ {entry.votes} 票
                      </div>
                    </div>
                    {contest.status === "open" && (
                      <button
                        className="follow-btn"
                        disabled={voted || entry.userId === me?.id}
                        style={voted ? { opacity: 0.5 } : undefined}
                        onClick={() => vote(entry.id)}
                      >
                        {voted ? "投票済み" : "投票する"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {contest.status === "open" && (
              <div style={{ marginTop: 16 }}>
                {!me ? (
                  <p className="muted">
                    投票・エントリーには<Link href="/login" style={{ textDecoration: "underline" }}>無料登録</Link>が必要です。
                  </p>
                ) : isHost ? (
                  <>
                    <p className="muted">あなたが主催者です。自分の大会にはエントリーできません。</p>
                    <button
                      className="btn sub"
                      onClick={() => {
                        if (confirm("大会を締め切って優勝者を確定しますか？")) closeContest(contest.id);
                      }}
                    >
                      締め切って優勝者を確定する
                    </button>
                  </>
                ) : alreadyEntered ? (
                  <p className="muted">エントリー済みです。結果をお楽しみに。</p>
                ) : me.plan === "free" && contest.kind !== "official" ? (
                  <div className="notice">
                    ユーザー杯へのエントリーは会員プランの特典です（決済接続は近日開始）。公式杯は今だけ無料でエントリーできます。
                    <Link href="/plans" style={{ textDecoration: "underline" }}>プランを見る</Link>
                  </div>
                ) : myPosts.length === 0 ? (
                  <p className="muted">
                    エントリーするには、まず<Link href="/new" style={{ textDecoration: "underline" }}>工具箱を投稿</Link>してください。
                  </p>
                ) : (
                  <>
                    {contest.kind === "official" && (
                      <div className="notice" style={{ marginBottom: 10 }}>
                        公式杯は今だけ無料エントリーできます。
                      </div>
                    )}
                    <label htmlFor={`entry-${contest.id}`}>エントリーする自分の投稿</label>
                    <select id={`entry-${contest.id}`} defaultValue={myPosts[0].id}>
                      {myPosts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                    <button
                      className="btn"
                      onClick={() => {
                        const sel = document.getElementById(`entry-${contest.id}`) as HTMLSelectElement;
                        enterContest(contest.id, sel.value);
                      }}
                    >
                      エントリーする
                    </button>
                  </>
                )}
              </div>
            )}
          </section>
        );
      })}

      <h2>自分で大会を主催したい方へ</h2>
      <p className="muted">
        HOSTプラン（月額2,980円）では、自分の名前を冠した「◯◯杯」を主催できます。
        公式杯（招待制）の優勝バッジは金、ユーザー杯は銀で格分けされます。
        <Link href="/plans" style={{ textDecoration: "underline" }}>プラン詳細</Link>
      </p>
    </main>
  );
}
