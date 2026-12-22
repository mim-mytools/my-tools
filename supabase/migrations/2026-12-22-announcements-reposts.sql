-- MY TOOLS: 運営からのお知らせ＋リポスト機能（2026-12-22）
-- Supabaseダッシュボード > SQL Editor に貼り付けて実行してください。
-- 前提: public.is_admin() が存在すること（2026-12-22-admin.sql 適用済み）。
-- 賞品廃止に伴い contests.prize カラムは残すがUIでは使わない（削除不要）。

-- 1) 運営からのお知らせ
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

drop policy if exists "announcements readable" on public.announcements;
create policy "announcements readable" on public.announcements
  for select using (true);

drop policy if exists "announcements admin insert" on public.announcements;
create policy "announcements admin insert" on public.announcements
  for insert with check (public.is_admin());

drop policy if exists "announcements admin update" on public.announcements;
create policy "announcements admin update" on public.announcements
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "announcements admin delete" on public.announcements;
create policy "announcements admin delete" on public.announcements
  for delete using (public.is_admin());

grant select, insert, update, delete on public.announcements to anon, authenticated;
grant all on public.announcements to service_role;

-- 2) リポスト
create table if not exists public.reposts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

alter table public.reposts enable row level security;

drop policy if exists "reposts readable" on public.reposts;
create policy "reposts readable" on public.reposts
  for select using (true);

drop policy if exists "own repost insert" on public.reposts;
create policy "own repost insert" on public.reposts
  for insert with check (auth.uid() = user_id);

drop policy if exists "own repost delete" on public.reposts;
create policy "own repost delete" on public.reposts
  for delete using (auth.uid() = user_id);

grant select, insert, delete on public.reposts to anon, authenticated;
grant all on public.reposts to service_role;
