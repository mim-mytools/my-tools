export type Plan = "free" | "member" | "host";

export interface Profile {
  id: string;
  name: string;
  job: string;
  bio: string;
  plan: Plan;
  badges: string[];
  displayBadges?: string[]; // 名前の下に表示する選択バッジ（最大3）
  avatarUrl?: string;
  isAdmin?: boolean;
  createdAt?: string;
  isSample?: boolean;
}

export interface FollowEdge {
  followerId: string;
  followeeId: string;
}

export interface Report {
  id: string;
  postId: string | null;
  reporterId: string;
  reason: string;
  createdAt: string;
}

export interface ToolTag {
  maker: string;
  name: string;
}

export interface Post {
  id: string;
  authorId: string;
  title: string;
  description: string;
  boxMaker: string;
  boxModel: string;
  job: string;
  images: string[]; // URL。空ならプレースホルダー表示
  hue: number; // プレースホルダー色
  tools: ToolTag[];
  likeCount: number;
  commentCount: number;
  createdAt: string;
  isSample?: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface Contest {
  id: string;
  title: string;
  theme: string;
  kind: "official" | "user";
  hostName: string;
  hostId: string;
  deadline: string;
  status: "open" | "closed";
  rewardBadge?: string; // 公式杯のみ: 作成時に選ぶ報酬バッジ種別
  isSample?: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
  isSample?: boolean;
}

export interface Repost {
  userId: string;
  postId: string;
  createdAt: string;
  isSample?: boolean;
}

export interface ContestEntry {
  id: string;
  contestId: string;
  postId: string;
  userId: string;
  votes: number;
}
