"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { JOBS, MAKERS } from "@/lib/sample-data";
import PostCard from "@/components/PostCard";

export default function SearchPage() {
  const { posts, blocked } = useStore();
  const [keyword, setKeyword] = useState("");
  const [maker, setMaker] = useState("");
  const [job, setJob] = useState("");

  const results = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return posts.filter((p) => {
      if (blocked.has(p.authorId)) return false;
      if (maker && p.boxMaker !== maker && !p.tools.some((t) => t.maker === maker)) return false;
      if (job && p.job !== job) return false;
      if (kw) {
        const hay = `${p.title} ${p.description} ${p.boxMaker} ${p.boxModel} ${p.tools
          .map((t) => `${t.maker} ${t.name}`)
          .join(" ")}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [posts, keyword, maker, job, blocked]);

  return (
    <main>
      <div className="page" style={{ paddingBottom: 0 }}>
        <h1>検索</h1>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="キーワード（工具名・型番・こだわり）"
        />
        <h2>工具箱・工具メーカー</h2>
        <div className="chip-row">
          <button className={`chip ${maker === "" ? "active" : ""}`} onClick={() => setMaker("")}>
            すべて
          </button>
          {[...new Set(MAKERS)].map((m) => (
            <button key={m} className={`chip ${maker === m ? "active" : ""}`} onClick={() => setMaker(m)}>
              {m}
            </button>
          ))}
        </div>
        <h2>職業</h2>
        <div className="chip-row">
          <button className={`chip ${job === "" ? "active" : ""}`} onClick={() => setJob("")}>
            すべて
          </button>
          {JOBS.map((j) => (
            <button key={j} className={`chip ${job === j ? "active" : ""}`} onClick={() => setJob(j)}>
              {j}
            </button>
          ))}
        </div>
        <p className="muted">{results.length} 件</p>
      </div>
      {results.length === 0 ? (
        <div className="empty">条件に合う投稿がありませんでした。</div>
      ) : (
        results.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </main>
  );
}
