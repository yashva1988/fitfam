# FitFam AI 🍃 – South Indian nutrition coach for the family

FitFam AI is an installable web app (a PWA) for Yashvanth, Keerthana and anyone they invite. It covers:

- personalised South Indian meal plans
- calorie tracking from a photo ("Snap Your Meal") or by searching the food list
- water, weight and activity tracking
- meal, water, exercise and weigh-in reminders
- streaks, badges and family challenges

It runs on iPhone (added to the Home Screen), Android and desktop browsers.

> FitFam gives general nutrition guidance and **estimates**. It is not medical advice. At a BMI of 35 or more, or with conditions such as diabetes, heart or kidney disease, the app asks the user to lose weight under a doctor's supervision.

---

## 1. Try it in 1 minute (demo mode, no accounts)

```bash
npm install
npm run dev          # open http://localhost:3000
```

If no Supabase keys are set, the app runs in **demo mode**. Any email signs you in, and data stays in that browser only. You can use every feature except cloud sync, push notifications while the app is closed, family invites and AI photo recognition. For AI in local demo, set `GEMINI_API_KEY` in `.env.local`.

## 2. Architecture

```
iPhone / Android / Desktop  ── PWA (Next.js 16 + React 19 + Tailwind 4 + Recharts)
        │   service worker: offline shell + Web Push
        │
        ├── Supabase (free tier)
        │     • Auth (email + password)
        │     • Postgres with Row Level Security – each user sees only their own rows
        │     • pg_cron + pg_net → calls /api/cron/reminders every 5 min
        │
        └── Next.js API routes (Vercel, server-only secrets)
              • /api/analyze-meal  photo → Gemini/Claude vision → mapped to food DB → ranges
              • /api/coach         optional AI tips for "What can I eat?"
              • /api/cron/reminders Web Push sender (VAPID), de-duplicated per slot
              • /api/account/delete full account deletion (cascades all rows)
              • /api/status        which optional features are configured
```

Key design decisions:

| Area | Approach |
|---|---|
| Calories | Mifflin–St Jeor BMR × activity factor. Deficit of 300/500/750 kcal, **capped at 25% of TDEE**, floor of 1500 kcal for men and 1200 for women. Pregnancy and underweight get no deficit. |
| BMI | Asia-Pacific / ICMR cut-offs for Indians: healthy under 23, overweight 23–24.9, obese 25 or more. |
| Protein | 1.2 g/kg of *adjusted* body weight. With kidney disease it is 0.8 g/kg and the user is told to follow their nephrologist. |
| Water | About 30 ml/kg adjusted weight, kept between 2 and 3.5 L. The app never pushes more, and warns users with heart or kidney conditions. |
| Meal plans | Rule-based engine over 50+ traditional templates (idli-sambar, ragi dosa, millet meals, meen kuzhambu…). Each template's carb base is scaled in household steps (whole idlis, ¼ cups of rice). It respects veg/egg/non-veg, allergies, pantry, diabetes, recent meals and variety, gives 2 alternatives per meal and adds a protein top-up when needed. It works offline with no AI cost. |
| Food DB | 137 Tamil Nadu / South Indian foods with English and Tamil names plus aliases, separating raw from cooked. Values approximate IFCT 2017 (ICMR-NIN) and standard recipes. Users can add custom foods. |
| Photo AI | The model must map items to the food database. Nutrition is then **recomputed from the database**, so the model's numbers aren't trusted. Each item gets a confidence score and a ±15–50% range. The user confirms or edits before saving. Photos are resized on the phone and never stored. |
| Safety | Supervision banner, warnings for diabetes medicines, rapid-loss detection (more than about 1%/week, which is not celebrated) and no-shame messages. |
| Privacy | RLS on every table. Family members see only scores and opt-in % lost, never weights or meals. Users can export their data as JSON or delete their account. |

### Database (supabase/migrations/0001_init.sql)
Tables: `profiles`, `families`, `meal_logs` (items JSONB), `water_logs`, `weight_logs`, `activity_logs`, `meal_plans`, `daily_summaries`, `challenge_completions`, `badges`, `custom_foods`, `reminders`, `reminder_sends`, `push_subscriptions`, `ai_usage`. Security-definer functions: `create_family`, `join_family`, `leave_family`, `family_board`, `save_push_subscription`.

## 3. Deploy for real (about 30 minutes, ₹0/month)

### a) Supabase (database + login), free
1. Create a project at https://supabase.com and pick the **Mumbai (ap-south-1)** region.
2. Open **SQL Editor**, paste all of `supabase/migrations/0001_init.sql` and click **Run**. Then do the same with `supabase/migrations/0002_grants.sql`.
3. Go to **Authentication → URL Configuration** and set Site URL to your app URL (after step c).
   *Optional:* under Authentication → Providers → Email, turn off "Confirm email" so the two of you can sign up instantly.
4. Go to **Project Settings → API** and copy the `Project URL`, the `anon` key and the `service_role` key.

### b) AI key (photo recognition), free tier available
- **Google Gemini (recommended, free tier):** get a key at https://aistudio.google.com/apikey and set `AI_PROVIDER=gemini` and `GEMINI_API_KEY`. The default model is `gemini-3.5-flash`. Change it with `GEMINI_MODEL`, for example `gemini-3.5-flash-lite` for higher free limits. On the free tier, Google may use your prompts to improve its products. Use a paid key if that matters to you.
- **Anthropic Claude (paid, low cost):** set `AI_PROVIDER=anthropic`, `ANTHROPIC_API_KEY` and optionally `ANTHROPIC_MODEL`.
- `AI_DAILY_LIMIT` (default 40) caps calls per user per day.
- Without any key, the app still works. Food is added by search.

### c) Vercel (hosting), free Hobby plan
1. Push this folder to a GitHub repo, then go to https://vercel.com, choose **New Project** and import the repo.
2. Add the environment variables from `.env.example`. Run `npm run vapid` locally to generate the VAPID keys and `CRON_SECRET`.
3. Deploy, then put the resulting URL into Supabase's Site URL.

### d) Reminders while the app is closed
Pick **one** scheduler that calls `/api/cron/reminders` every 5 minutes:
- **Supabase pg_cron (recommended):** enable the `pg_cron` and `pg_net` extensions, edit the URL and secret in `supabase/cron.sql`, and run it.
- **GitHub Actions:** `.github/workflows/reminders.yml`. Add the repo secrets `APP_URL` and `CRON_SECRET`.

(Vercel's own cron on the free plan runs only once a day, which is too slow for meal reminders.)

### Costs
Supabase Free, Vercel Hobby and the Gemini free tier cost **₹0** for a family. Supabase pauses free projects after a week with no activity. Using the app daily keeps it awake, or you can upgrade to Pro. Backups: use **Profile → Export all my data**, or for full-database backups run `pg_dump "<connection string>" > backup.sql` (Supabase Free has no automatic point-in-time restore).

## 4. Install on iPhone & notifications

1. Open the app URL in **Safari**, tap **Share** and then **Add to Home Screen**.
2. Open **FitFam AI** from the Home Screen icon, then go to **Profile → Turn on notifications** and tap **Allow**.

iOS requirements:
- Web push needs **iOS/iPadOS 16.4 or later** and only works for apps **added to the Home Screen**, not Safari tabs.
- Permission must be requested by a tap, which the button does.
- Notifications can be managed in iPhone **Settings → Notifications → FitFam AI**.
- Focus modes can silence them.

**In-app fallback:** whenever the app is open, due reminders also show as a banner, and the Home screen lists upcoming reminders.

Android/Chrome: menu ⋮ → Install app. Desktop: install icon in the address bar.

## 5. Tests

```bash
npm test                      # 40 unit tests: targets, safety, planner, food DB, AI post-processing, scores, reminders
npm run build                 # type-check + production build
npm start & node scripts/e2e.mjs   # 12-step iPhone-viewport walkthrough (Playwright, demo mode, AI mocked)
# RLS/security tests against a real Postgres 16:
#   psql -f supabase/tests/supabase_shim.sql -f supabase/migrations/0001_init.sql -f supabase/tests/rls_test.sql
```

## 6. Project map

```
src/lib/nutrition.ts      BMI, BMR/TDEE, targets, safety rules, activity METs
src/lib/foods.ts          South Indian food database + bilingual search
src/lib/planner.ts        meal templates, day plans, alternatives, "What can I eat?"
src/lib/gamification.ts   challenges, score, streaks, badges, weekly changes, pace check
src/lib/reminders.ts      default schedule, time-zone aware due slots, messages
src/lib/analysis.ts       vision prompt + safe post-processing of AI output
src/lib/repo.ts           data layer: Supabase (RLS) or local demo
src/app/(app)/*           Home · Diet Plan · Snap Meal · Progress · Profile · Water
src/app/api/*             server routes (AI, cron push, account delete)
supabase/                 schema, cron, RLS tests
public/sw.js              service worker (offline + push)
```
