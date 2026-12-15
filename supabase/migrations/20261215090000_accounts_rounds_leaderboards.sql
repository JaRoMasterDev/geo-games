-- Accounts, the rounds they played, and the leaderboards drawn from them.
--
-- The site talks to the database from the browser with the publishable key,
-- so everything here is closed unless it says otherwise: every table has row
-- level security and states its own grants, and every change to the data goes
-- through a function that checks it.

-- ------------------------------------------------------------------ Maps ---

-- The maps of lib/countries.ts and the countries of each, by id. Only here so
-- that a round can be checked against its map; nothing reads it from outside.
create table public.maps (
  slug text primary key,
  ids text[] not null check (cardinality(ids) > 0)
);

alter table public.maps enable row level security;
-- What a project hands out for a new table differs from one to the next. Each
-- table here starts from nothing and states what it grants.
revoke all on public.maps from public, anon, authenticated;

-- maps:begin (written by scripts/maps-sql.mjs)
insert into public.maps (slug, ids) values
  ('north-central-america', '{084,124,188,222,320,340,484,558,591,840}'),
  ('caribbean', '{028,044,052,192,212,214,308,332,388,659,662,670,780}'),
  ('north-america', '{084,124,188,222,320,340,484,558,591,840,028,044,052,192,212,214,308,332,388,659,662,670,780}'),
  ('south-america', '{032,068,076,152,170,218,328,600,604,740,858,862}'),
  ('northern-europe', '{208,233,246,352,372,428,440,578,752,826}'),
  ('western-europe', '{040,056,250,276,438,442,492,528,756}'),
  ('eastern-europe', '{112,100,203,348,498,616,642,643,703,804}'),
  ('southern-europe', '{008,020,070,191,300,380,983,470,499,807,620,674,688,705,724,336}'),
  ('europe', '{208,233,246,352,372,428,440,578,752,826,040,056,250,276,438,442,492,528,756,112,100,203,348,498,616,642,643,703,804,008,020,070,191,300,380,983,470,499,807,620,674,688,705,724,336}'),
  ('western-asia', '{051,031,048,196,268,368,376,400,414,422,512,275,634,682,760,792,784,887}'),
  ('central-asia', '{398,417,762,795,860}'),
  ('southern-asia', '{004,050,064,356,364,462,524,586,144}'),
  ('eastern-asia', '{156,392,496,408,410,158}'),
  ('south-eastern-asia', '{096,116,360,418,458,104,608,702,764,626,704}'),
  ('asia', '{051,031,048,196,268,368,376,400,414,422,512,275,634,682,760,792,784,887,398,417,762,795,860,004,050,064,356,364,462,524,586,144,156,392,496,408,410,158,096,116,360,418,458,104,608,702,764,626,704}'),
  ('northern-africa', '{012,818,434,504,729,788}'),
  ('western-africa', '{204,854,132,384,270,288,324,624,430,466,478,562,566,686,694,768}'),
  ('central-africa', '{024,120,140,148,178,180,226,266,678}'),
  ('eastern-africa', '{108,174,262,232,231,404,450,454,480,508,646,690,706,728,834,800,894,716}'),
  ('southern-africa', '{072,748,426,516,710}'),
  ('africa', '{012,818,434,504,729,788,204,854,132,384,270,288,324,624,430,466,478,562,566,686,694,768,024,120,140,148,178,180,226,266,678,108,174,262,232,231,404,450,454,480,508,646,690,706,728,834,800,894,716,072,748,426,516,710}'),
  ('oceania', '{036,242,296,584,583,520,554,585,598,882,090,776,798,548}'),
  ('world', '{084,124,188,222,320,340,484,558,591,840,028,044,052,192,212,214,308,332,388,659,662,670,780,032,068,076,152,170,218,328,600,604,740,858,862,208,233,246,352,372,428,440,578,752,826,040,056,250,276,438,442,492,528,756,112,100,203,348,498,616,642,643,703,804,008,020,070,191,300,380,983,470,499,807,620,674,688,705,724,336,051,031,048,196,268,368,376,400,414,422,512,275,634,682,760,792,784,887,398,417,762,795,860,004,050,064,356,364,462,524,586,144,156,392,496,408,410,158,096,116,360,418,458,104,608,702,764,626,704,012,818,434,504,729,788,204,854,132,384,270,288,324,624,430,466,478,562,566,686,694,768,024,120,140,148,178,180,226,266,678,108,174,262,232,231,404,450,454,480,508,646,690,706,728,834,800,894,716,072,748,426,516,710,036,242,296,584,583,520,554,585,598,882,090,776,798,548}')
on conflict (slug) do update set ids = excluded.ids;
-- maps:end

-- -------------------------------------------------------------- Profiles ---

-- What others see of a player: the name they chose. The row is made when
-- they choose it, so a player without one is on no leaderboard.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  -- Set by hand to take a player off the leaderboards. Players cannot change it.
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- "Anna" and "anna" are the same name.
create unique index profiles_username_key on public.profiles (lower(username));

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;

-- Not `hidden`: who is off the boards is nobody else's business.
grant select (id, username, created_at) on public.profiles to anon, authenticated;

create policy "Names are public"
  on public.profiles for select
  to anon, authenticated
  using (true);

-- A player taken off the boards stays off them: deleting the account and
-- signing in again gives a new profile, which would be a clean one. So for as
-- long as a player is hidden, the Google account they sign in with is
-- remembered here, as a hash of Google's own id for it, which stays the same
-- whatever happens to its address. A new profile of the same Google account
-- starts out hidden. Nothing else marks an account: an address can pass to
-- somebody else, and a Google account cannot.
create table public.hidden_accounts (
  mark text primary key,
  hidden_at timestamptz not null default now()
);

alter table public.hidden_accounts enable row level security;
revoke all on public.hidden_accounts from public, anon, authenticated;

-- What an account can be known by again: each account elsewhere that it
-- signs in with. An account that signs in with an email address and a
-- password, as the test players of the local stack do, has nothing of the
-- kind: what stands in that place is made anew with the account.
create function public.account_marks(p_user uuid)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select encode(sha256(convert_to(i.provider || ' ' || i.provider_id, 'UTF8')), 'hex')
  from auth.identities i
  where i.user_id = p_user and i.provider <> 'email';
$$;

revoke execute on function public.account_marks(uuid) from public, anon, authenticated;

-- Keeps hidden_accounts in step with `hidden`, whoever sets it and however.
create function public.remember_hidden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.hidden then
    insert into public.hidden_accounts (mark)
    select m from public.account_marks(new.id) m
    on conflict (mark) do nothing;
  else
    delete from public.hidden_accounts h
    where h.mark in (select public.account_marks(new.id));
  end if;
  return new;
end;
$$;

revoke execute on function public.remember_hidden() from public, anon, authenticated;

create trigger profiles_remember_hidden
  after insert or update of hidden on public.profiles
  for each row execute function public.remember_hidden();

-- Chooses the caller's name, or changes it. A name that is taken fails with
-- 23505, one that is not 3 to 20 letters, digits or underscores with 23514.
create function public.set_username(p_username text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_name text := btrim(p_username);
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  -- A new profile is hidden if the account was when it was last deleted.
  -- Changing the name leaves `hidden` as it is.
  insert into public.profiles (id, username, hidden)
  values (
    v_user,
    v_name,
    exists (
      select 1 from public.hidden_accounts h
      where h.mark in (select public.account_marks(v_user))
    )
  )
  on conflict (id) do update set username = excluded.username;
  return v_name;
end;
$$;

revoke execute on function public.set_username(text) from public, anon;
grant execute on function public.set_username(text) to authenticated;

-- ---------------------------------------------------------------- Rounds ---

-- One finished round of a signed-in player: a round of the whole map, or a
-- training round of some of its countries. Practice rounds are not kept.
create table public.rounds (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- A GameId of lib/games.ts.
  game text not null check (
    game in ('find', 'nameit', 'name', 'flagname', 'flagpick', 'shapename', 'shapepick')
  ),
  -- Easy mode, which only "Name the flag" and "Name the shape" have.
  easy boolean not null default false check (not easy or game in ('flagname', 'shapename')),
  map text not null references public.maps (slug) on update cascade,
  scope text not null check (scope in ('map', 'training')),
  -- How each country of the round went, by country id: got on the first try,
  -- got after a hint or extra tries, or not guessed. In "Name them all" the
  -- countries named are the first, and the rest were not guessed.
  first_ids text[] not null,
  later_ids text[] not null,
  missed_ids text[] not null,
  first integer generated always as (cardinality(first_ids)) stored,
  total integer generated always as (
    cardinality(first_ids) + cardinality(later_ids) + cardinality(missed_ids)
  ) stored,
  ms integer not null check (ms > 0),
  played_at timestamptz not null default now()
);

create index rounds_board_idx on public.rounds (game, easy, map, played_at)
  where scope = 'map';
create index rounds_user_idx on public.rounds (user_id, played_at desc);

alter table public.rounds enable row level security;
revoke all on public.rounds from public, anon, authenticated;
-- The counter behind `id` is handed out like a table is.
revoke all on sequence public.rounds_id_seq from public, anon, authenticated;

-- Read only, and only one's own. Rounds get in through submit_round.
grant select on public.rounds to authenticated;

create policy "A player reads their own rounds"
  on public.rounds for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Saves a round of the caller, if it is one that could have been played: of
-- a known game on a known map, asking countries of that map, each once and
-- the right number of them, and not faster than anyone answers. The score is worked out in the browser, so
-- this cannot tell a made-up round that looks real from a played one.
create function public.submit_round(
  p_game text,
  p_easy boolean,
  p_map text,
  p_scope text,
  p_first text[],
  p_later text[],
  p_missed text[],
  p_ms integer
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_map_ids text[];
  v_size integer;
  v_first text[];
  v_later text[];
  v_missed text[];
  v_ids text[];
  v_total integer;
  v_answered integer;
  v_id bigint;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_game is null or p_easy is null or p_map is null or p_scope is null
    or p_first is null or p_later is null or p_missed is null or p_ms is null then
    raise exception 'A round needs all of its parts' using errcode = '22023';
  end if;

  select ids into v_map_ids from public.maps where slug = p_map;
  if v_map_ids is null then
    raise exception 'No such map: %', p_map using errcode = '22023';
  end if;
  v_size := cardinality(v_map_ids);

  -- Before anything is done with the lists: no round has more countries than its map.
  if cardinality(p_first) + cardinality(p_later) + cardinality(p_missed) > v_size then
    raise exception 'A round of % has no more than % countries', p_map, v_size
      using errcode = '22023';
  end if;

  -- The lists as plain ones, whatever shape they were sent in: an array can
  -- have several dimensions, or start counting somewhere else than at 1.
  v_first := array(select unnest(p_first));
  v_later := array(select unnest(p_later));
  v_missed := array(select unnest(p_missed));
  v_ids := v_first || v_later || v_missed;
  v_total := cardinality(v_ids);
  v_answered := cardinality(v_first) + cardinality(v_later);

  if array_position(v_ids, null) is not null or not v_ids <@ v_map_ids then
    raise exception 'A round asks countries of its map' using errcode = '22023';
  end if;
  if (select count(distinct id) from unnest(v_ids) as id) <> v_total then
    raise exception 'A round asks each country once' using errcode = '22023';
  end if;

  if p_scope = 'map' and v_total <> v_size then
    raise exception 'A round of % has % countries, not %', p_map, v_size, v_total
      using errcode = '22023';
  end if;
  if p_scope = 'training' and (v_total < 1 or v_total >= v_size) then
    raise exception 'A training round of % has fewer than % countries', p_map, v_size
      using errcode = '22023';
  end if;

  -- Nobody answers a country in under 300 ms, and no round takes a day.
  if p_ms < greatest(v_answered * 300, 1) or p_ms > 86400000 then
    raise exception 'That time is not possible' using errcode = '22023';
  end if;

  -- No more rounds than anyone plays, so that nobody can fill the table. A
  -- training round of one country takes two seconds, hence 200 in five
  -- minutes; 1500 in a day is more than twelve hours of small maps. One
  -- player's rounds are counted one at a time, or two sent at once would
  -- each be counted without the other.
  perform pg_advisory_xact_lock(hashtextextended('rounds ' || v_user::text, 0));
  if (select count(*) from public.rounds
      where user_id = v_user and played_at > now() - interval '5 minutes') >= 200
    or (select count(*) from public.rounds
      where user_id = v_user and played_at > now() - interval '1 day') >= 1500 then
    raise exception 'Too many rounds in a short time' using errcode = '54000';
  end if;

  -- The game, easy mode and the scope are checked by the table.
  insert into public.rounds (user_id, game, easy, map, scope, first_ids, later_ids, missed_ids, ms)
  values (v_user, p_game, p_easy, p_map, p_scope, v_first, v_later, v_missed, p_ms)
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.submit_round(text, boolean, text, text, text[], text[], text[], integer)
  from public, anon;
grant execute on function public.submit_round(text, boolean, text, text, text[], text[], text[], integer)
  to authenticated;

-- ---------------------------------------------------------- Leaderboards ---

-- The leaderboard of one game on one map: each named player's best round of
-- the whole map in the period, most first tries first, then the fastest.
-- `p_period` is 'week' (since Monday 00:00 UTC), 'month' (since the 1st,
-- 00:00 UTC) or 'all'. Gives the top `p_max` and, wherever they stand, the
-- caller's own row. `players` is how many are on the board in all.
--
-- This reads every round on the board in the period and keeps each player's
-- best, so what it costs grows with the rounds played, not with the players:
-- measured at about 120 ms for an all-time board of 200,000 rounds. Should a
-- board ever get near that, keep each player's best per board and period in
-- a table of its own, written by submit_round, and read that here.
create function public.leaderboard(
  p_game text,
  p_easy boolean,
  p_map text,
  p_period text,
  p_max integer default 50
)
returns table (
  rank bigint,
  username text,
  first integer,
  total integer,
  ms integer,
  played_at timestamptz,
  me boolean,
  players bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with since as (
    select case p_period
      when 'week' then date_trunc('week', now() at time zone 'utc') at time zone 'utc'
      when 'month' then date_trunc('month', now() at time zone 'utc') at time zone 'utc'
      when 'all' then '-infinity'::timestamptz
    end as start
  ),
  best as (
    select distinct on (r.user_id)
      r.user_id, p.username, r.first, r.total, r.ms, r.played_at
    from public.rounds r
    join public.profiles p on p.id = r.user_id and not p.hidden
    where r.scope = 'map'
      and r.game = p_game
      and r.easy = p_easy
      and r.map = p_map
      and r.played_at >= (select start from since)
    order by r.user_id, r.first desc, r.ms asc, r.played_at asc
  ),
  ranked as (
    select
      rank() over (order by b.first desc, b.ms asc) as place,
      count(*) over () as players,
      b.*
    from best b
  )
  select
    k.place, k.username, k.first, k.total, k.ms, k.played_at,
    coalesce(k.user_id = auth.uid(), false),
    k.players
  from ranked k
  where k.place <= least(greatest(coalesce(p_max, 50), 1), 100)
    or k.user_id = auth.uid()
  order by k.place, k.played_at;
$$;

revoke execute on function public.leaderboard(text, boolean, text, text, integer) from public;
grant execute on function public.leaderboard(text, boolean, text, text, integer)
  to anon, authenticated;

-- ----------------------------------------------------------------- Stats ---

-- The caller's rounds summed up for each game on each map they played: how
-- many rounds of the whole map and of training, the time they took, how many
-- countries were asked and got on the first try, and the best round of the
-- whole map, if there is one.
create function public.my_totals()
returns table (
  game text,
  easy boolean,
  map text,
  rounds bigint,
  training bigint,
  ms bigint,
  asked bigint,
  first bigint,
  best_first integer,
  best_total integer,
  best_ms integer,
  best_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select * from public.rounds r where r.user_id = auth.uid()
  ),
  sums as (
    select
      m.game, m.easy, m.map,
      count(*) filter (where m.scope = 'map') as rounds,
      count(*) filter (where m.scope = 'training') as training,
      sum(m.ms)::bigint as ms,
      sum(m.total)::bigint as asked,
      sum(m.first)::bigint as first
    from mine m
    group by m.game, m.easy, m.map
  ),
  best as (
    select distinct on (m.game, m.easy, m.map)
      m.game, m.easy, m.map, m.first, m.total, m.ms, m.played_at
    from mine m
    where m.scope = 'map'
    order by m.game, m.easy, m.map, m.first desc, m.ms asc, m.played_at asc
  )
  select
    s.game, s.easy, s.map, s.rounds, s.training, s.ms, s.asked, s.first,
    b.first, b.total, b.ms, b.played_at
  from sums s
  left join best b on b.game = s.game and b.easy = s.easy and b.map = s.map;
$$;

revoke execute on function public.my_totals() from public, anon;
grant execute on function public.my_totals() to authenticated;

-- How each country went for the caller over all their rounds, or over those
-- of one game: how often it was asked, and how often it was got on the first
-- try, got with help, or not guessed.
create function public.my_countries(p_game text default null)
returns table (
  id text,
  asked bigint,
  first bigint,
  later bigint,
  missed bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select r.first_ids, r.later_ids, r.missed_ids
    from public.rounds r
    where r.user_id = auth.uid() and (p_game is null or r.game = p_game)
  ),
  each as (
    select unnest(m.first_ids) as id, 1 as tier from mine m
    union all
    select unnest(m.later_ids), 2 from mine m
    union all
    select unnest(m.missed_ids), 3 from mine m
  )
  select
    e.id,
    count(*),
    count(*) filter (where e.tier = 1),
    count(*) filter (where e.tier = 2),
    count(*) filter (where e.tier = 3)
  from each e
  group by e.id;
$$;

revoke execute on function public.my_countries(text) from public, anon;
grant execute on function public.my_countries(text) to authenticated;
