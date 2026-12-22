import type { Announcement, Comment, Contest, ContestEntry, FollowEdge, Post, Profile, Repost } from "./types";

export const SAMPLE_PROFILES: Profile[] = [
  { id: "sample-kenji", name: "ケンジ", job: "自動車整備士", bio: "整備士歴12年。Snap-on中心に10年かけて揃えた相棒です。", plan: "member", badges: ["FOUNDING MEMBER", "WIN:official:R3:crown:第0回 工具箱1段目グランプリ", "WIN:user:R1:trophy:ケンジ杯 ワンオフ工具グランプリ", "WIN:official:R5:star:第0回 全国工具箱グランプリ"], displayBadges: ["WIN:official:R3:crown:第0回 工具箱1段目グランプリ", "FOUNDING MEMBER"], isSample: true },
  { id: "sample-taro", name: "タロウ", job: "自動車整備士", bio: "KTC派。収納の美しさにこだわってます。", plan: "free", badges: [], isSample: true },
  { id: "sample-mika", name: "ミカ", job: "バイク整備士", bio: "二輪整備。KNIPEXのプライヤーが大好き。", plan: "member", badges: ["WIN:user:R2:wrench:ミカ杯 トルクレンチ自慢"], displayBadges: ["WIN:user:R2:wrench:ミカ杯 トルクレンチ自慢"], isSample: true },
  { id: "sample-dai", name: "ダイスケ", job: "電工", bio: "電気工事士。Weraとベッセルで現場を回してます。", plan: "free", badges: [], isSample: true },
];

export const SAMPLE_POSTS: Post[] = [
  {
    id: "sample-post-1", authorId: "sample-kenji",
    title: "10年かけて揃えた1段目",
    description: "ラチェットは全部Snap-on。毎日触るものだから、握った瞬間の感触で選びました。ソケットは使用頻度順に並べ替え済み。",
    boxMaker: "Snap-on", boxModel: "KRA-4107", job: "自動車整備士",
    images: ["/sample/sample-post-1.webp"], hue: 355,
    tools: [
      { maker: "Snap-on", name: "F80 ラチェット" },
      { maker: "Snap-on", name: "ソケットセット 3/8" },
      { maker: "KNIPEX", name: "コブラ 250mm" },
    ],
    likeCount: 128, commentCount: 2, createdAt: "2026-12-20T09:00:00+09:00", isSample: true,
  },
  {
    id: "sample-post-2", authorId: "sample-taro",
    title: "KTCで統一した収納美",
    description: "トレイ収納で一目で欠品が分かるように。点検のたびに数える手間が消えました。",
    boxMaker: "KTC", boxModel: "EKW-1005", job: "自動車整備士",
    images: ["/sample/sample-post-2.webp"], hue: 210,
    tools: [
      { maker: "KTC", name: "nepros ラチェット" },
      { maker: "KTC", name: "コンビネーションレンチセット" },
    ],
    likeCount: 96, commentCount: 1, createdAt: "2026-12-21T12:30:00+09:00", isSample: true,
  },
  {
    id: "sample-post-3", authorId: "sample-mika",
    title: "二輪整備の相棒たち",
    description: "トルクレンチは校正済みを2本。締め付けトルクの管理が命なので、ここだけは妥協しません。",
    boxMaker: "TONE", boxModel: "WS207", job: "バイク整備士",
    images: ["/sample/sample-post-3.webp"], hue: 150,
    tools: [
      { maker: "TONE", name: "トルクレンチ T4MN100" },
      { maker: "KNIPEX", name: "プライヤーレンチ 180mm" },
    ],
    likeCount: 74, commentCount: 0, createdAt: "2026-12-21T18:45:00+09:00", isSample: true,
  },
  {
    id: "sample-post-4", authorId: "sample-dai",
    title: "現場持ち出しセット",
    description: "腰道具と工具箱の二段構え。Weraのドライバーはグリップが手に吸い付く感じが最高。",
    boxMaker: "ベッセル", boxModel: "ツールバッグ", job: "電工",
    images: ["/sample/sample-post-4.webp"], hue: 35,
    tools: [
      { maker: "Wera", name: "Kraftform ドライバーセット" },
      { maker: "ベッセル", name: "電工ドライバー" },
    ],
    likeCount: 58, commentCount: 0, createdAt: "2026-12-22T07:15:00+09:00", isSample: true,
  },
  {
    id: "sample-post-5", authorId: "sample-kenji",
    title: "ワンオフの自作工具",
    description: "狭い場所のボルト用に切って曲げた一本。市販品にないから作るしかなかった。こういうのが一番愛着わく。",
    boxMaker: "Snap-on", boxModel: "KRA-4107", job: "自動車整備士",
    images: ["/sample/sample-post-5.webp"], hue: 270,
    tools: [{ maker: "自作", name: "オフセットレンチ改" }],
    likeCount: 201, commentCount: 0, createdAt: "2026-12-19T20:00:00+09:00", isSample: true,
  },
  {
    id: "sample-post-6", authorId: "sample-taro",
    title: "引き出し全部見せます",
    description: "上から順に使用頻度順。下段はエアツールと特殊工具。年に1回全部出して棚卸ししてます。",
    boxMaker: "KTC", boxModel: "EKW-1005", job: "自動車整備士",
    images: ["/sample/sample-post-6.webp"], hue: 190,
    tools: [
      { maker: "KTC", name: "エアインパクトレンチ" },
      { maker: "TONE", name: "首振りラチェット" },
    ],
    likeCount: 43, commentCount: 0, createdAt: "2026-12-18T10:00:00+09:00", isSample: true,
  },
];

export const SAMPLE_COMMENTS: Comment[] = [
  { id: "sample-c1", postId: "sample-post-1", authorId: "sample-taro", body: "1段目の並び、美しいですね。ソケットの順番真似させてください。", createdAt: "2026-12-20T10:00:00+09:00" },
  { id: "sample-c2", postId: "sample-post-1", authorId: "sample-mika", body: "F80の首振り、やっぱり使いやすいですか？買い替え検討中です。", createdAt: "2026-12-20T11:30:00+09:00" },
  { id: "sample-c3", postId: "sample-post-2", authorId: "sample-kenji", body: "欠品が一目で分かるの、現場では本当に大事ですよね。", createdAt: "2026-12-21T13:00:00+09:00" },
];

export const SAMPLE_CONTESTS: Contest[] = [
  {
    id: "sample-contest-1",
    title: "第1回 工具箱1段目グランプリ",
    theme: "あなたの工具箱の1段目を見せてください",
    kind: "official", hostName: "MiM公式", hostId: "official",
    deadline: "2027-01-31", status: "open", rewardBadge: "crown", isSample: true,
  },
  {
    id: "sample-contest-2",
    title: "ケンジ杯 ワンオフ工具グランプリ",
    theme: "自作・改造した一本自慢",
    kind: "user", hostName: "ケンジ", hostId: "sample-kenji",
    deadline: "2027-01-15", status: "open", isSample: true,
  },
];

export const SAMPLE_ENTRIES: ContestEntry[] = [
  { id: "sample-e1", contestId: "sample-contest-1", postId: "sample-post-1", userId: "sample-kenji", votes: 42 },
  { id: "sample-e2", contestId: "sample-contest-1", postId: "sample-post-2", userId: "sample-taro", votes: 35 },
  { id: "sample-e3", contestId: "sample-contest-1", postId: "sample-post-3", userId: "sample-mika", votes: 21 },
  { id: "sample-e4", contestId: "sample-contest-2", postId: "sample-post-5", userId: "sample-kenji", votes: 18 },
];

export const SAMPLE_FOLLOWS: FollowEdge[] = [
  { followerId: "sample-taro", followeeId: "sample-kenji" },
  { followerId: "sample-mika", followeeId: "sample-kenji" },
  { followerId: "sample-dai", followeeId: "sample-kenji" },
  { followerId: "sample-kenji", followeeId: "sample-taro" },
  { followerId: "sample-kenji", followeeId: "sample-mika" },
  { followerId: "sample-mika", followeeId: "sample-taro" },
  { followerId: "sample-taro", followeeId: "sample-dai" },
];

export const SAMPLE_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "sample-ann-1",
    title: "MY TOOLSへようこそ",
    body: "工具箱の写真を投稿して、みんなのこだわりを楽しみましょう。グランプリの優勝特典は、プロフィールに残る優勝バッジです。",
    pinned: true, createdAt: "2026-12-22T09:00:00+09:00", isSample: true,
  },
  {
    id: "sample-ann-2",
    title: "第1回 工具箱1段目グランプリ開催中",
    body: "公式杯は今だけ無料エントリーできます。投票は無料ユーザーを含め誰でも可能です。",
    pinned: false, createdAt: "2026-12-21T09:00:00+09:00", isSample: true,
  },
];

export const SAMPLE_REPOSTS: Repost[] = [
  { userId: "sample-taro", postId: "sample-post-1", createdAt: "2026-12-22T08:00:00+09:00", isSample: true },
  { userId: "sample-mika", postId: "sample-post-2", createdAt: "2026-12-22T10:00:00+09:00", isSample: true },
  { userId: "sample-kenji", postId: "sample-post-3", createdAt: "2026-12-22T11:00:00+09:00", isSample: true },
];

export const MAKERS = ["Snap-on", "KTC", "TONE", "KNIPEX", "Wera", "Mac Tools", "ベッセル", "TONE", "自作"];
export const JOBS = ["自動車整備士", "バイク整備士", "電工", "大工", "製造技術者", "DIY"];
