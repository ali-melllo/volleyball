# Volleyball Crew

A private volleyball community app (installable PWA) built with Next.js 15 (App Router), React 19, strict TypeScript, Tailwind CSS v4, Framer Motion, shadcn/ui (Select), Lucide, next-themes, Poppins and **Supabase** (Auth, Postgres, Realtime). Brand colors come from a Mikasa ball: blue and yellow, on white or black backgrounds.

## 1. Set up Supabase

1. Create a free project at https://supabase.com.
2. **SQL Editor > New query**: paste all of `supabase/schema.sql` and run it. It is safe to re-run. It also creates the sign-up and login functions.
3. **Project Settings > API**: copy the Project URL and the anon public key.
4. Copy `.env.example` to `.env.local` and fill it in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
5. `npm install` then `npm run dev` (http://localhost:3000).
6. To share, deploy (for example on Vercel), add the same two environment variables, and send the link. Everyone creates their own account on the Sign up tab.

If something is misconfigured, a banner explains it.

## 2. Accounts

- Just a **unique username and a password**. No email, no Supabase Auth, no email limits. Usernames are 3 to 20 characters (letters, numbers, underscore, stored lowercase); passwords at least 6.
- Two Postgres functions, `signup_user` and `login_user`, do the work. Passwords are hashed with bcrypt in a private `accounts` table that the browser can never read. Signing up also creates your player automatically.
- Taken usernames and wrong passwords show a clear message on the login form.
- The logged-in user is kept in this browser (`localStorage`), and every route redirects to `/login` when logged out. The header shows your username with a shadcn Select (My crew, Log out).
- Honest security note: this is a lightweight gate for a private friend group. The game tables are open to the public anon key, so someone who has your Supabase URL and key could edit game data through the API. Keep your link private. Real per-user security would need Supabase Auth or a custom JWT.
- There is no password reset. Delete the row in the `accounts` table (and its player) so the person can sign up again.
- Upgrading from the email version: re-run `supabase/schema.sql`, then optionally run the cleanup line at the bottom to remove old players without accounts. Everyone signs up again with a username.

## 3. Features

- **Look and feel:** dark theme by default (switchable), skeleton loading placeholders on every data screen, Mikasa blue and yellow accent colors, light and dark themes, Poppins everywhere, smooth appear-in-view on every section, animated lists (crew and schedule), a playful route progress bar (a bouncing volleyball rolls along it), and a sidebar on desktop.
- **Mobile bottom navigation:** lives in the root layout outside the page shell, with a sliding highlight and animated icons on each navigation.
- **Home:** hero photo, live countdown to the next game that has not started, confirmed count, game type badge, Join next game, top three.
- **Schedule:** seven days, your availability (Available / Maybe / Can't), who has not answered, best-day highlight. **Confirm game** asks for the game type: **3v3, 4v4 or 6v6**. Once confirmed the type is fixed. Only the person who confirmed it can cancel it.
- **Court:** opens for the confirmed game and uses its type. The type buttons are shown but disabled, so nobody can choose or change it. Without a confirmed game the page explains how to create one. Modes: Pick your position, Team formation (picker), random teams, clear, bench, no duplicate players.
- **Live scoreboard:** 3D flip-card digits, 25 points (15 in a deciding set) win by 2, best of 3 or 5, set history, stored globally in one database row and shared live between devices (points are applied atomically inside Postgres), and "Save result" which adds a game and a win or loss to each player on the court.
- **Crew** and **Leaderboard** (wins, games, win rate, MVPs, streak) with empty states.
- **PWA:** web app manifest, 192 and 512 px icons, theme color, Apple touch icon, and a service worker (`public/sw.js`) that caches the app shell and static assets and falls back to the last loaded page when offline. Supabase data always needs a connection.
  - The service worker only registers in production: `npm run build && npm start`.
  - Installing needs HTTPS (any deployment) or localhost. On iPhone: Share > Add to Home Screen. On Android/desktop Chrome: Install app.

## 4. Data model (`supabase/schema.sql`)

| Table | Purpose |
|---|---|
| `players` | One row per user (id = auth user id) with stats |
| `availability` | Day + player + status |
| `games` | Confirmed days with their fixed `format` (3v3, 4v4, 6v6) and creator |
| `court_slots` | Day + slot (`A1`, `B3`, ...) + player, one slot per player per game |
| `live_match` | Live scoreboard state (row `main`) |

There are no custom API routes: the browser uses Supabase's REST API and Realtime, so all devices stay in sync.

## 5. Not built yet
Game list and detail pages, player profile editing, stats charts, MVP voting, achievements, activity feed, photo gallery, challenge generator, drinks wheel, skill-balanced teams, password reset.

## 6. Layout
```
supabase/schema.sql            tables, policies, realtime
src/lib/{supabase,auth,store}  client, auth context, data context and actions
src/lib/formats.ts             3v3 / 4v4 / 6v6 court definitions
src/components/                Shell, BottomNav, NavProgress, UserMenu, Court, AnimatedList, ui/select
src/app/                       /, /login, /schedule, /court, /players, /leaderboard, /scoreboard, manifest.ts
public/{sw.js,icons}           PWA files
```

## Troubleshooting
- `column court_slots.day does not exist`: you have the old court table. Re-run `supabase/schema.sql` once; it migrates the table (saved court positions are cleared).
- Score not syncing or `Could not save the point`: re-run `supabase/schema.sql` so the `live_score` function and policies exist, then reload.
