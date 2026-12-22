"use client";

import { badgeClassName, badgeLongLabel, badgeShortLabel } from "@/lib/badges";

export default function BadgeChip({ badge, long = false }: { badge: string; long?: boolean }) {
  return (
    <span className={badgeClassName(badge)} title={badgeLongLabel(badge)}>
      {long ? badgeLongLabel(badge) : badgeShortLabel(badge)}
    </span>
  );
}
