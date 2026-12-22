-- MY TOOLS 管理者機能マイグレーション（2026-12-22）
-- 適用手順: Supabaseダッシュボード > SQL Editor に全文貼り付けて実行。
-- 実行後、最初の管理者を手動で設定してください（メールアドレスを自分のものに置き換え）:
--   update public.profiles set is_admin = true
--   where id = (select id from auth.users where email = 'YOUR_EMAIL@example.com');

-- 1) 管理者フラグ
alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- 2) 管理者判定ヘルパー（security definerでRLS再帰を回避）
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

-- 3) 管理者は全件読み書き・削除可（既存ポリシーに追加する形。ポリシーはORで評価される）
drop policy if exists "admin all profiles" on public.profiles;
create policy "admin all profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all posts" on public.posts;
create policy "admin all posts" on public.posts
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all contests" on public.contests;
create policy "admin all contests" on public.contests
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all entries" on public.contest_entries;
create policy "admin all entries" on public.contest_entries
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all votes" on public.contest_votes;
create policy "admin all votes" on public.contest_votes
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all reports" on public.reports;
create policy "admin all reports" on public.reports
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all blocks" on public.blocks;
create policy "admin all blocks" on public.blocks
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all comments" on public.comments;
create policy "admin all comments" on public.comments
  for all using (public.is_admin()) with check (public.is_admin());

-- 4) 一般ユーザーが自分の plan / is_admin / badges を書き換えられないようにする
--    （管理者でないユーザーの更新では旧値に戻す。auth.uid()が無いSQL Editor等の
--      サービスロール操作は対象外なので、ダッシュボードからの手動変更は可能）
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.plan := old.plan;
    new.is_admin := old.is_admin;
    new.badges := old.badges;
  end if;
  return new;
end $$;

drop trigger if exists trg_protect_profile_privileges on public.profiles;
create trigger trg_protect_profile_privileges
  before update on public.profiles
  for each row execute function public.protect_profile_privileges();

-- 新規登録時に plan / is_admin / badges を自己申告できないようにする
create or replace function public.protect_profile_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.plan := 'free';
    new.is_admin := false;
    new.badges := '{}';
  end if;
  return new;
end $$;

drop trigger if exists trg_protect_profile_insert on public.profiles;
create trigger trg_protect_profile_insert
  before insert on public.profiles
  for each row execute function public.protect_profile_insert();
