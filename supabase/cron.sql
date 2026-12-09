-- FitFam AI – run the reminder sender every 5 minutes from Supabase (free, no extra service).
-- 1. Dashboard → Database → Extensions: enable "pg_cron" and "pg_net".
-- 2. Replace YOUR-APP-URL and YOUR-CRON-SECRET below, then run this in the SQL editor.
select cron.schedule(
  'fitfam-reminders',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR-APP-URL/api/cron/reminders',
    headers := jsonb_build_object('Authorization', 'Bearer YOUR-CRON-SECRET', 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $$
);
-- To stop:  select cron.unschedule('fitfam-reminders');
-- To check: select * from cron.job_run_details order by start_time desc limit 10;
