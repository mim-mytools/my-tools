-- MY TOOLS バッジシステム（2026-12-22）
-- 適用手順: Supabaseダッシュボード > SQL Editor に全文貼り付けて実行。
--
-- 優勝バッジは profiles.badges に構造化文字列で保存:
--   WIN:<official|user>:R<1-5>:<trophy|crown|wrench|star>:<大会タイトル>
--   公式杯=金 / ユーザー杯=銀。規模ランクは参加者数で自動判定:
--   R1:10人未満 / R2:10人以上 / R3:50人以上 / R4:100人以上 / R5:300人以上
-- 報酬バッジ種別（reward_badge）は公式杯のみ作成時に管理者が選ぶ。
-- ユーザー杯は選択なしで、終了時に銀バッジ（trophy）が自動付与される。

-- 1) 公式杯の報酬バッジ種別
alter table public.contests
  add column if not exists reward_badge text
  check (reward_badge is null or reward_badge in ('trophy', 'crown', 'wrench', 'star'));

-- 2) 名前の下に表示する選択バッジ（最大3つ、本人がマイページで選択）
alter table public.profiles
  add column if not exists display_badges text[] not null default '{}';

-- display_badges は protect trigger（plan/is_admin/badges保護）の対象外なので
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
