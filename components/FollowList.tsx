"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import Avatar from "@/components/Avatar";
import { PlanBadge } from "@/components/PostCard";

type Tab = "following" | "followers";

/** フォロー中・フォロワー数（タップで一覧モーダル） */
export default function FollowCounts({ userId }: { userId: string }) {
  const { followingOf, followersOf } = useStore();
  const [tab, setTab] = useState<Tab | null>(null);
  const following = followingOf(userId);
  const followers = followersOf(userId);
  const list = tab === "following" ? following : followers;

  return (
    <>
      <span>
        <button className="follow-count" onClick={() => setTab("following")}>
          フォロー中 <strong>{following.length}</strong> 人
        </button>
        {" ・ "}
        <button className="follow-count" onClick={() => setTab("followers")}>
          フォロワー <strong>{followers.length}</strong> 人
        </button>
      </span>

      {tab && (
        <div className="modal-backdrop" onClick={() => setTab(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="tabs" style={{ padding: 0 }}>
              <button
                className={`tab ${tab === "following" ? "active" : ""}`}
                onClick={() => setTab("following")}
              >
                フォロー中 {following.length}
              </button>
              <button
                className={`tab ${tab === "followers" ? "active" : ""}`}
                onClick={() => setTab("followers")}
              >
                フォロワー {followers.length}
              </button>
            </div>
            <div className="modal-list">
              {list.length === 0 ? (
                <p className="muted" style={{ padding: "24px 4px", textAlign: "center" }}>
                  {tab === "following" ? "まだ誰もフォローしていません。" : "まだフォロワーがいません。"}
                </p>
              ) : (
                list.map((p) => (
                  <Link key={p.id} href={`/user/${p.id}`} className="follow-row" onClick={() => setTab(null)}>
                    <Avatar profile={p} />
                    <span style={{ minWidth: 0 }}>
                      <span className="author-name">
                        {p.name}
                        <PlanBadge plan={p.plan} badges={p.badges} displayBadges={p.displayBadges} />
                        {p.isSample && <span className="badge sample">サンプル</span>}
                      </span>
                      <span className="author-job" style={{ display: "block" }}>{p.job}</span>
                    </span>
                  </Link>
                ))
              )}
            </div>
            <button className="btn sub" onClick={() => setTab(null)}>閉じる</button>
          </div>
        </div>
      )}
    </>
  );
}
