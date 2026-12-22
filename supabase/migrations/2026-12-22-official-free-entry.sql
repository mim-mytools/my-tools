-- MY TOOLS 公式杯無料エントリー（2026-12-22）
-- 公式杯（contests.kind = 'official'）は今だけ全ログインユーザーが無料エントリー可能。
-- ユーザー杯（kind = 'user'）は従来どおり会員（member/host）のみ。
-- 投票（contest_votes）は従来どおり全員無料で変更なし。
-- 適用手順: Supabaseダッシュボード > SQL Editor に全文貼り付けて実行。

drop policy if exists "member entry insert" on public.contest_entries;
drop policy if exists "entry insert" on public.contest_entries;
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
