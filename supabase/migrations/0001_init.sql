-- FitFam AI – initial schema
-- Run in Supabase SQL editor (or `supabase db push`). Safe to run once on a fresh project.
-- Every user table is protected by Row Level Security: a user can only read/write their own rows.

-- ───────────────────────── Families (for family challenges) ─────────────────────────
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  invite_code text not null unique,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Profiles ─────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Friend',
  sex text check (sex in ('male', 'female')),
  age int check (age between 18 and 100),
  height_cm numeric(5,1) check (height_cm between 120 and 230),
  start_weight_kg numeric(5,1) check (start_weight_kg between 30 and 300),
  target_weight_kg numeric(5,1) check (target_weight_kg between 30 and 300),
  activity_level text not null default 'sedentary'
    check (activity_level in ('sedentary', 'light', 'moderate', 'active')),
  diet_type text not null default 'nonveg' check (diet_type in ('veg', 'egg', 'nonveg')),
  medical_conditions text[] not null default '{}',
  medications text,
  allergies text[] not null default '{}',
  restrictions text,
  wake_time time not null default '06:30',
  sleep_time time not null default '22:30',
  meal_times jsonb not null default
    '{"breakfast":"08:00","mid_morning":"11:00","lunch":"13:30","evening_snack":"17:00","dinner":"20:30"}',
  exercise_prefs text[] not null default '{}',
  pace text not null default 'steady' check (pace in ('gentle', 'steady', 'active')),
  calorie_target_override int check (calorie_target_override between 1000 and 4500),
  water_target_ml int check (water_target_ml between 1000 and 5000),
  pantry text[] not null default '{}',
  timezone text not null default 'Asia/Kolkata',
  family_id uuid references public.families (id) on delete set null,
  share_progress boolean not null default true,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Logs ─────────────────────────
create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  meal_type text not null check (meal_type in ('breakfast','mid_morning','lunch','evening_snack','dinner')),
  logged_at timestamptz not null default now(),
  source text not null default 'manual' check (source in ('photo','manual','plan','suggestion')),
  title text,
  items jsonb not null default '[]',
  kcal numeric(7,1) not null default 0,
  protein numeric(6,1) not null default 0,
  carbs numeric(6,1) not null default 0,
  fat numeric(6,1) not null default 0,
  fibre numeric(6,1) not null default 0,
  kcal_low numeric(7,1),
  kcal_high numeric(7,1),
  confidence text check (confidence in ('high','medium','low')),
  notes text
);
create index if not exists meal_logs_user_day on public.meal_logs (user_id, day);

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  amount_ml int not null check (amount_ml between 10 and 3000),
  logged_at timestamptz not null default now()
);
create index if not exists water_logs_user_day on public.water_logs (user_id, day);

create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  weight_kg numeric(5,1) not null check (weight_kg between 25 and 400),
  note text,
  unique (user_id, day)
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  kind text not null,
  minutes int not null default 0 check (minutes between 0 and 600),
  steps int check (steps between 0 and 100000),
  kcal_burned int,
  logged_at timestamptz not null default now()
);
create index if not exists activity_logs_user_day on public.activity_logs (user_id, day);

create table if not exists public.meal_plans (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  plan jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table if not exists public.daily_summaries (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  score int not null default 0 check (score between 0 and 100),
  kcal int not null default 0,
  protein int not null default 0,
  water_ml int not null default 0,
  activity_min int not null default 0,
  meals_logged int not null default 0,
  water_met boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table if not exists public.challenge_completions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  challenge_key text not null,
  primary key (user_id, day, challenge_key)
);

create table if not exists public.badges (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  badge_key text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_key)
);

create table if not exists public.custom_foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  serving_label text not null,
  serving_g numeric(6,1),
  kcal numeric(6,1) not null check (kcal >= 0),
  protein numeric(5,1) not null default 0,
  carbs numeric(5,1) not null default 0,
  fat numeric(5,1) not null default 0,
  fibre numeric(5,1) not null default 0,
  state text not null default 'cooked' check (state in ('raw','cooked')),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Reminders & push ─────────────────────────
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('breakfast','mid_morning','lunch','evening_snack','dinner','water','exercise','weigh_in')),
  label text not null,
  time time not null,
  end_time time,                 -- water: last reminder of the day
  interval_min int check (interval_min between 30 and 480),  -- water: repeat interval
  days smallint[] not null default '{0,1,2,3,4,5,6}',          -- 0 = Sunday
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists reminders_enabled on public.reminders (enabled) where enabled;

-- Server-only bookkeeping so each reminder slot is pushed once.
create table if not exists public.reminder_sends (
  reminder_id uuid not null references public.reminders (id) on delete cascade,
  slot_key text not null,
  sent_at timestamptz not null default now(),
  primary key (reminder_id, slot_key)
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_time on public.ai_usage (user_id, created_at);

-- ───────────────────────── Triggers ─────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ───────────────────────── Row Level Security ─────────────────────────
alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.meal_logs enable row level security;
alter table public.water_logs enable row level security;
alter table public.weight_logs enable row level security;
alter table public.activity_logs enable row level security;
alter table public.meal_plans enable row level security;
alter table public.daily_summaries enable row level security;
alter table public.challenge_completions enable row level security;
alter table public.badges enable row level security;
alter table public.custom_foods enable row level security;
alter table public.reminders enable row level security;
alter table public.reminder_sends enable row level security;   -- no policies: service role only
alter table public.push_subscriptions enable row level security;
alter table public.ai_usage enable row level security;

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- family_id can only be changed through the join/leave functions below
revoke update on public.profiles from authenticated, anon;
grant update (display_name, sex, age, height_cm, start_weight_kg, target_weight_kg, activity_level,
  diet_type, medical_conditions, medications, allergies, restrictions, wake_time, sleep_time,
  meal_times, exercise_prefs, pace, calorie_target_override, water_target_ml, pantry, timezone,
  share_progress, onboarded) on public.profiles to authenticated;

drop policy if exists "family visible to members" on public.families;
create policy "family visible to members" on public.families for select to authenticated
  using (id = (select family_id from public.profiles where id = (select auth.uid())));

do $$
declare t text;
begin
  foreach t in array array['meal_logs','water_logs','weight_logs','activity_logs','meal_plans',
    'daily_summaries','challenge_completions','badges','custom_foods','reminders','push_subscriptions']
  loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated
      using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

drop policy if exists "own usage read" on public.ai_usage;
create policy "own usage read" on public.ai_usage for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "own usage insert" on public.ai_usage;
create policy "own usage insert" on public.ai_usage for insert to authenticated
  with check (user_id = (select auth.uid()));

-- ───────────────────────── Functions (security definer, caller-scoped) ─────────────────────────
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_ua text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  -- a device can only belong to one signed-in user at a time
  delete from public.push_subscriptions where endpoint = p_endpoint;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_ua, 300));
end $$;

create or replace function public.create_family(p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare v_code text; v_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  loop
    v_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from public.families where invite_code = v_code);
  end loop;
  insert into public.families (name, invite_code, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'Our Family'), v_code, auth.uid())
  returning id into v_id;
  update public.profiles set family_id = v_id where id = auth.uid();
  return v_code;
end $$;

create or replace function public.join_family(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_count int;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into v_id from public.families where invite_code = upper(trim(p_code));
  if v_id is null then raise exception 'Invite code not found'; end if;
  select count(*) into v_count from public.profiles where family_id = v_id;
  if v_count >= 8 then raise exception 'Family is full'; end if;
  update public.profiles set family_id = v_id where id = auth.uid();
  return v_id;
end $$;

create or replace function public.leave_family()
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select family_id into v_id from public.profiles where id = auth.uid();
  update public.profiles set family_id = null where id = auth.uid();
  if v_id is not null and not exists (select 1 from public.profiles where family_id = v_id) then
    delete from public.families where id = v_id;
  end if;
end $$;

-- Only aggregate, privacy-friendly numbers are shared with family members.
-- Raw weights are never exposed; % lost is shown only if the member opted in (share_progress).
create or replace function public.family_board(p_from date, p_to date)
returns table (user_id uuid, display_name text, is_me boolean, days_logged int, avg_score int,
               water_days int, active_minutes int, pct_lost numeric)
language sql security definer set search_path = public stable as $$
  with me as (select family_id from public.profiles where id = auth.uid())
  select p.id,
         p.display_name,
         p.id = auth.uid(),
         count(ds.day) filter (where ds.meals_logged > 0)::int,
         coalesce(round(avg(ds.score)), 0)::int,
         count(ds.day) filter (where ds.water_met)::int,
         coalesce(sum(ds.activity_min), 0)::int,
         case when p.share_progress or p.id = auth.uid() then
           round(((p.start_weight_kg - (select w.weight_kg from public.weight_logs w
                    where w.user_id = p.id order by w.day desc limit 1)) / nullif(p.start_weight_kg, 0) * 100)::numeric, 1)
         end
  from public.profiles p
  join me on p.family_id = me.family_id
  left join public.daily_summaries ds on ds.user_id = p.id and ds.day between p_from and p_to
  where me.family_id is not null
  group by p.id;
$$;

revoke all on function public.save_push_subscription(text,text,text,text) from public, anon;
revoke all on function public.create_family(text) from public, anon;
revoke all on function public.join_family(text) from public, anon;
revoke all on function public.leave_family() from public, anon;
revoke all on function public.family_board(date,date) from public, anon;
grant execute on function public.save_push_subscription(text,text,text,text) to authenticated;
grant execute on function public.create_family(text) to authenticated;
grant execute on function public.join_family(text) to authenticated;
grant execute on function public.leave_family() to authenticated;
grant execute on function public.family_board(date,date) to authenticated;
