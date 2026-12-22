"use client";

// オリジナルSVGバッジ（ジムバッジ風エンブレム）
// design: trophy=工具箱シールド / crown=レンチの冠 / wrench=交差レンチ六角 / star=ギアスター
// material: gold=公式杯 / silver=ユーザー杯 / gray=MEMBER等
// rank 1..5: R1=くすんだ単色・装飾なし → R5=二重リング＋宝石＋輝き

import { useId } from "react";
import type { BadgeDesign } from "@/lib/badges";

export type BadgeMaterial = "gold" | "silver" | "gray";

const PALETTES: Record<BadgeMaterial, { light: string; mid: string; dark: string; edge: string; dull: string; gem: string }> = {
  gold:   { light: "#ffedb0", mid: "#d4af37", dark: "#97741c", edge: "#5c470e", dull: "#9a8a5f", gem: "#c0392b" },
  silver: { light: "#ffffff", mid: "#c3ccd4", dark: "#7d8791", edge: "#454e57", dull: "#8b9299", gem: "#2471a3" },
  gray:   { light: "#aab2bb", mid: "#747b84", dark: "#4a5058", edge: "#2c3036", dull: "#6a7078", gem: "#747b84" },
};

function gearPoints(cx: number, cy: number, teeth: number, rOuter: number, rInner: number) {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (Math.PI * i) / teeth - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function hexPoints(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

/** レンチ1本のシルエット（中心原点、上向き） */
function WrenchShape({ fill }: { fill: string }) {
  return (
    <g fill={fill}>
      {/* 開口部（C字） */}
      <path d="M -6 -16 A 8.5 8.5 0 1 0 6 -16 L 2.5 -10.5 L -2.5 -10.5 Z" />
      {/* 柄 */}
      <rect x="-3" y="-11" width="6" height="24" rx="3" />
      {/* 末端リング */}
      <circle cx="0" cy="15" r="4.6" />
    </g>
  );
}

export default function BadgeIcon({
  design = "trophy",
  material = "gold",
  rank = 2,
  size = 24,
  title,
}: {
  design?: BadgeDesign;
  material?: BadgeMaterial;
  rank?: number;
  size?: number;
  title?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gid = `bg-${uid}`;
  const p = PALETTES[material];
  const r = Math.min(5, Math.max(1, rank));
  const dull = r === 1;
  const body = dull ? p.dull : `url(#${gid})`;
  const enamel = dull ? "#3a3d42" : "#171a20";
  const detail = dull ? "#555a61" : p.edge;
  const motif = dull ? "#c9cdd2" : p.light;

  const baseProps = {
    fill: body,
    stroke: dull ? "#6a7078" : p.edge,
    strokeWidth: 1.6,
    strokeLinejoin: "round" as const,
    ...(dull ? { strokeDasharray: "3 2" } : {}),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={title}
      style={{
        display: "inline-block",
        verticalAlign: "middle",
        flexShrink: 0,
        opacity: dull ? 0.8 : 1,
        filter: r >= 5 ? `drop-shadow(0 1px 4px ${material === "gold" ? "rgba(212,175,55,.65)" : "rgba(200,210,220,.6)"})` : undefined,
      }}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="45%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.dark} />
        </linearGradient>
      </defs>

      {/* R5: 外周の輝き */}
      {r >= 5 && (
        <g fill={p.light}>
          <path d="M32 1 l1.8 4.6 L38.4 7.4 33.8 9.2 32 13.8 30.2 9.2 25.6 7.4 30.2 5.6 Z" />
          <path d="M6 14 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2 Z" />
          <path d="M58 14 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2 Z" />
        </g>
      )}
      {/* R3+: 縁リング / R5: 二重リング */}
      {r >= 3 && <circle cx="32" cy="32" r="29.5" fill="none" stroke={dull ? p.dull : p.mid} strokeWidth="1.6" opacity="0.9" />}
      {r >= 5 && <circle cx="32" cy="32" r="26.5" fill="none" stroke={p.light} strokeWidth="0.9" opacity="0.85" />}
      {r >= 3 && (
        <g fill={dull ? p.dull : p.light} stroke={p.edge} strokeWidth="0.6">
          <circle cx="32" cy="2.5" r="1.7" />
          <circle cx="32" cy="61.5" r="1.7" />
          <circle cx="2.5" cy="32" r="1.7" />
          <circle cx="61.5" cy="32" r="1.7" />
        </g>
      )}

      {design === "trophy" && (
        <g>
          {/* 工具箱シールド */}
          <path d="M24 13 a8 6 0 0 1 16 0" fill="none" stroke={dull ? p.dull : p.mid} strokeWidth="3.4" />
          <path d="M13 19 h38 l3.5 27 a5 5 0 0 1 -5 5.6 h-35 a5 5 0 0 1 -5 -5.6 Z" {...baseProps} />
          <path d="M16.5 24 h31 l2.4 19 a3.4 3.4 0 0 1 -3.4 3.8 h-29 a3.4 3.4 0 0 1 -3.4 -3.8 Z" fill={enamel} opacity="0.92" />
          {/* 引き出しラインと留め金 */}
          <g stroke={motif} strokeWidth="1.7" strokeLinecap="round">
            <path d="M20 31.5 h24" />
            <path d="M20.8 38.5 h22.4" />
          </g>
          <rect x="28.4" y="26.5" width="7.2" height="6" rx="1.4" fill={body} stroke={detail} strokeWidth="1.1" />
          <circle cx="32" cy="29.5" r="1.3" fill={detail} />
        </g>
      )}

      {design === "crown" && (
        <g>
          {/* レンチの冠 */}
          <g fill={body} stroke={dull ? "#6a7078" : p.edge} strokeWidth="1.4">
            <circle cx="13" cy="17" r="4.4" />
            <circle cx="32" cy="11" r="5" />
            <circle cx="51" cy="17" r="4.4" />
          </g>
          <path d="M11 45 L14.5 21 L25 33 L32 15.5 L39 33 L49.5 21 L53 45 Z" {...baseProps} />
          <path d="M16 41.5 L18 27 L25 35.5 L32 22.5 L39 35.5 L46 27 L48 41.5 Z" fill={enamel} opacity="0.9" />
          <rect x="10" y="45" width="44" height="7.5" rx="2.4" {...baseProps} />
          <g fill={motif}>
            <circle cx="20" cy="48.7" r="1.7" />
            <circle cx="32" cy="48.7" r="1.7" />
            <circle cx="44" cy="48.7" r="1.7" />
          </g>
          {/* 中央の小さなレンチ */}
          <g transform="translate(32 33) scale(0.52)">
            <WrenchShape fill={motif} />
          </g>
        </g>
      )}

      {design === "wrench" && (
        <g>
          {/* 六角ナット型＋交差レンチ */}
          <polygon points={hexPoints(32, 32, 24)} {...baseProps} />
          <polygon points={hexPoints(32, 32, 19.5)} fill={enamel} opacity="0.92" />
          <g transform="translate(32 32) rotate(38) scale(0.92)">
            <WrenchShape fill={dull ? "#a9aeb5" : p.mid} />
          </g>
          <g transform="translate(32 32) rotate(-38) scale(0.92)">
            <WrenchShape fill={motif} />
          </g>
          <circle cx="32" cy="32" r="3" fill={body} stroke={detail} strokeWidth="1" />
        </g>
      )}

      {design === "star" && (
        <g>
          {/* ギアスター＋ソケット */}
          <polygon points={gearPoints(32, 32, 8, 25, 19)} {...baseProps} />
          <circle cx="32" cy="32" r="15.5" fill={enamel} opacity="0.92" />
          <polygon points={hexPoints(32, 32, 10.5)} fill={body} stroke={detail} strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points={hexPoints(32, 32, 5.8)} fill={enamel} />
          <g fill={motif}>
            <circle cx="32" cy="20.5" r="1.5" />
            <circle cx="32" cy="43.5" r="1.5" />
            <circle cx="20.5" cy="32" r="1.5" />
            <circle cx="43.5" cy="32" r="1.5" />
          </g>
        </g>
      )}

      {/* R4+: 光沢 */}
      {r >= 4 && (
        <ellipse cx="23" cy="19" rx="11" ry="5.5" fill="#ffffff" opacity="0.28" transform="rotate(-24 23 19)" />
      )}
      {/* R4+: 宝石 */}
      {r >= 4 && (
        <g>
          <polygon points="32,52 36,56.5 32,61 28,56.5" fill={p.gem} stroke={p.light} strokeWidth="0.9" strokeLinejoin="round" />
          <polygon points="32,52 36,56.5 28,56.5" fill="#ffffff" opacity="0.35" />
        </g>
      )}
    </svg>
  );
}
