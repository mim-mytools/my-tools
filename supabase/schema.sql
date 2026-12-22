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
  prize text not null default '',
  deadline date,
  status text not null default 'open' check (status in ('open', 'closed')),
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
