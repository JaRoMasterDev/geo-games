-- What the database promises about accounts, rounds and leaderboards.
-- Run with `npx supabase test db` against the local stack.

begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(47);

-- The seed's rounds would be on the boards too: these tests bring their own.
delete from public.rounds;
delete from public.profiles;
delete from public.hidden_accounts;

insert into auth.users (id, email) values
  ('10000000-0000-4000-8000-000000000001', 'one@example.test'),
  ('10000000-0000-4000-8000-000000000002', 'two@example.test'),
  ('10000000-0000-4000-8000-000000000003', 'three@example.test'),
  ('10000000-0000-4000-8000-000000000004', 'four@example.test');

-- The third player signs in with Google.
insert into auth.identities (provider_id, user_id, identity_data, provider)
values ('google-id-of-cleo', '10000000-0000-4000-8000-000000000003', '{"email":"three@example.test"}', 'google');

/** Makes what follows run as a signed-in player, or as a visitor with `null`. */
create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  if p_user is null then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    set local role anon;
  else
    perform set_config(
      'request.jwt.claims',
      json_build_object('sub', p_user, 'role', 'authenticated')::text,
      true
    );
    set local role authenticated;
  end if;
end;
$$;

create function pg_temp.act_as_owner() returns void language plpgsql as $$
begin
  reset role;
end;
$$;

grant execute on function pg_temp.act_as(uuid), pg_temp.act_as_owner() to anon, authenticated;

-- ------------------------------------------------------------ Privileges ---

select ok(
  not has_table_privilege('anon', 'public.rounds', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
    and not has_table_privilege('authenticated', 'public.rounds', 'INSERT, UPDATE, DELETE, TRUNCATE'),
  'rounds: a visitor has nothing, a player can only read'
);
select ok(
  not has_table_privilege('anon', 'public.profiles', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
    and not has_table_privilege('authenticated', 'public.profiles', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
    and not has_column_privilege('anon', 'public.profiles', 'hidden', 'SELECT')
    and has_column_privilege('anon', 'public.profiles', 'username', 'SELECT'),
  'profiles: names can be read, and nothing else can be done'
);
select ok(
  not has_table_privilege('authenticated', 'public.maps', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
    and not has_table_privilege('authenticated', 'public.hidden_accounts', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
    and not has_sequence_privilege('authenticated', 'public.rounds_id_seq', 'USAGE, SELECT, UPDATE')
    and not has_sequence_privilege('anon', 'public.rounds_id_seq', 'USAGE, SELECT, UPDATE'),
  'the maps, the hidden accounts and the counter of rounds are out of reach'
);
select ok(
  not has_function_privilege('authenticated', 'public.account_marks(uuid)', 'EXECUTE')
    and not has_function_privilege('anon', 'public.submit_round(text, boolean, text, text, text[], text[], text[], integer)', 'EXECUTE')
    and has_function_privilege('anon', 'public.leaderboard(text, boolean, text, text, integer)', 'EXECUTE'),
  'a visitor can call the leaderboard and nothing else'
);

-- The countries of the world but one, for a round given up after the first name.
select set_config(
  'test.world_rest',
  (select array_to_string(array_remove(ids, '398'), ',') from public.maps where slug = 'world'),
  true
);

-- ------------------------------------------------------------- Usernames ---

select pg_temp.act_as('10000000-0000-4000-8000-000000000001');

select is(public.set_username('  Anna_1 '), 'Anna_1', 'a name is taken without the spaces around it');
select is(public.set_username('Anna'), 'Anna', 'and can be changed');
select throws_ok($$ select public.set_username('ab') $$, '23514', null, 'two letters are too few');
select throws_ok($$ select public.set_username('an na') $$, '23514', null, 'a space is not allowed');
select throws_ok(
  $$ update public.profiles set hidden = true where id = '10000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'a player cannot change their profile directly'
);

select pg_temp.act_as('10000000-0000-4000-8000-000000000002');

select throws_ok($$ select public.set_username('ANNA') $$, '23505', null, 'a name is taken whatever its case');
select is(public.set_username('Ben'), 'Ben', 'another name is free');

select pg_temp.act_as('10000000-0000-4000-8000-000000000003');
select is(public.set_username('Cleo'), 'Cleo', 'a third player has a name');
-- The fourth player never chooses one.

-- ---------------------------------------------------------------- Rounds ---

select pg_temp.act_as(null);

select throws_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 20000) $$,
  '42501', null, 'a visitor cannot save a round'
);

select pg_temp.act_as('10000000-0000-4000-8000-000000000001');

select lives_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'map', '{398,417,762,795}', '{860}', '{}', 20000) $$,
  'a round of the whole map is saved'
);
select throws_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'map', '{398,417,762,795}', '{}', '{}', 20000) $$,
  '22023', null, 'a round of the whole map has all of its countries'
);
select throws_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'map', '{398,398,762,795,860}', '{}', '{}', 20000) $$,
  '22023', null, 'no country is in a round twice'
);
select throws_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 1000) $$,
  '22023', null, 'five countries are not answered in a second'
);
select lives_ok(
  $$ select public.submit_round('name', false, 'world', 'map', '{398}', '{}', string_to_array(current_setting('test.world_rest'), ','), 4000) $$,
  'giving up after one country is a round, however short'
);
select throws_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'map', '{398,417,762}', '{795,860}', '{398}', 20000) $$,
  -- By its words: the check for a country asked twice would refuse this round too, later.
  '22023', 'A round of central-asia has no more than 5 countries', 'a round has no more countries than its map'
);
select throws_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'map', '{398,417,762,795,276}', '{}', '{}', 20000) $$,
  '22023', null, 'a country of another map is not in a round'
);
select throws_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'map', '{398,417,762,795,NULL}', '{}', '{}', 20000) $$,
  '22023', null, 'nor is nothing'
);
select lives_ok(
  $$ select public.submit_round('nameit', false, 'central-asia', 'map', '{{398},{417}}', '[7:8]={762,795}', '{860}', 20000) $$,
  'lists sent in an odd shape are taken'
);
select throws_ok(
  $$ select public.submit_round('find', false, 'atlantis', 'map', '{398}', '{}', '{}', 20000) $$,
  '22023', null, 'the map has to exist'
);
select throws_ok(
  $$ select public.submit_round('chess', false, 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 20000) $$,
  '23514', null, 'the game has to exist'
);
select throws_ok(
  $$ select public.submit_round('find', true, 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 20000) $$,
  '23514', null, 'only the games that have an easy mode can be easy'
);
select lives_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'training', '{398,417}', '{}', '{762}', 9000) $$,
  'a training round has some of the countries'
);
select throws_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'training', '{398,417,762,795,860}', '{}', '{}', 20000) $$,
  '22023', null, 'and not all of them'
);
select throws_ok(
  $$ insert into public.rounds (user_id, game, map, scope, first_ids, later_ids, missed_ids, ms)
     values ('10000000-0000-4000-8000-000000000001', 'find', 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 2000) $$,
  '42501', null, 'a round cannot be put in directly'
);

-- More rounds, some of them in the past, which only the owner can write.
select pg_temp.act_as_owner();

insert into public.rounds (user_id, game, map, scope, first_ids, later_ids, missed_ids, ms, played_at) values
  -- Ben: a perfect round long ago, a worse one now.
  ('10000000-0000-4000-8000-000000000002', 'find', 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 30000, now() - interval '100 days'),
  ('10000000-0000-4000-8000-000000000002', 'find', 'central-asia', 'map', '{398,417,762}', '{795,860}', '{}', 9000, now()),
  -- Cleo: as many first tries as Anna now, but faster. And a slower round that must not show.
  ('10000000-0000-4000-8000-000000000003', 'find', 'central-asia', 'map', '{398,417,762,795}', '{860}', '{}', 15000, now()),
  ('10000000-0000-4000-8000-000000000003', 'find', 'central-asia', 'map', '{398,417,762,795}', '{860}', '{}', 25000, now()),
  -- The fourth player has no name: the best round of all, on no board.
  ('10000000-0000-4000-8000-000000000004', 'find', 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 5000, now()),
  -- Another game, which is another board.
  ('10000000-0000-4000-8000-000000000002', 'nameit', 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 8000, now()),
  -- A third board, for where a week and a month begin: Anna played in their
  -- first second, Ben in the second before.
  ('10000000-0000-4000-8000-000000000001', 'flagpick', 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 8000,
   date_trunc('week', now() at time zone 'utc') at time zone 'utc'),
  ('10000000-0000-4000-8000-000000000002', 'flagpick', 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 7000,
   date_trunc('week', now() at time zone 'utc') at time zone 'utc' - interval '1 second'),
  ('10000000-0000-4000-8000-000000000001', 'flagpick', 'southern-africa', 'map', '{072,748,426,516,710}', '{}', '{}', 8000,
   date_trunc('month', now() at time zone 'utc') at time zone 'utc'),
  ('10000000-0000-4000-8000-000000000002', 'flagpick', 'southern-africa', 'map', '{072,748,426,516,710}', '{}', '{}', 7000,
   date_trunc('month', now() at time zone 'utc') at time zone 'utc' - interval '1 second');

select is(
  (select array_dims(first_ids) || array_dims(later_ids) from public.rounds where game = 'nameit'
     and user_id = '10000000-0000-4000-8000-000000000001'),
  '[1:2][1:2]', 'and kept as plain ones'
);

-- The fourth player has played 199 more rounds in the last minutes: one more is taken, and then no more.
insert into public.rounds (user_id, game, map, scope, first_ids, later_ids, missed_ids, ms, played_at)
select '10000000-0000-4000-8000-000000000004', 'name', 'central-asia', 'training', '{398}', '{}', '{}', 2000, now()
from generate_series(1, 198);

select pg_temp.act_as('10000000-0000-4000-8000-000000000004');
select lives_ok(
  $$ select public.submit_round('name', false, 'central-asia', 'training', '{398}', '{}', '{}', 2000) $$,
  'two hundred rounds in five minutes are possible'
);
select throws_ok(
  $$ select public.submit_round('name', false, 'central-asia', 'training', '{398}', '{}', '{}', 2000) $$,
  '54000', null, 'and one more is too many'
);

-- ---------------------------------------------------------- Leaderboards ---

select pg_temp.act_as(null);

select results_eq(
  $$ select rank, username, first, ms from public.leaderboard('find', false, 'central-asia', 'week') $$,
  $$ values (1::bigint, 'Cleo', 4, 15000), (2::bigint, 'Anna', 4, 20000), (3::bigint, 'Ben', 3, 9000) $$,
  'this week: most first tries, then the fastest, one row a player, named players only'
);
select results_eq(
  $$ select rank, username, first, ms from public.leaderboard('find', false, 'central-asia', 'all') $$,
  $$ values (1::bigint, 'Ben', 5, 30000), (2::bigint, 'Cleo', 4, 15000), (3::bigint, 'Anna', 4, 20000) $$,
  'of all time: an old round counts'
);
select results_eq(
  $$ select username from public.leaderboard('flagpick', false, 'central-asia', 'week') $$,
  $$ values ('Anna') $$,
  'a week begins on Monday at 00:00 UTC'
);
select results_eq(
  $$ select username from public.leaderboard('flagpick', false, 'southern-africa', 'month') $$,
  $$ values ('Anna') $$,
  'a month begins on the 1st at 00:00 UTC'
);
select is(
  (select count(*) from public.leaderboard('find', false, 'central-asia', 'someday')),
  0::bigint, 'a period that does not exist has no board'
);

select pg_temp.act_as('10000000-0000-4000-8000-000000000001');

select results_eq(
  $$ select rank, username, me, players from public.leaderboard('find', false, 'central-asia', 'all', 1) $$,
  $$ values (1::bigint, 'Ben', false, 3::bigint), (3::bigint, 'Anna', true, 3::bigint) $$,
  'below the top, the caller still gets their own row'
);

select pg_temp.act_as_owner();
update public.profiles set hidden = true where username = 'Cleo';
select pg_temp.act_as(null);

select results_eq(
  $$ select rank, username from public.leaderboard('find', false, 'central-asia', 'week') $$,
  $$ values (1::bigint, 'Anna'), (2::bigint, 'Ben') $$,
  'a hidden player is on no board'
);

-- Cleo deletes her account and signs in again with the same Google account:
-- a new user, a new profile, and still off the boards.
select pg_temp.act_as_owner();
select is((select count(*) from public.hidden_accounts), 1::bigint, 'hiding remembers the Google account');
delete from auth.users where id = '10000000-0000-4000-8000-000000000003';
insert into auth.users (id, email) values ('10000000-0000-4000-8000-000000000033', 'cleo-elsewhere@example.test');
insert into auth.identities (provider_id, user_id, identity_data, provider)
values ('google-id-of-cleo', '10000000-0000-4000-8000-000000000033', '{"email":"cleo-elsewhere@example.test"}', 'google');
select pg_temp.act_as('10000000-0000-4000-8000-000000000033');
select is(public.set_username('Cleo'), 'Cleo', 'a hidden player can come back under the same name');
select lives_ok(
  $$ select public.submit_round('find', false, 'central-asia', 'map', '{398,417,762,795,860}', '{}', '{}', 4000) $$,
  'and play'
);
select pg_temp.act_as(null);
select results_eq(
  $$ select rank, username from public.leaderboard('find', false, 'central-asia', 'week') $$,
  $$ values (1::bigint, 'Anna'), (2::bigint, 'Ben') $$,
  'but is still on no board, whatever her address is now'
);

-- Somebody else who got her old address is nobody the site knows.
select pg_temp.act_as_owner();
insert into auth.users (id, email) values ('10000000-0000-4000-8000-000000000006', 'three@example.test');
insert into auth.identities (provider_id, user_id, identity_data, provider)
values ('google-id-of-somebody-else', '10000000-0000-4000-8000-000000000006', '{"email":"three@example.test"}', 'google');
select pg_temp.act_as('10000000-0000-4000-8000-000000000006');
select public.set_username('Fenna');
select pg_temp.act_as_owner();
select is((select hidden from public.profiles where username = 'Fenna'), false, 'an address that passed to somebody else hides nobody');

-- Shown again by the owner, Cleo is back, and would stay so after another return.
update public.profiles set hidden = false where username = 'Cleo';
select is((select count(*) from public.hidden_accounts), 0::bigint, 'a player shown again is no longer remembered as hidden');
select pg_temp.act_as(null);
select is(
  (select username from public.leaderboard('find', false, 'central-asia', 'week') where rank = 1),
  'Cleo', 'and is on the boards again'
);

-- ------------------------------------------------------ History and stats ---

select pg_temp.act_as('10000000-0000-4000-8000-000000000001');

select is(
  (select count(*) from public.rounds),
  6::bigint, 'a player reads their own rounds and nobody else''s'
);
select results_eq(
  $$ select rounds, training, asked, first, best_first, best_ms from public.my_totals() where game = 'find' $$,
  $$ values (1::bigint, 1::bigint, 8::bigint, 6::bigint, 4, 20000) $$,
  'totals count rounds of the map and of training, and name the best'
);

select * from finish();
rollback;
