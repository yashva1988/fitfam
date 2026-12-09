-- FitFam AI – explicit table privileges.
-- Newer Supabase projects no longer grant table access to the API roles automatically,
-- which shows up in the app as "permission denied for table profiles".
-- Row Level Security still restricts every row to its owner; these grants only open the door.

grant usage on schema public to anon, authenticated, service_role;

-- profiles: read own row; update only the safe columns (family_id stays function-only)
grant select on public.profiles to authenticated;
grant update (display_name, sex, age, height_cm, start_weight_kg, target_weight_kg, activity_level,
  diet_type, medical_conditions, medications, allergies, restrictions, wake_time, sleep_time,
  meal_times, exercise_prefs, pace, calorie_target_override, water_target_ml, pantry, timezone,
  share_progress, onboarded) on public.profiles to authenticated;

grant select on public.families to authenticated;

grant select, insert, update, delete on
  public.meal_logs, public.water_logs, public.weight_logs, public.activity_logs, public.meal_plans,
  public.daily_summaries, public.challenge_completions, public.badges, public.custom_foods,
  public.reminders, public.push_subscriptions
  to authenticated;

grant select, insert on public.ai_usage to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- server-side jobs (reminders, account deletion)
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
