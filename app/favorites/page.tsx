"use client";

import { useStore } from "@/lib/store";
import PostCard from "@/components/PostCard";

export default function FavoritesPage() {
  const { posts, saved } = useStore();
  const favs = posts.filter((p) => saved.has(p.id));
  return (
    <main>
      <div className="page" style={{ paddingBottom: 0 }}>
        <h1>お気に入り</h1>
        <p className="muted">保存した工具箱 {favs.length} 件</p>
      </div>
      {favs.length === 0 ? (
        <div className="empty">
          まだ保存した投稿がありません。
          <br />
          気になる工具箱の「☆ 保存」を押すとここに集まります。
        </div>
      ) : (
        favs.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </main>
  );
}
