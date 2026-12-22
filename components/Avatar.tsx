import type { CSSProperties } from "react";
import type { Profile } from "@/lib/types";

export default function Avatar({
  profile,
  style,
}: {
  profile?: Profile | null;
  style?: CSSProperties;
}) {
  if (profile?.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="avatar" src={profile.avatarUrl} alt={profile.name} style={style} />
    );
  }
  return (
    <div className="avatar" style={style}>
      {profile?.name.slice(0, 1) ?? "?"}
    </div>
  );
}
