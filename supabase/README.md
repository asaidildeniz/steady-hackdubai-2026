# Helper server: Supabase and Calendly

Pastors and counsellors sign in with an email code, fill in a profile and connect Calendly.
Students have no account. Find someone reads the approved helpers' free times, matches them on the
phone, and opens the helper's Calendly page to book.

Until the two `EXPO_PUBLIC_SUPABASE_*` values are set, the app hides the helper sign-in link and
uses the example helpers only.

## What lives where

| Part | File | What it does |
|---|---|---|
| Tables and access rules | `migrations/20261202000000_helpers.sql` | `helpers` (each helper edits only their own profile; only a verifier can set `approved` or `licensed`), plus Calendly tokens and sign-in states, which only the server functions can read |
| Start Calendly sign-in | `functions/calendly-start` | Needs the helper to be signed in. Returns Calendly's sign-in address (with PKCE). |
| Finish Calendly sign-in | `functions/calendly-callback` | Calendly redirects here. It stores the tokens on the server, then sends the helper back to `steady://helper`. |
| Free times for students | `functions/helpers-available` | Public and read-only. Lists approved helpers who have connected Calendly, with their free times for the next 7 days. |
| App side | `src/lib/server.ts`, `app/helper.tsx`, `app/find-helper.tsx` | The only app code that uses the network (`privacy.test.ts` checks this) |

## One-time setup (needs your own accounts)

**Done on 2 Dec 2026:** project `youiki` (ref `ohnahmfnerpaftchftrb`, region ap-south-1) is created and linked, steps 1–3, 6 and 7 are done. Still to do: step 4 (Calendly app) and step 5 (its secrets).

1. **Supabase project.** Create one at supabase.com. In *Project Settings → API*, copy the project URL and the anon (publishable) key.
2. **Sign-in email.** `supabase/config.jsonc` (push with `supabase config push`) allows `steady://helper` as a redirect and sets 6-digit codes. Helpers tap the link in Supabase's standard email on their phone, which opens the app and signs them in. Free projects can't change the email wording; with a paid plan or your own SMTP you can add `{{ .Token }}` to the *Magic Link* and *Confirm signup* templates, and the app's code box then works too.
3. **Tables.** Paste the migration into the *SQL Editor* and run it, or run `supabase db push` with the Supabase CLI.
4. **Calendly app.** In Calendly, open *Profile menu → Developer* (calendly.com/app/developer) and create an OAuth app:
   - environment: *Sandbox* to try it, *Production* for real use;
   - redirect URI: `https://<project-ref>.supabase.co/functions/v1/calendly-callback`;
   - scopes: `users:read` and `event_types:read` only.

   Copy its client ID and client secret.
5. **Secrets.** These stay on the server and never go in the app:
   ```bash
   supabase secrets set CALENDLY_CLIENT_ID=... CALENDLY_CLIENT_SECRET=... CALENDLY_REDIRECT_URI=https://<project-ref>.supabase.co/functions/v1/calendly-callback
   ```
6. **Functions.**
   ```bash
   supabase functions deploy calendly-start
   supabase functions deploy calendly-callback --no-verify-jwt
   supabase functions deploy helpers-available --no-verify-jwt
   ```
7. **App.** Add these to `.env.local` (never committed), then rebuild:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   ```
8. **Approving a helper (the verification gate).** After a helper signs up, a verifier opens *Table Editor → helpers* and sets `approved = true`. They also set `licensed = true` for licensed counsellors, who are the only helpers shown to students the classifier marks as "at the limit". Students never see a helper until `approved` is true.

## Privacy

- **What students send:** a read of the helper list, with nothing about the student. No topic, no feeling, nothing typed. Matching happens on the phone. Booking happens on Calendly's own page, and Steady never sees what the student enters there.
- **What the server keeps:** each helper's profile and their Calendly tokens.
- **Calendly access:** Steady reads only event types and free times, never event details.
- **On the phone:** the helper's sign-in is kept in memory only, so `steady.welcomeSeen` stays the only value stored.
- **Sign-off still needed:** the team lead, the content reviewer and a privacy check (`docs/MATCHING_PLAN.md`, section 1).
