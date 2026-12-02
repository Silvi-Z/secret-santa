# Secret Santa 🎁 — team wishlists

A small private site where colleagues share Christmas wishlists, so whoever drew their name (on paper) knows what to give.

There is **no online draw**. The site never stores or reveals who drew whom.

## How it works

1. **The organizer adds participants** on the hidden admin page at `/admin`. Each person gets a PIN.
2. **The organizer sends each person a ready-made message** with their personal link and PIN. The link already has their name selected, so they only type the PIN.
3. **Participants write their wishes and a personal note.** Everyone can browse the other wishlists.

People can't sign themselves up.

### Santa ↔ grandchild chat

On someone's wishlist page, a signed-in participant can write the first message to its owner as their **anonymous Secret Santa**. That person becomes their "grandchild".

- **A Santa writes to only one person.** After the first message, the Santa can't write to anyone else. The database enforces this.
- Once a chat exists, a **Messages** link (`/chat`) appears in the header with an unread badge. On that page, each person sees two chats: **My Santa** and **My grandchild**.
- Only the two people in a chat can read it. The grandchild never sees who their Santa is. If more than one person writes to them, the chats are shown as "Santa 1", "Santa 2"…
- Open chats refresh every few seconds.

## Try it without a database (demo mode)

Set `VITE_DEMO=true` in `.env` and run `npm run dev`. The site fills with fake colleagues and stores everything in your browser.

- Every participant's PIN is `1234`.
- The admin page is at `/admin`, and the admin password is `admin`.
- The green bar at the top has a button that resets the fake data.

## Real setup (about 5 minutes)

1. **Create a Supabase project** at <https://supabase.com> (the free tier is enough).
2. **Create the database:** in the Supabase dashboard, open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. You can safely run it again later, for example after updating the app.
3. **Set your admin password** in the SQL Editor:
   ```sql
   insert into public.app_admin (id, password_hash)
   values (1, extensions.crypt('choose-a-strong-password', extensions.gen_salt('bf', 10)))
   on conflict (id) do update
     set password_hash = excluded.password_hash, failed_attempts = 0, locked_until = null;
   ```
   Run the same statement again to change the password.
4. **Configure the app:** copy `.env.example` to `.env` and set:
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, from **Project Settings → API**. Use the **anon / publishable** key. **Never use the secret (`sb_secret_…`) or service-role key**, because every `VITE_` value ends up in the browser.
   - `VITE_DEMO=false`
   - `VITE_EVENT_DATE` (optional) shows a countdown on the homepage.
5. **Run it:** `npm install`, then `npm run dev`. Open `/admin` and add your team.

## Admin page (`/admin`)

The page isn't linked from the site. Open it directly and sign in with the admin password.

- **Add a participant:** enter a name and keep or change the random PIN. You then get a message to copy and send to them.
- **New PIN:** use this if someone forgot their PIN. It creates a new PIN, signs them out on every device and gives you a new message to send. PINs are stored hashed, so you can't look up an old PIN later.
- **Delete:** removes the person and their whole wishlist.

Participants can change their own name, photo, note and gifts after signing in.

## Security

- **Writes:** all changes go through database functions that check either the participant's session (from their PIN) or the admin's session (from the admin password). The database blocks direct writes to the tables.
- **Passwords:** PINs and the admin password are stored as bcrypt hashes. The tables holding them can't be read through the public API.
- **Lockout:** after 5 wrong PINs, that participant is locked out for 10 minutes. After 5 wrong admin passwords, the admin page is locked for 15 minutes.
- **Visibility:** anyone with the site's address can see names, notes and gift ideas, so share the address only inside the team.
- **Chat:** messages live in tables the public API can't read. They are returned only to the Santa and the grandchild of that thread, after checking their session, and nothing sent to the grandchild contains the Santa's identity.

## Deploy on Vercel (from GitHub)

1. On <https://vercel.com/new>, import the GitHub repository. Vercel detects Vite automatically: the build command is `npm run build` and the output folder is `dist`.
2. Before clicking **Deploy**, open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://<your-project>.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | the **publishable** (`sb_publishable_…`) or legacy **anon** key, never `sb_secret_…` |
   | `VITE_DEMO` | `false` |
   | `VITE_EVENT_DATE` | `2026-12-21T18:00:00+04:00` (optional) |

3. Click **Deploy**. Every `git push` to `main` redeploys automatically.

`VITE_*` values are built into the site, so after changing one in Vercel you need to redeploy: **Deployments → ⋯ → Redeploy**.
`vercel.json` already sends every path to `index.html`, so links like `/w/…`, `/me` and `/admin` work.

Other static hosts work too: run `npm run build`, upload `dist/` and set the same variables. `public/_redirects` handles routing on Netlify.

## Start fresh next year

```sql
truncate participants cascade;
```

## Project structure

```
supabase/schema.sql        tables, row-level security, RPC functions (participants, chat, admin)
src/lib/                   API (Supabase + demo), session, validation, animation helpers
src/components/            layout, cards, modals, decorations, garland, snowfall
src/pages/                 Home, Participants, My Wishlist, View Wishlist, Admin
```
