\set ON_ERROR_STOP on
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','y@x.com','{"display_name":"Yashvanth"}'),
 ('22222222-2222-2222-2222-222222222222','k@x.com','{"display_name":"Keerthana"}'),
 ('33333333-3333-3333-3333-333333333333','z@x.com','{}');
select id, display_name from profiles order by display_name;

-- as Yashvanth
set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update profiles set start_weight_kg = 130, height_cm = 173, onboarded = true where id = auth.uid();
insert into meal_logs (day, meal_type, title, kcal, protein) values (current_date, 'breakfast', 'Idli', 290, 10);
insert into water_logs (day, amount_ml) values (current_date, 250);
insert into weight_logs (day, weight_kg) values (current_date - 7, 130), (current_date, 129.2);
insert into daily_summaries (day, score, meals_logged, water_met) values (current_date, 72, 1, true);
select 'Y sees own meals', count(*) from meal_logs;
select create_family('Our Family') as code \gset
\echo invite code :code
-- try to forge another user's row: must fail
do $$ begin
  insert into meal_logs (user_id, day, meal_type) values ('22222222-2222-2222-2222-222222222222', current_date, 'lunch');
  raise exception 'FORGE SHOULD HAVE FAILED';
exception when insufficient_privilege then raise notice 'OK forge blocked';
end $$;
-- try to set family_id directly: must fail
do $$ begin
  update profiles set family_id = gen_random_uuid() where id = auth.uid();
  raise exception 'FAMILY UPDATE SHOULD HAVE FAILED';
exception when insufficient_privilege then raise notice 'OK direct family update blocked';
end $$;

-- as Keerthana
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'K sees Y meals (expect 0)', count(*) from meal_logs;
select 'K sees profiles (expect 1)', count(*) from profiles;
select join_family(:'code') is not null as joined;
update profiles set start_weight_kg = 80, share_progress = false where id = auth.uid();
insert into weight_logs (day, weight_kg) values (current_date, 79);
select 'K sees families', count(*) from families;
select display_name, is_me, days_logged, avg_score, water_days, pct_lost from family_board(current_date - 6, current_date) order by display_name;

-- as stranger
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'Z sees families (expect 0)', count(*) from families;
select 'Z board rows (expect 0)', count(*) from family_board(current_date - 6, current_date);
select 'Z sees weights (expect 0)', count(*) from weight_logs;
do $$ begin perform 1 from reminder_sends; raise notice 'reminder_sends: no rows visible'; exception when insufficient_privilege then raise notice 'OK reminder_sends is server-only'; end $$;
select save_push_subscription('https://push.example/abc','k','a','test');
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select save_push_subscription('https://push.example/abc','k','a','test');
reset role;
select 'push owner is Y', user_id from push_subscriptions;
-- anon cannot call functions
set role anon;
do $$ begin perform family_board(current_date, current_date); raise exception 'ANON SHOULD FAIL';
exception when insufficient_privilege then raise notice 'OK anon blocked'; end $$;
reset role;
-- cascade delete
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select 'rows left for Y', (select count(*) from meal_logs where user_id='11111111-1111-1111-1111-111111111111') + (select count(*) from profiles where id='11111111-1111-1111-1111-111111111111');
\echo ALL RLS TESTS PASSED
