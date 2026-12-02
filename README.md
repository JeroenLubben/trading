# Trading Log

A personal, mobile-friendly trading journal: log each trade in a few taps, then
review win rate, P&L trend, and R-multiple distribution to spot patterns.

- **Frontend**: React + Vite + TypeScript, deployed as a static site to GitHub Pages.
- **Data**: [Supabase](https://supabase.com) (Postgres) — every trade row is
  scoped to your user with row-level security (RLS), so even though the app's
  public "anon" key ships in the browser bundle, Postgres itself refuses to
  return or accept rows that aren't yours.
- **Auth**: Google sign-in via Supabase Auth.

## 1. Create the Supabase project

1. Create a free project at [supabase.com](https://supabase.com). (I'm not
   certain what the current free-tier limits are — check their pricing page,
   but a personal log of a trade or two a day is a tiny amount of data.)
2. In the SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql) to
   create the `trades` table and its RLS policies.
3. Under **Authentication → Sign In / Providers → Google**, enable the Google
   provider. You'll need a Google OAuth client ID/secret from the
   [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   (OAuth consent screen + "Web application" credentials). Supabase's Google
   provider setup page shows you exactly which redirect URI to add to the
   Google client.
4. Under **Authentication → URL Configuration**, add your GitHub Pages URL
   (e.g. `https://<your-username>.github.io/trading/`) as a **Redirect URL**,
   and set it as the **Site URL**. Add `http://localhost:5173` too, for local dev.
5. Under **Project Settings → API**, copy the **Project URL** and **anon public**
   key — you'll need both below.

## 2. Local development

```bash
cp .env.example .env.local
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
npm install
npm run dev
```

## 3. Deploy to GitHub Pages

The included workflow (`.github/workflows/deploy.yml`) builds and deploys on
every push to `main`.

1. In the GitHub repo, go to **Settings → Pages** and set **Source** to
   **GitHub Actions**.
2. Go to **Settings → Secrets and variables → Actions** and add two repository
   secrets: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (same values as
   `.env.local`).
3. Push to `main` — the app will build and deploy to
   `https://<your-username>.github.io/trading/`.

If you rename the repository, update the `base` path in `vite.config.ts` to match.

## Notes on the data model

Each trade stores: date, time, symbol, direction (long/short), position size,
entry/exit price, stop loss, take profit, risk amount ($), realized P&L ($),
tap-to-select tags, and an optional free-text note. R-multiple (P&L ÷ risk)
is computed in the app, not stored, so it's always consistent with whatever
you edit. Trades can be edited or deleted after logging (tap the pencil/× on
a trade card).

Tags are grouped into four fixed categories (mistakes/lessons, setup/
strategy, mindset/emotion, market conditions) but the tags themselves are
entirely user-managed — add/remove them from the "Manage tags" screen (gear
icon in the header), no code changes needed.

A **Live / Training** toggle in the header switches which trades the Log and
Analytics tabs show. Training trades (`is_training = true`) use the same
fields, tags, and math as live trades — they're meant for practice reps (e.g.
logging trades you took during a chart-replay practice session) so you can
build pattern-recognition data without needing a lot of live trades. The two
are kept strictly separate: editing a trade never changes its live/training
status, only how it was created does.

This is intentionally a small, personal-scope v1 — no shared/multi-user
features, no broker integration, no in-app chart replay (practice happens in
whatever charting tool you already use; this just logs/tags the result).
Easy things to add later: CSV export, tag-based analytics breakdowns,
live-vs-training comparison views.

## Updating an already-deployed database

Run these once in the SQL Editor for each change made after your first
`schema.sql` run:

```sql
-- fees field removed
alter table trades drop column if exists fees;

-- tags and notes
alter table trades add column if not exists tags text[] not null default '{}';
alter table trades add column if not exists note text;

create table if not exists tag_options (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('mistake', 'setup', 'mindset', 'market')),
  label text not null,
  created_at timestamptz not null default now()
);
create index if not exists tag_options_user_id_category_idx on tag_options (user_id, category);
alter table tag_options enable row level security;
create policy "Users can view their own tag options" on tag_options for select using (auth.uid() = user_id);
create policy "Users can insert their own tag options" on tag_options for insert with check (auth.uid() = user_id);
create policy "Users can delete their own tag options" on tag_options for delete using (auth.uid() = user_id);

-- training mode (practice trades, kept separate from live stats)
alter table trades add column if not exists is_training boolean not null default false;
```
