-- MY TOOLS スキーマ（フェーズ1）
-- Supabaseダッシュボード > SQL Editor に貼り付けて実行してください。
-- あわせて Storage に公開バケット "post-images" を作成してください。

create extension if not exists "pgcrypto";

-- プロフィール（auth.users と1対1）
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  job text not null default '',
  bio text not null default '',
  avatar_url text,
  plan text not null default 'free' check (plan in ('free', 'member', 'host')),
  badges text[] not null default '{}',
  display_badges text[] not null default '{}', -- 名前の下に表示する選択バッジ（最大3）
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  box_maker text not null default '',
  box_model text not null default '',
  job text not null default '',
  tools jsonb not null default '[]', -- [{"maker":"Snap-on","name":"F80"}]
  like_count int not null default 0,
  comment_count int not null default 0,
  created_at timestamptz not null default now()
);

create table public.post_images (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  url text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.saves (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.contests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  theme text not null default '',
  kind text not null default 'official' check (kind in ('official', 'user')),
  host_id uuid references public.profiles (id) on delete set null,
  host_name text not null default '',
  prize text not null default '', -- 2026-12-22賞品廃止のため未使用（カラムのみ残置）
  deadline date,
  status text not null default 'open' check (status in ('open', 'closed')),
  reward_badge text check (reward_badge is null or reward_badge in ('trophy', 'crown', 'wrench', 'star')), -- 公式杯のみ作成時に選ぶ報酬バッジ種別
  created_at timestamptz not null default now()
);

create table public.contest_entries (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (contest_id, user_id)
);

create table public.contest_votes (
  entry_id uuid not null references public.contest_entries (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (entry_id, user_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts (id) on delete set null,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null default '',
  created_at timestamptz not null default now()
);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

-- 運営からのお知らせ（2026-12-22追加）
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- リポスト（2026-12-22追加）
create table public.reposts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

-- いいね数・コメント数の自動集計
create or replace function public.sync_post_counts() returns trigger
language plpgsql security definer as $$
begin
  if tg_table_name = 'likes' then
    update public.posts set like_count = (select count(*) from public.likes where post_id = coalesce(new.post_id, old.post_id))
    where id = coalesce(new.post_id, old.post_id);
  elsif tg_table_name = 'comments' then
    update public.posts set comment_count = (select count(*) from public.comments where post_id = coalesce(new.post_id, old.post_id))
    where id = coalesce(new.post_id, old.post_id);
  end if;
  return coalesce(new, old);
end $$;

create trigger trg_likes_count after insert or delete on public.likes
  for each row execute function public.sync_post_counts();
create trigger trg_comments_count after insert or delete on public.comments
  for each row execute function public.sync_post_counts();

-- RLS
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.post_images enable row level security;
alter table public.likes enable row level security;
alter table public.saves enable row level security;
alter table public.follows enable row level security;
alter table public.comments enable row level security;
alter table public.contests enable row level security;
alter table public.contest_entries enable row level security;
alter table public.contest_votes enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.announcements enable row level security;
alter table public.reposts enable row level security;

-- 閲覧は全員（ゲスト含む）
create policy "profiles readable" on public.profiles for select using (true);
create policy "posts readable" on public.posts for select using (true);
create policy "post_images readable" on public.post_images for select using (true);
create policy "comments readable" on public.comments for select using (true);
create policy "contests readable" on public.contests for select using (true);
create policy "entries readable" on public.contest_entries for select using (true);
create policy "votes readable" on public.contest_votes for select using (true);
create policy "likes readable" on public.likes for select using (true);
create policy "follows readable" on public.follows for select using (true);
create policy "announcements readable" on public.announcements for select using (true);
create policy "reposts readable" on public.reposts for select using (true);

-- 自分のプロフィールのみ作成・更新（planの自己変更はフェーズ2でサーバー側制御に移行）
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

-- 投稿・コメントは本人のみ
create policy "own post insert" on public.posts for insert with check (auth.uid() = author_id);
create policy "own post update" on public.posts for update using (auth.uid() = author_id);
create policy "own post delete" on public.posts for delete using (auth.uid() = author_id);
create policy "own image insert" on public.post_images for insert
  with check (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
create policy "own comment insert" on public.comments for insert with check (auth.uid() = author_id);
create policy "own comment delete" on public.comments for delete using (auth.uid() = author_id);

-- いいね・保存・フォロー・投票は本人のみ
create policy "own like" on public.likes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own save" on public.saves for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own follow" on public.follows for all using (auth.uid() = follower_id) with check (auth.uid() = follower_id);
create policy "own vote" on public.contest_votes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own block" on public.blocks for all using (auth.uid() = blocker_id) with check (auth.uid() = blocker_id);
create policy "own report insert" on public.reports for insert with check (auth.uid() = reporter_id);

-- グランプリ：公式杯は今だけ全ログインユーザーが無料エントリー可能、
-- ユーザー杯は会員（member/host）のみ。主催はHOSTのみ、公式杯は運営がダッシュボードから作成
create policy "entry insert" on public.contest_entries for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.contests c
      where c.id = contest_id
        and c.status = 'open'
        and (
          c.kind = 'official'
          or exists (
            select 1 from public.profiles pr
            where pr.id = auth.uid() and pr.plan in ('member', 'host')
          )
        )
    )
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.author_id = auth.uid()
    )
  );
create policy "host contest insert" on public.contests for insert
  with check (
    kind = 'user' and auth.uid() = host_id
    and exists (select 1 from public.profiles pr where pr.id = auth.uid() and pr.plan = 'host')
  );
create policy "host contest update" on public.contests for update using (auth.uid() = host_id);

-- Storage: post-images バケット（ダッシュボードで公開バケット作成後）
-- 読み取りは公開、アップロードは本人のフォルダのみ
create policy "post images public read" on storage.objects for select
  using (bucket_id = 'post-images');
create policy "post images own upload" on storage.objects for insert
  with check (bucket_id = 'post-images' and auth.uid()::text = (storage.foldername(name))[1]);

-- 管理者判定ヘルパー（security definerでRLS再帰を回避）
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- バッジシステム（2026-12-22）: display_badges は protect trigger（plan/is_admin/badges保護）の対象外なので
-- 本人が own profile update ポリシーで変更できる。ただし最大3つ・保有バッジのみに制限する。
create or replace function public.protect_display_badges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.display_badges is null then
    new.display_badges := '{}';
  end if;
  -- 保有していないバッジは除去し、最大3つまで
  select coalesce(array_agg(b order by ord), '{}')
    into new.display_badges
    from (
      select b, ord
      from unnest(new.display_badges) with ordinality as u(b, ord)
      where b = any (new.badges)
      order by ord
      limit 3
    ) s;
  return new;
end $$;

drop trigger if exists trg_zz_protect_display_badges on public.profiles;
create trigger trg_zz_protect_display_badges
  before insert or update on public.profiles
  for each row execute function public.protect_display_badges();

-- 3) 優勝者確定＋バッジ自動付与＋大会終了（管理者 or 主催者のみ実行可）
--    p_entry_id を渡すとそのエントリーを優勝者に、省略時は最多票（同票は先着）。
create or replace function public.award_contest_winner(
  p_contest_id uuid,
  p_entry_id uuid default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.contests%rowtype;
  winner_id uuid;
  participants int;
  rank_code text;
  design text;
  badge text;
begin
  select * into c from public.contests where id = p_contest_id;
  if not found then
    raise exception 'contest not found';
  end if;
  if not (public.is_admin() or c.host_id = auth.uid()) then
    raise exception 'not allowed';
  end if;
  if c.status <> 'open' then
    raise exception 'contest already closed';
  end if;

  if p_entry_id is not null then
    select user_id into winner_id
    from public.contest_entries
    where id = p_entry_id and contest_id = p_contest_id;
  else
    select e.user_id into winner_id
    from public.contest_entries e
    left join public.contest_votes v on v.entry_id = e.id
    where e.contest_id = p_contest_id
    group by e.id, e.user_id, e.created_at
    order by count(v.entry_id) desc, e.created_at asc
    limit 1;
  end if;
  if winner_id is null then
    raise exception 'no entries';
  end if;

  select count(distinct user_id) into participants
  from public.contest_entries where contest_id = p_contest_id;

  rank_code := case
    when participants >= 300 then 'R5'
    when participants >= 100 then 'R4'
    when participants >= 50 then 'R3'
    when participants >= 10 then 'R2'
    else 'R1'
  end;
  -- 報酬バッジ選択は公式杯のみ。ユーザー杯は銀バッジ（trophy）自動。
  design := case when c.kind = 'official' then coalesce(c.reward_badge, 'trophy') else 'trophy' end;
  badge := 'WIN:' || c.kind || ':' || rank_code || ':' || design || ':' || c.title;

  update public.profiles
  set badges = case when badge = any (badges) then badges else badges || badge end,
      display_badges = case
        when badge = any (display_badges) or coalesce(array_length(display_badges, 1), 0) >= 3
          then display_badges
        else display_badges || badge
      end
  where id = winner_id;

  update public.contests set status = 'closed' where id = p_contest_id;
  return badge;
end $$;

revoke all on function public.award_contest_winner(uuid, uuid) from public;
grant execute on function public.award_contest_winner(uuid, uuid) to authenticated;

-- お知らせの作成・編集・削除は管理者のみ、リポストは本人のみ（2026-12-22追加）
create policy "announcements admin insert" on public.announcements
  for insert with check (public.is_admin());
create policy "announcements admin update" on public.announcements
  for update using (public.is_admin()) with check (public.is_admin());
create policy "announcements admin delete" on public.announcements
  for delete using (public.is_admin());
create policy "own repost insert" on public.reposts
  for insert with check (auth.uid() = user_id);
create policy "own repost delete" on public.reposts
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.announcements to anon, authenticated;
grant all on public.announcements to service_role;
grant select, insert, delete on public.reposts to anon, authenticated;
grant all on public.reposts to service_role;
