"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Announcement, Comment, Contest, ContestEntry, FollowEdge, Post, Profile, Repost } from "./types";
import {
  SAMPLE_ANNOUNCEMENTS,
  SAMPLE_COMMENTS,
  SAMPLE_CONTESTS,
  SAMPLE_ENTRIES,
  SAMPLE_FOLLOWS,
  SAMPLE_POSTS,
  SAMPLE_PROFILES,
  SAMPLE_REPOSTS,
} from "./sample-data";
import { supabase } from "./supabase";
import { makeWinBadge } from "./badges";

interface Store {
  profiles: Profile[];
  posts: Post[];
  comments: Comment[];
  contests: Contest[];
  entries: ContestEntry[];
  announcements: Announcement[];
  reposts: Repost[];
  reposted: Set<string>;
  repostCountOf: (postId: string) => number;
  toggleRepost: (postId: string) => void;
  setAnnouncements: (list: Announcement[]) => void;
  me: Profile | null;
  liked: Set<string>;
  saved: Set<string>;
  following: Set<string>;
  followEdges: FollowEdge[];
  followingOf: (userId: string) => Profile[];
  followersOf: (userId: string) => Profile[];
  votedEntryIds: Set<string>;
  profileOf: (id: string) => Profile | undefined;
  setMe: (p: Profile | null) => void;
  toggleLike: (postId: string) => void;
  toggleSave: (postId: string) => void;
  toggleFollow: (userId: string) => void;
  addPost: (post: Post) => void;
  deletePost: (postId: string) => Promise<boolean>;
  addComment: (postId: string, body: string) => void;
  vote: (entryId: string) => void;
  enterContest: (contestId: string, postId: string) => void;
  closeContest: (contestId: string) => void;
  addContest: (contest: Contest) => void;
  report: (postId: string, reason: string) => void;
  block: (userId: string) => void;
  blocked: Set<string>;
}

const Ctx = createContext<Store | null>(null);
const LS_KEY = "my-tools-demo-v1";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>(SAMPLE_PROFILES);
  const [posts, setPosts] = useState<Post[]>(SAMPLE_POSTS);
  const [comments, setComments] = useState<Comment[]>(SAMPLE_COMMENTS);
  const [contests, setContests] = useState<Contest[]>(SAMPLE_CONTESTS);
  const [entries, setEntries] = useState<ContestEntry[]>(SAMPLE_ENTRIES);
  // Supabase接続時は実データ取得まで非表示（マイグレーション未適用時の
  // サンプルお知らせのちらつき・誤表示を防ぐ）。サンプルモードのみ初期表示
  const [announcements, setAnnouncements] = useState<Announcement[]>(
    supabase ? [] : SAMPLE_ANNOUNCEMENTS
  );
  const [reposts, setReposts] = useState<Repost[]>(SAMPLE_REPOSTS);
  const [reposted, setReposted] = useState<Set<string>>(new Set());
  const [me, setMeState] = useState<Profile | null>(null);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [following, setFollowing] = useState<Set<string>>(new Set());
  const [followEdges, setFollowEdges] = useState<FollowEdge[]>(SAMPLE_FOLLOWS);
  const [votedEntryIds, setVoted] = useState<Set<string>>(new Set());
  const [blocked, setBlocked] = useState<Set<string>>(new Set());

  const persist = useCallback(
    (patch: Record<string, unknown>) => {
      try {
        const raw = localStorage.getItem(LS_KEY);
        const d = raw ? JSON.parse(raw) : {};
        localStorage.setItem(LS_KEY, JSON.stringify({ ...d, ...patch }));
      } catch {
        /* ignore */
      }
    },
    []
  );

  // デモ状態の復元（Supabase未接続時の確認用）
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.me) setMeState(d.me);
      if (d.myPosts) setPosts((p) => [...d.myPosts, ...p]);
      if (d.liked) setLiked(new Set(d.liked));
      if (d.saved) setSaved(new Set(d.saved));
      if (d.following) setFollowing(new Set(d.following));
      if (d.voted) setVoted(new Set(d.voted));
      if (d.reposted) setReposted(new Set(d.reposted));
    } catch {
      /* ignore */
    }
  }, []);

  // Supabaseセッションからログイン中ユーザーを復元し、profilesの最新値
  // （plan/badges/is_admin/avatar_url等）をmeに反映する。
  // localStorageのmeは古い場合があるため、DBの値を正とする。
  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;
    let cancelled = false;

    const syncMe = async (userId: string | null) => {
      if (cancelled) return;
      if (!userId) {
        // セッションが無ければログイン状態ではない（古いlocalStorageのmeを消す）
        setMeState(null);
        persist({ me: null });
        return;
      }
      const { data: prof } = await sb
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (cancelled) return;
      setMeState((prev) => {
        const base: Profile =
          prev && prev.id === userId
            ? prev
            : { id: userId, name: "ユーザー", job: "", bio: "", plan: "free", badges: [] };
        const next: Profile = prof
          ? {
              ...base,
              name: String(prof.name ?? base.name),
              job: String(prof.job ?? base.job),
              bio: String(prof.bio ?? base.bio),
              plan: (prof.plan as Profile["plan"]) ?? base.plan,
              badges: (prof.badges as string[]) ?? base.badges,
              displayBadges: (prof.display_badges as string[]) ?? base.displayBadges ?? [],
              avatarUrl: prof.avatar_url ? String(prof.avatar_url) : undefined,
              isAdmin: prof.is_admin === true,
              createdAt: prof.created_at ? String(prof.created_at) : base.createdAt,
            }
          : { ...base, isAdmin: false };
        persist({ me: next });
        return next;
      });
    };

    void sb.auth.getSession().then(({ data }) => syncMe(data.session?.user?.id ?? null));
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      void syncMe(session?.user?.id ?? null);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
    // persistは安定したuseCallback
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Supabase接続時は実データを読み込む（失敗時はサンプルのまま）
  useEffect(() => {
    if (!supabase) return;
    (async () => {
      try {
        const [
          { data: profs }, { data: ps }, { data: cs }, { data: fs },
          { data: cms }, { data: ens }, { data: vts }, { data: lks }, { data: svs },
          annRes, repRes,
        ] = await Promise.all([
          supabase.from("profiles").select("*"),
          supabase.from("posts").select("*, post_images(url, sort_order)").order("created_at", { ascending: false }),
          supabase.from("contests").select("*").order("created_at", { ascending: false }),
          supabase.from("follows").select("follower_id, followee_id"),
          supabase.from("comments").select("*").order("created_at", { ascending: true }),
          supabase.from("contest_entries").select("*").order("created_at", { ascending: true }),
          supabase.from("contest_votes").select("entry_id, user_id"),
          supabase.from("likes").select("post_id, user_id"),
          supabase.from("saves").select("post_id, user_id"),
          supabase.from("announcements").select("*").order("pinned", { ascending: false }).order("created_at", { ascending: false }),
          supabase.from("reposts").select("user_id, post_id, created_at").order("created_at", { ascending: false }),
        ]);
        // お知らせ: 取得成功時は実データのみ（0件なら非表示）。
        // テーブル未作成（マイグレーション未適用）等で失敗したら非表示にフォールバック
        if (annRes.error) {
          setAnnouncements([]);
        } else if (annRes.data) {
          setAnnouncements(annRes.data.map((r: Record<string, unknown>) => ({
            id: String(r.id), title: String(r.title ?? ""), body: String(r.body ?? ""),
            pinned: r.pinned === true, createdAt: String(r.created_at),
          })));
        }
        // リポスト: 取得失敗時（未適用）はサンプル分のみで表示を壊さない
        if (!repRes.error && repRes.data) {
          const dbReposts: Repost[] = repRes.data.map((r: Record<string, unknown>) => ({
            userId: String(r.user_id), postId: String(r.post_id), createdAt: String(r.created_at),
          }));
          setReposts([...dbReposts, ...SAMPLE_REPOSTS]);
          try {
            const raw = localStorage.getItem(LS_KEY);
            const myId = raw ? JSON.parse(raw)?.me?.id : null;
            if (myId) {
              const mine = dbReposts.filter((r) => r.userId === myId).map((r) => r.postId);
              setReposted(new Set(mine));
              persist({ reposted: mine });
            }
          } catch {
            /* ignore */
          }
        }
        // 実データのコメント・エントリー・投票を読み込む（無いと再読み込みで消えて見える）
        if (cms) {
          setComments((prev) => [
            ...cms.map((r: Record<string, unknown>) => ({
              id: String(r.id), postId: String(r.post_id), authorId: String(r.author_id),
              body: String(r.body ?? ""), createdAt: String(r.created_at),
            })),
            ...prev.filter((c) => c.id.startsWith("sample-")),
          ]);
        }
        if (ens) {
          const voteCounts = new Map<string, number>();
          (vts ?? []).forEach((v: Record<string, unknown>) => {
            const k = String(v.entry_id);
            voteCounts.set(k, (voteCounts.get(k) ?? 0) + 1);
          });
          setEntries((prev) => [
            ...ens.map((r: Record<string, unknown>) => ({
              id: String(r.id), contestId: String(r.contest_id), postId: String(r.post_id),
              userId: String(r.user_id), votes: voteCounts.get(String(r.id)) ?? 0,
            })),
            ...prev.filter((e) => e.id.startsWith("sample-")),
          ]);
        }
        // 自分のいいね・保存・投票済みをDB値で最新化
        try {
          const raw = localStorage.getItem(LS_KEY);
          const myId = raw ? JSON.parse(raw)?.me?.id : null;
          if (myId) {
            if (lks) setLiked(new Set(lks.filter((r: Record<string, unknown>) => String(r.user_id) === myId).map((r: Record<string, unknown>) => String(r.post_id))));
            if (svs) setSaved(new Set(svs.filter((r: Record<string, unknown>) => String(r.user_id) === myId).map((r: Record<string, unknown>) => String(r.post_id))));
            if (vts) setVoted(new Set(vts.filter((r: Record<string, unknown>) => String(r.user_id) === myId).map((r: Record<string, unknown>) => String(r.entry_id))));
          }
        } catch {
          /* ignore */
        }
        if (fs) {
          const dbEdges: FollowEdge[] = fs.map((r: Record<string, unknown>) => ({
            followerId: String(r.follower_id),
            followeeId: String(r.followee_id),
          }));
          setFollowEdges([...dbEdges, ...SAMPLE_FOLLOWS]);
          // ログイン中ユーザーのフォロー中一覧をDBの値で最新化
          try {
            const raw = localStorage.getItem(LS_KEY);
            const myId = raw ? JSON.parse(raw)?.me?.id : null;
            if (myId) {
              const mine = dbEdges.filter((e) => e.followerId === myId).map((e) => e.followeeId);
              setFollowing(new Set(mine));
              persist({ following: mine });
            }
          } catch {
            /* ignore */
          }
        }
        if (profs?.length) {
          // ログイン中ユーザーの管理者フラグ等を最新化（localStorage復元分は古い場合がある）
          setMeState((prev) => {
            if (!prev) return prev;
            const mine = profs.find((r: Record<string, unknown>) => String(r.id) === prev.id);
            if (!mine) return prev;
            const next: Profile = {
              ...prev,
              name: String(mine.name ?? prev.name),
              job: String(mine.job ?? prev.job),
              bio: String(mine.bio ?? prev.bio),
              plan: (mine.plan as Profile["plan"]) ?? prev.plan,
              badges: (mine.badges as string[]) ?? prev.badges,
              displayBadges: (mine.display_badges as string[]) ?? prev.displayBadges ?? [],
              avatarUrl: mine.avatar_url ? String(mine.avatar_url) : undefined,
              isAdmin: mine.is_admin === true,
              createdAt: mine.created_at ? String(mine.created_at) : prev.createdAt,
            };
            persist({ me: next });
            return next;
          });
          setProfiles((prev) => [
            ...profs.map((r: Record<string, unknown>) => ({
              id: String(r.id), name: String(r.name ?? ""), job: String(r.job ?? ""),
              bio: String(r.bio ?? ""), plan: (r.plan as Profile["plan"]) ?? "free",
              badges: (r.badges as string[]) ?? [],
              displayBadges: (r.display_badges as string[]) ?? [],
              avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
              isAdmin: r.is_admin === true,
              createdAt: r.created_at ? String(r.created_at) : undefined,
            })),
            ...prev.filter((p) => p.isSample),
          ]);
        }
        // DB取得に成功したら0件でもDBを正とする（localStorageに残った
        // 仮IDの投稿が「幽霊投稿」として表示され続けるのを防ぐ）
        if (ps) {
          setPosts((prev) => [
            ...ps.map((r: Record<string, unknown>) => ({
              id: String(r.id), authorId: String(r.author_id),
              title: String(r.title ?? ""), description: String(r.description ?? ""),
              boxMaker: String(r.box_maker ?? ""), boxModel: String(r.box_model ?? ""),
              job: String(r.job ?? ""),
              images: ((r.post_images as { url: string }[]) ?? []).map((i) => i.url),
              hue: 220,
              tools: (r.tools as Post["tools"]) ?? [],
              likeCount: Number(r.like_count ?? 0), commentCount: Number(r.comment_count ?? 0),
              createdAt: String(r.created_at),
            })),
            ...prev.filter((p) => p.isSample),
          ]);
        }
        if (cs?.length) {
          setContests((prev) => [
            ...cs.map((r: Record<string, unknown>) => ({
              id: String(r.id), title: String(r.title ?? ""), theme: String(r.theme ?? ""),
              kind: (r.kind as Contest["kind"]) ?? "official",
              hostName: String(r.host_name ?? ""), hostId: String(r.host_id ?? ""),
              deadline: String(r.deadline ?? ""),
              status: (r.status as Contest["status"]) ?? "open",
              rewardBadge: r.reward_badge ? String(r.reward_badge) : undefined,
            })),
            ...prev.filter((c) => c.isSample),
          ]);
        }
      } catch {
        /* サンプル表示のまま */
      }
    })();
  }, []);

  const setMe = useCallback(
    (p: Profile | null) => {
      setMeState(p);
      persist({ me: p });
      if (p) setProfiles((prev) => [p, ...prev.filter((x) => x.id !== p.id)]);
    },
    [persist]
  );

  const toggleIn = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };

  const toggleLike = useCallback(
    (postId: string) => {
      setLiked((prev) => {
        const next = toggleIn(prev, postId);
        persist({ liked: [...next] });
        const delta = next.has(postId) ? 1 : -1;
        setPosts((ps) => ps.map((p) => (p.id === postId ? { ...p, likeCount: p.likeCount + delta } : p)));
        if (supabase && me) {
          if (delta > 0) void supabase.from("likes").insert({ post_id: postId, user_id: me.id });
          else void supabase.from("likes").delete().eq("post_id", postId).eq("user_id", me.id);
        }
        return next;
      });
    },
    [me, persist]
  );

  const toggleSave = useCallback(
    (postId: string) => {
      setSaved((prev) => {
        const next = toggleIn(prev, postId);
        persist({ saved: [...next] });
        if (supabase && me) {
          if (next.has(postId)) void supabase.from("saves").insert({ post_id: postId, user_id: me.id });
          else void supabase.from("saves").delete().eq("post_id", postId).eq("user_id", me.id);
        }
        return next;
      });
    },
    [me, persist]
  );

  const toggleFollow = useCallback(
    (userId: string) => {
      setFollowing((prev) => {
        const next = toggleIn(prev, userId);
        persist({ following: [...next] });
        if (me) {
          setFollowEdges((edges) =>
            next.has(userId)
              ? [...edges.filter((e) => !(e.followerId === me.id && e.followeeId === userId)),
                 { followerId: me.id, followeeId: userId }]
              : edges.filter((e) => !(e.followerId === me.id && e.followeeId === userId))
          );
        }
        if (supabase && me) {
          if (next.has(userId)) void supabase.from("follows").insert({ follower_id: me.id, followee_id: userId });
          else void supabase.from("follows").delete().eq("follower_id", me.id).eq("followee_id", userId);
        }
        return next;
      });
    },
    [me, persist]
  );

  const toggleRepost = useCallback(
    (postId: string) => {
      if (!me) return;
      const isOn = reposted.has(postId);
      const next = toggleIn(reposted, postId);
      setReposted(next);
      persist({ reposted: [...next] });
      setReposts((prev) =>
        isOn
          ? prev.filter((r) => !(r.userId === me.id && r.postId === postId))
          : [{ userId: me.id, postId, createdAt: new Date().toISOString() },
             ...prev.filter((r) => !(r.userId === me.id && r.postId === postId))]
      );
      // サンプル投稿はDBに無いので送信しない（ローカル表示のみ）
      if (supabase && !postId.startsWith("sample-")) {
        if (isOn) void supabase.from("reposts").delete().eq("user_id", me.id).eq("post_id", postId);
        else void supabase.from("reposts").insert({ user_id: me.id, post_id: postId });
      }
    },
    [me, persist, reposted]
  );

  const addPost = useCallback(
    (post: Post) => {
      setPosts((prev) => {
        const next = [post, ...prev];
        persist({ myPosts: next.filter((p) => !p.isSample && p.authorId === post.authorId) });
        return next;
      });
      if (supabase && me) {
        void (async () => {
          const { data } = await supabase
            .from("posts")
            .insert({
              author_id: me.id, title: post.title, description: post.description,
              box_maker: post.boxMaker, box_model: post.boxModel, job: post.job, tools: post.tools,
            })
            .select("id")
            .single();
          if (data) {
            // ローカル仮IDをDBのIDに差し替える（でないと自分の新規投稿への
            // いいね・コメント・エントリーが外部キー違反で保存できない）
            const dbId = String(data.id);
            setPosts((prev) => {
              const next = prev.map((p) => (p.id === post.id ? { ...p, id: dbId } : p));
              // localStorage側もDBのIDに差し替える（仮IDが残ると
              // 再読み込み後にDBに無い「幽霊投稿」として復活する）
              persist({ myPosts: next.filter((p) => !p.isSample && p.authorId === me.id) });
              return next;
            });
            const dbImages = post.images.filter((u) => u.startsWith("http"));
            if (dbImages.length) {
              await supabase.from("post_images").insert(
                dbImages.map((url, i) => ({ post_id: dbId, url, sort_order: i }))
              );
            }
          }
        })();
      }
    },
    [me, persist]
  );

  // 自分の投稿の削除。サンプル投稿は対象外。DB側はRLS「own post delete」
  // （auth.uid() = author_id）で本人のみ削除可能。post_images / likes /
  // saves / comments / contest_entries / reposts は外部キー on delete
  // cascade で連動削除される（エントリー中の投稿を消すとエントリーも消える）。
  const deletePost = useCallback(
    async (postId: string): Promise<boolean> => {
      if (!me || postId.startsWith("sample-")) return false;
      const target = posts.find((p) => p.id === postId);
      if (!target || target.authorId !== me.id || target.isSample) return false;
      // DBに保存されなかった投稿は仮ID（post-<timestamp>）のまま
      // localStorageにだけ残る。これをuuid列に投げると型エラーになるため、
      // 仮IDの投稿はローカルから消すだけで完了とする。
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId);
      if (supabase && isUuid) {
        const { data, error } = await supabase
          .from("posts")
          .delete()
          .eq("id", postId)
          .eq("author_id", me.id)
          .select("id");
        if (error) {
          console.error("deletePost failed", error);
          return false;
        }
        if (!data?.length) {
          // 1行も消えていない。DBに既に無いならローカル掃除で完了、
          // DBに残っているならRLS等で消せていないので失敗として扱う。
          const { data: exists } = await supabase
            .from("posts")
            .select("id")
            .eq("id", postId)
            .maybeSingle();
          if (exists) return false;
        }
      }
      setPosts((prev) => {
        const next = prev.filter((p) => p.id !== postId);
        persist({ myPosts: next.filter((p) => !p.isSample && p.authorId === me.id) });
        return next;
      });
      setComments((prev) => prev.filter((c) => c.postId !== postId));
      setEntries((prev) => prev.filter((e) => e.postId !== postId));
      setReposts((prev) => prev.filter((r) => r.postId !== postId));
      setLiked((prev) => {
        const next = new Set(prev);
        next.delete(postId);
        persist({ liked: [...next] });
        return next;
      });
      setSaved((prev) => {
        const next = new Set(prev);
        next.delete(postId);
        persist({ saved: [...next] });
        return next;
      });
      return true;
    },
    [me, posts, persist]
  );

  const addComment = useCallback(
    (postId: string, body: string) => {
      if (!me) return;
      const c: Comment = {
        id: `c-${Date.now()}`, postId, authorId: me.id, body,
        createdAt: new Date().toISOString(),
      };
      setComments((prev) => [...prev, c]);
      setPosts((ps) => ps.map((p) => (p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p)));
      if (supabase) void supabase.from("comments").insert({ post_id: postId, author_id: me.id, body });
    },
    [me]
  );

  const vote = useCallback(
    (entryId: string) => {
      if (votedEntryIds.has(entryId)) return;
      const next = new Set(votedEntryIds);
      next.add(entryId);
      setVoted(next);
      persist({ voted: [...next] });
      setEntries((prev) => prev.map((e) => (e.id === entryId ? { ...e, votes: e.votes + 1 } : e)));
      if (supabase && me) void supabase.from("contest_votes").insert({ entry_id: entryId, user_id: me.id });
    },
    [me, persist, votedEntryIds]
  );

  const enterContest = useCallback(
    (contestId: string, postId: string) => {
      if (!me) return;
      const entry: ContestEntry = { id: `e-${Date.now()}`, contestId, postId, userId: me.id, votes: 0 };
      setEntries((prev) => [...prev, entry]);
      if (supabase) {
        void (async () => {
          const { data } = await supabase
            .from("contest_entries")
            .insert({ contest_id: contestId, post_id: postId, user_id: me.id })
            .select("id")
            .single();
          if (data) {
            setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, id: String(data.id) } : e)));
          }
        })();
      }
    },
    [me]
  );

  const closeContest = useCallback((contestId: string) => {
    const contest = contests.find((c) => c.id === contestId);
    const list = entries.filter((e) => e.contestId === contestId).sort((a, b) => b.votes - a.votes);
    const winnerEntry = list[0];
    setContests((prev) => prev.map((c) => (c.id === contestId ? { ...c, status: "closed" } : c)));
    if (contest && winnerEntry) {
      // 参加者数（エントリーした人数）で規模ランクを自動判定して優勝バッジ付与。
      // 公式杯は作成時に選んだ報酬バッジ（金）、ユーザー杯は銀バッジを自動付与。
      const participants = new Set(list.map((e) => e.userId)).size;
      const badge = makeWinBadge(contest.kind, participants, contest.rewardBadge, contest.title);
      const awardLocal = (prof: Profile): Profile => {
        const badges = prof.badges.includes(badge) ? prof.badges : [...prof.badges, badge];
        const disp = prof.displayBadges ?? [];
        const displayBadges = disp.includes(badge) || disp.length >= 3 ? disp : [...disp, badge];
        return { ...prof, badges, displayBadges };
      };
      setProfiles((prev) => prev.map((p) => (p.id === winnerEntry.userId ? awardLocal(p) : p)));
      setMeState((prev) => {
        if (!prev || prev.id !== winnerEntry.userId) return prev;
        const next = awardLocal(prev);
        persist({ me: next });
        return next;
      });
    }
    if (supabase) {
      const sb = supabase;
      void (async () => {
        if (!contest || !winnerEntry) {
          // エントリーが無い場合のみ、バッジなしで終了
          await sb.from("contests").update({ status: "closed" }).eq("id", contestId);
          return;
        }
        // RPCでサーバー側で優勝者確定＋バッジ付与＋終了まで行う
        // （主催者が他人のプロフィールを直接更新できないため）。
        const { error } = await sb.rpc("award_contest_winner", { p_contest_id: contestId });
        if (error) {
          // 付与できていないのに終了だけしない。画面も開催中に戻す
          // （バッジ未付与のまま閉じる事故防止。管理ページから救済可能）
          setContests((prev) => prev.map((c) => (c.id === contestId ? { ...c, status: "open" } : c)));
        }
      })();
    }
  }, [contests, entries, persist]);

  const addContest = useCallback((contest: Contest) => {
    setContests((prev) => [contest, ...prev]);
    if (supabase && me) {
      void (async () => {
        const row: Record<string, unknown> = {
          title: contest.title, theme: contest.theme, kind: contest.kind,
          host_id: me.id, host_name: contest.hostName,
          deadline: contest.deadline || null, status: "open",
        };
        // reward_badgeは公式杯のみ（ユーザー杯は銀バッジ自動付与）
        if (contest.kind === "official" && contest.rewardBadge) row.reward_badge = contest.rewardBadge;
        const { data, error } = await supabase.from("contests").insert(row).select("id").single();
        if (!error && data) {
          setContests((prev) => prev.map((c) => (c.id === contest.id ? { ...c, id: String(data.id) } : c)));
        }
      })();
    }
  }, [me]);

  const report = useCallback(
    (postId: string, reason: string) => {
      if (supabase && me) void supabase.from("reports").insert({ post_id: postId, reporter_id: me.id, reason });
    },
    [me]
  );

  const block = useCallback(
    (userId: string) => {
      setBlocked((prev) => new Set(prev).add(userId));
      if (supabase && me) void supabase.from("blocks").insert({ blocker_id: me.id, blocked_id: userId });
    },
    [me]
  );

  const value = useMemo<Store>(
    () => ({
      profiles, posts, comments, contests, entries, announcements, reposts, reposted, me,
      repostCountOf: (postId) => reposts.filter((r) => r.postId === postId).length,
      toggleRepost, setAnnouncements,
      liked, saved, following, followEdges, votedEntryIds, blocked,
      profileOf: (id) => profiles.find((p) => p.id === id),
      followingOf: (userId) =>
        followEdges
          .filter((e) => e.followerId === userId)
          .map((e) => profiles.find((p) => p.id === e.followeeId))
          .filter((p): p is Profile => !!p),
      followersOf: (userId) =>
        followEdges
          .filter((e) => e.followeeId === userId)
          .map((e) => profiles.find((p) => p.id === e.followerId))
          .filter((p): p is Profile => !!p),
      setMe, toggleLike, toggleSave, toggleFollow, addPost, deletePost, addComment,
      vote, enterContest, closeContest, addContest, report, block,
    }),
    [profiles, posts, comments, contests, entries, announcements, reposts, reposted, me, liked, saved, following, followEdges, votedEntryIds, blocked,
     setMe, toggleLike, toggleSave, toggleFollow, toggleRepost, addPost, deletePost, addComment, vote, enterContest, closeContest, addContest, report, block]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
