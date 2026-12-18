-- The shared record of matches: club names and scores only. No gamertags, notes or photos.
-- Needs anonymous sign-ins turned on (Authentication > Sign In / Providers).

create function public.club_key(name text) returns text
  language sql immutable strict set search_path = ''
  as $$ select lower(regexp_replace(btrim(name), '\s+', ' ', 'g')) $$;

create table public.shared_games (
  uploader uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  club text not null check (length(btrim(club)) between 1 and 40),
  opponent text not null check (length(btrim(opponent)) between 1 and 40),
  club_key text not null generated always as (public.club_key(club)) stored,
  opponent_key text not null generated always as (public.club_key(opponent)) stored,
  goals_for smallint not null check (goals_for between 0 and 99),
  goals_against smallint not null check (goals_against between 0 and 99),
  overtime boolean not null,
  played_at timestamptz not null check (played_at > '2020-01-01'),
  primary key (uploader, id),
  check (goals_for <> goals_against),
  check (not overtime or abs(goals_for - goals_against) = 1),
  check (public.club_key(club) <> public.club_key(opponent))
);
create index on public.shared_games (club_key);
create index on public.shared_games (opponent_key);

-- People can only touch their own uploads. Everyone else's are reachable only through club_games().
alter table public.shared_games enable row level security;
revoke all on public.shared_games from anon, authenticated;
grant select, insert, update, delete on public.shared_games to authenticated;
create policy "own uploads" on public.shared_games for all to authenticated
  using (uploader = (select auth.uid())) with check (uploader = (select auth.uid()));

-- One club's matches, seen from its side, newest first. Never says who uploaded them.
-- Several people upload the same match, so uploads with the same clubs and score, each
-- within 90 minutes of the last, count once. Confirmed means both clubs' players reported it.
create function public.club_games(club_name text)
  returns table (opponent text, goals_for smallint, goals_against smallint, overtime boolean, played_at timestamptz, confirmed boolean)
  language sql stable security definer set search_path = ''
as $$
  with seen as (
    select g.opponent_key as other, g.opponent as name, g.goals_for as gf, g.goals_against as ga, g.overtime as ot, g.played_at as at, g.uploader, true as own_side
      from public.shared_games g where g.club_key = public.club_key(club_name)
    union all
    select g.club_key, g.club, g.goals_against, g.goals_for, g.overtime, g.played_at, g.uploader, false
      from public.shared_games g where g.opponent_key = public.club_key(club_name)
  ), marked as (
    select *, case when at - lag(at) over w <= interval '90 minutes' then 0 else 1 end as is_new
      from seen window w as (partition by other, gf, ga, ot order by at, uploader)
  ), grouped as (
    select *, sum(is_new) over (partition by other, gf, ga, ot order by at, uploader rows unbounded preceding) as match
      from marked
  )
  select min(name), gf, ga, ot, min(at), bool_or(own_side) and bool_or(not own_side) and count(distinct uploader) > 1
    from grouped group by other, gf, ga, ot, match order by min(at) desc limit 200
$$;
revoke all on function public.club_games(text) from public;
grant execute on function public.club_games(text) to anon, authenticated;
