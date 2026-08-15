# 4 AM Empire

Prompt for Antigravity: "4 AM Empire" Streak Website

Build a single-page website (Next.js + TypeScript + Tailwind CSS + Supabase) called 4 AM Empire. Its only purpose is to help me wake up between 3:00 AM and 5:00 AM every day and track that streak — with my data synced across my laptop and my phone.

Backend: keep it minimal

Use Supabase for auth and storage ONLY. No cron jobs, no scheduled functions, no push notifications, no server-side logic of any kind.

Auth: a single method — email + password (or magic link, whichever is faster to set up). No Google/GitHub OAuth, no multi-provider complexity. I'm the only user.

One table, streak_data, one row per user:

create table streak_data (
  user_id uuid references auth.users primary key,
  current_streak int default 0,
  longest_streak int default 0,
  total_check_ins int default 0,
  history jsonb default '[]', -- [{ date: "YYYY-MM-DD", status: "checked" | "missed" }]
  last_evaluated_date date
);


Enable Row Level Security so each user can only read/write their own row.

On login, fetch this row into app state. On every check-in or streak evaluation, write the updated row back to Supabase (simple upsert, no realtime subscriptions needed).

Streak evaluation logic (runs client-side, on page load, on any device)

Run a checkAndUpdateStreak() function after fetching the user's row:

Get today's date (local device time) as YYYY-MM-DD.

If last_evaluated_date is today, do nothing (already evaluated).

If last_evaluated_date is before today AND there's no "checked" entry in history for last_evaluated_date, AND current local time is past 5:00 AM relative to that missed day → push {date: last_evaluated_date, status: "missed"} to history, set current_streak = 0.

Update last_evaluated_date to today after evaluating any backlog days.

Write the updated row back to Supabase.

This makes the streak "break" the next time I open the site (on ANY device) after missing the window — no server needed, since Supabase gives cross-device sync just by both devices reading/writing the same row.

Hero section

Big bold heading: 🚀 Unstoppable Mode: Activated.

Subtext: Every sunrise you conquer rewrites your future.

Huge current streak counter: 🔥 {currentStreak} Days with an animated number roll-up on load.

Live countdown

Heading: Time Left Until 31 December 2026

Format: Days : Hours : Minutes : Seconds, updating every second via setInterval, animated digit transitions (flip or fade on change).

GitHub-style contribution calendar

Render a grid of small squares, one per day of the current year, grouped by month labels across the top and weekday labels on the left — visually identical to GitHub's contribution graph.

Color logic:

Day has status: "checked" in history → green (use 2-3 shades of green based on nothing fancy, just make checked days a solid bright green #22C55E)

Day has status: "missed" → red

Future days (after today) → dark/neutral, non-interactive

Today → same color as its status, plus a glowing ring/border

Hover any past/today square → glassmorphism tooltip showing the date in small text (e.g. 12 Jul 2026) and status (✅ Checked In / ❌ Missed / ⭕ Future if somehow future).

Check-in button

Big glowing button: ✅ I WOKE UP AT 4 AM

Enabled ONLY when local device time is between 03:00:00 and 04:59:59.

Outside that window: button is greyed out, disabled, text changes to Check-in Closed.

On click (while enabled):

Add {date: today, status: "checked"} to history (or update if already exists)

current_streak += 1; if current_streak > longest_streak, update longest_streak

total_check_ins += 1

Play a confetti burst animation (canvas-confetti library) + a brief scale/glow pulse on the streak counter

Immediately upsert the updated row to Supabase so the other device sees it next time it's opened

Daily motivational message

Maintain an array of at least 100 motivational one-to-two-line messages (bold, big text) in the style below. Pick the message using dayOfYear % messages.length so it's the same all day and automatically rotates at midnight/3AM without needing a timer.

Display inside a large glass card, bold serif-adjacent or clean sans headline treatment.

Seed examples (generate more in this exact tone — short, punchy, 1-2 lines, second person, disciplined/confident):

Unstoppable Mode: Activated.

Momentum is your superpower. Keep building.

Consistency looks good on you. Keep going!

You showed up today—that's what winners do.

One day at a time, you're building an empire.

You're not just keeping a streak—you're rewriting your limits.

Small daily wins lead to massive results. You're on fire!

The hardest part is staying consistent, and you're crushing it.

Every single day you check in, you level up.

Discipline over motivation. You proved it again today!

Congratulations! You are officially on the winning track.

Look at that momentum! Don't look back now.

Milestone unlocked: Dedication at its finest.

Streak secured. Future self says thank you!

Another day conquered. The habit is forming!

Streak-broken state

When checkAndUpdateStreak() detects a miss, show a brief full-screen or modal moment on next load:

💔 Streak Broken

"Success belongs to those who show up."

Then reset into the normal dashboard with currentStreak: 0 reflected everywhere.

Visual design

Dark background #09090B, glassmorphism cards, neon green #22C55E / emerald accents, white text, rounded corners, soft glow shadows.

Animated background: subtle particle field or drifting soft glowing circles + a faint aurora gradient — keep it lightweight (CSS/Canvas, not heavy WebGL) so it doesn't feel sluggish on a phone at 3 AM.

Smooth transitions and hover states throughout (Framer Motion is fine to use).

Fully responsive: this needs to look great on a phone, since that's what I'll be checking in on at 4 AM.

Explicitly out of scope for this build

No push notifications, no PWA/offline mode, no scheduled/cron functions, no multi-provider OAuth. Auth and data storage are Supabase-only, kept to exactly the one table above — nothing fancier.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1ed3bd88-b0dc-4917-b3a6-e786215afc75).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
