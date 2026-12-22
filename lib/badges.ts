// バッジの保存形式と表示ルール
//
// profiles.badges (text[]) の各要素は次のいずれか:
//   "FOUNDING MEMBER"                      … 既存（金）
//   "🏆 <大会タイトル>"                    … 旧形式の優勝バッジ（金として表示）
//   "WIN:<official|user>:R<1-5>:<design>:<大会タイトル>"
//                                          … 新形式の優勝バッジ
//     official=金 / user=銀、R1〜R5=大会規模ランク、design=作成時に選んだ報酬バッジ種別
//   その他の文字列                          … 手動付与バッジ（そのまま金で表示）
//
// 規模ランク（大会終了時の参加者数＝エントリーした人数で自動判定）:
//   R1: 10人未満（最下位・しょぼい） / R2: 10人以上 / R3: 50人以上 /
//   R4: 100人以上 / R5: 300人以上

export type BadgeDesign = "trophy" | "crown" | "wrench" | "star";

export const REWARD_BADGE_OPTIONS: { value: BadgeDesign; label: string; icon: string }[] = [
  { value: "trophy", label: "優勝トロフィー", icon: "🏆" },
  { value: "crown", label: "優勝クラウン", icon: "👑" },
  { value: "wrench", label: "優勝レンチ", icon: "🔧" },
  { value: "star", label: "優勝スター", icon: "⭐" },
];

export function rewardBadgeOption(v?: string | null) {
  return REWARD_BADGE_OPTIONS.find((o) => o.value === v) ?? REWARD_BADGE_OPTIONS[0];
}

export interface RankInfo {
  rank: number; // 1..5
  code: string; // "R1".."R5"
  label: string; // "10人未満" / "10人級" ...
  stars: string;
  minParticipants: number;
}

const RANKS: RankInfo[] = [
  { rank: 1, code: "R1", label: "10人未満", stars: "☆", minParticipants: 0 },
  { rank: 2, code: "R2", label: "10人級", stars: "★", minParticipants: 10 },
  { rank: 3, code: "R3", label: "50人級", stars: "★★", minParticipants: 50 },
  { rank: 4, code: "R4", label: "100人級", stars: "★★★", minParticipants: 100 },
  { rank: 5, code: "R5", label: "300人級", stars: "★★★★★", minParticipants: 300 },
];

export function rankForParticipants(n: number): RankInfo {
  let r = RANKS[0];
  for (const x of RANKS) if (n >= x.minParticipants) r = x;
  return r;
}

export function rankInfo(rank: number): RankInfo {
  return RANKS[Math.min(5, Math.max(1, rank)) - 1];
}

export function makeWinBadge(
  kind: "official" | "user",
  participants: number,
  design: string | null | undefined,
  title: string
): string {
  const d = rewardBadgeOption(design).value;
  return `WIN:${kind}:${rankForParticipants(participants).code}:${d}:${title}`;
}

export interface ParsedBadge {
  raw: string;
  kind: "win" | "founding" | "legacy-win" | "manual";
  contestKind?: "official" | "user";
  rank?: RankInfo;
  design?: BadgeDesign;
  title: string;
}

const WIN_RE = /^WIN:(official|user):R([1-5]):(trophy|crown|wrench|star):(.+)$/;

export function parseBadge(raw: string): ParsedBadge {
  const m = WIN_RE.exec(raw);
  if (m) {
    return {
      raw, kind: "win",
      contestKind: m[1] as "official" | "user",
      rank: rankInfo(Number(m[2])),
      design: m[3] as BadgeDesign,
      title: m[4],
    };
  }
  if (raw === "FOUNDING MEMBER") return { raw, kind: "founding", title: raw };
  if (raw.startsWith("🏆")) return { raw, kind: "legacy-win", contestKind: "official", title: raw.replace(/^🏆\s*/, "") };
  return { raw, kind: "manual", title: raw };
}

/** 名前の横に出す短い表示 */
export function badgeShortLabel(raw: string): string {
  const p = parseBadge(raw);
  if (p.kind === "win") {
    return `${rewardBadgeOption(p.design).icon} ${p.rank!.code} ${p.title}`;
  }
  return raw;
}

/** バッジ一覧などでの詳しい表示 */
export function badgeLongLabel(raw: string): string {
  const p = parseBadge(raw);
  if (p.kind === "win") {
    const kindLabel = p.contestKind === "official" ? "公式杯" : "ユーザー杯";
    return `${rewardBadgeOption(p.design).icon} ${p.title} 優勝（${kindLabel}・${p.rank!.code} ${p.rank!.label} ${p.rank!.stars}）`;
  }
  if (p.kind === "legacy-win") return `🏆 ${p.title} 優勝`;
  return raw;
}

/** 色クラス: 公式優勝/FOUNDING=金、ユーザー優勝=銀。規模で装飾クラスを足す */
export function badgeClassName(raw: string): string {
  const p = parseBadge(raw);
  if (p.kind === "win") {
    const base = p.contestKind === "official" ? "gold" : "silver";
    return `badge ${base} win win-r${p.rank!.rank}`;
  }
  return "badge gold";
}

/** 表示用に選ばれたバッジ（最大3）。未選択なら空配列（従来表示にフォールバック） */
export function selectedDisplayBadges(badges: string[], displayBadges?: string[]): string[] {
  if (!displayBadges?.length) return [];
  return displayBadges.filter((b) => badges.includes(b)).slice(0, 3);
}
