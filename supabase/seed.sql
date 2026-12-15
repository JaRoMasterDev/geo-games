-- Test players and rounds for the local stack. `supabase db reset` loads this
-- after the migrations. It never runs against the hosted project.
--
-- Three players can sign in with an email address and the password below,
-- which only this local stack accepts (lib/testPlayers.ts has the same
-- list): anna and ben have a name and rounds, and "new" has neither, to try
-- choosing a name. Six more only fill the leaderboards and cannot sign in.

create temporary table seed_players (
  id uuid primary key,
  email text not null,
  username text,
  can_sign_in boolean not null
) on commit drop;

insert into seed_players (id, email, username, can_sign_in) values
  ('00000000-0000-4000-8000-000000000001', 'anna@example.test', 'anna', true),
  ('00000000-0000-4000-8000-000000000002', 'ben@example.test', 'ben', true),
  ('00000000-0000-4000-8000-000000000003', 'new@example.test', null, true),
  ('00000000-0000-4000-8000-000000000011', 'carla@example.test', 'carla_maps', false),
  ('00000000-0000-4000-8000-000000000012', 'dmitri@example.test', 'Dmitri', false),
  ('00000000-0000-4000-8000-000000000013', 'esi@example.test', 'esi', false),
  ('00000000-0000-4000-8000-000000000014', 'farid@example.test', 'farid88', false),
  ('00000000-0000-4000-8000-000000000015', 'greta@example.test', 'Greta_K', false),
  ('00000000-0000-4000-8000-000000000016', 'hiro@example.test', 'hiro', false);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select
  '00000000-0000-0000-0000-000000000000', p.id, 'authenticated', 'authenticated', p.email,
  case when p.can_sign_in then extensions.crypt('geo-games-local', extensions.gen_salt('bf')) end,
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(),
  '', '', '', ''
from seed_players p;

insert into auth.identities (
  provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
  p.id::text, p.id,
  jsonb_build_object('sub', p.id::text, 'email', p.email, 'email_verified', true),
  'email', now(), now(), now()
from seed_players p
where p.can_sign_in;

insert into public.profiles (id, username)
select p.id, p.username from seed_players p where p.username is not null;

-- Rounds of the whole map on three small maps, in three games, spread over
-- today, earlier this month or last, and long ago, so that the weekly,
-- monthly and all-time boards differ. `n` first tries out of the map's
-- countries; the rest went wrong the first time.
create temporary table seed_maps (map text primary key, ids text[] not null) on commit drop;

insert into seed_maps values
  ('central-asia', '{398,417,762,795,860}'),
  ('southern-africa', '{072,748,426,516,710}'),
  ('eastern-asia', '{156,392,496,408,410,158}');

insert into public.rounds (user_id, game, easy, map, scope, first_ids, later_ids, missed_ids, ms, played_at)
select
  p.id,
  g.game,
  false,
  m.map,
  'map',
  m.ids[1:n.first],
  m.ids[n.first + 1:cardinality(m.ids)],
  '{}',
  n.ms,
  now() - a.age
from seed_players p
cross join (values ('find'), ('nameit'), ('flagpick')) as g (game)
cross join seed_maps m
cross join (values (interval '2 hours'), (interval '12 days'), (interval '90 days')) as a (age)
cross join lateral (
  -- Made up, but the same on every reset.
  select
    cardinality(m.ids) - (hashtext(p.email || g.game || m.map || a.age::text) & 3) % 3 as first,
    9000 + (hashtext(g.game || p.email || a.age::text || m.map) & 16383) as ms
) n
where p.username is not null;

-- Two training rounds for anna, which are in her history and on no board.
insert into public.rounds (user_id, game, easy, map, scope, first_ids, later_ids, missed_ids, ms, played_at)
values
  ('00000000-0000-4000-8000-000000000001', 'find', false, 'world', 'training',
   '{276,250,380,724,826,616}', '{752,578}', '{246,208}', 48200, now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000000001', 'flagname', true, 'europe', 'training',
   '{276,250,380}', '{724}', '{826}', 21400, now() - interval '3 days');
