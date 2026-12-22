"use client";

import { badgeLongLabel, parseBadge } from "@/lib/badges";
import BadgeIcon, { type BadgeMaterial } from "@/components/BadgeIcon";

/** バッジ文字列 → SVGアイコンの見た目パラメータ */
export function badgeIconProps(badge: string): {
  design: "trophy" | "crown" | "wrench" | "star";
  material: BadgeMaterial;
  rank: number;
} {
  const p = parseBadge(badge);
  if (p.kind === "win") {
    return {
      design: p.design ?? "trophy",
      material: p.contestKind === "official" ? "gold" : "silver",
      rank: p.rank?.rank ?? 2,
    };
  }
  if (p.kind === "founding") return { design: "star", material: "gold", rank: 4 };
  if (p.kind === "legacy-win") return { design: "trophy", material: "gold", rank: 2 };
  return { design: "wrench", material: "gold", rank: 2 };
}

/** 名前の横/下に出す小さいバッジ（SVGエンブレム＋最小限の文字） */
export default function BadgeChip({ badge, long = false }: { badge: string; long?: boolean }) {
  const p = parseBadge(badge);
  const icon = badgeIconProps(badge);
  const label = long
    ? badgeLongLabel(badge)
    : p.kind === "win"
      ? p.rank!.code
      : p.kind === "founding"
        ? "FOUNDING"
        : p.title;
  return (
    <span className="badge-chip" title={badgeLongLabel(badge)}>
      <BadgeIcon {...icon} size={long ? 26 : 22} title={badgeLongLabel(badge)} />
      <span>{label}</span>
    </span>
  );
}

/** コレクションケース風カード（マイページ／プロフィールの獲得バッジ一覧） */
export function BadgeCollectionCard({
  badge,
  selected,
  onClick,
}: {
  badge: string;
  selected?: boolean;
  onClick?: () => void;
}) {
  const p = parseBadge(badge);
  const icon = badgeIconProps(badge);
  const sub =
    p.kind === "win"
      ? `${p.contestKind === "official" ? "公式杯" : "ユーザー杯"}優勝 ・ ${p.rank!.code}（${p.rank!.label}）`
      : p.kind === "founding"
        ? "最初の100人の証"
        : p.kind === "legacy-win"
          ? "優勝バッジ"
          : "特別バッジ";
  const inner = (
    <>
      {selected !== undefined && (
        <span className={`badge-case-check ${selected ? "on" : ""}`} aria-hidden>
          {selected ? "✓" : ""}
        </span>
      )}
      <span className="badge-case-icon">
        <BadgeIcon {...icon} size={76} title={badgeLongLabel(badge)} />
      </span>
      <span className="badge-case-title">{p.title}</span>
      <span className="badge-case-sub">{sub}</span>
      {selected !== undefined && (
        <span className="badge-case-state">{selected ? "名前の下に表示中" : "タップで表示"}</span>
      )}
    </>
  );
  if (onClick) {
    return (
      <button
        type="button"
        className={`badge-case ${selected ? "selected" : ""}`}
        onClick={onClick}
        aria-pressed={selected}
        title={badgeLongLabel(badge)}
      >
        {inner}
      </button>
    );
  }
  return (
    <div className="badge-case" title={badgeLongLabel(badge)}>
      {inner}
    </div>
  );
}
