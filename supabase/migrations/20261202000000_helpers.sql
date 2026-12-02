-- Helpers (pastors and counsellors) for matching, with their Calendly connection.
-- Developer's decision (2 Dec 2026): helpers get a login and a server. Students still have no account,
-- and nothing a student types is ever sent. See docs/MATCHING_PLAN.md and supabase/README.md.

-- One row per signed-in helper. A helper fills in their own profile; only a verifier (in the Supabase
-- dashboard, as the service role) can approve them or mark them licensed. Students only ever see approved rows.
create table public.helpers (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  role text not null check (role in ('pastor', 'counsellor')),
  church text not null default '' check (char_length(church) <= 120),
  helps text[] not null default '{}', -- classifier category ids they know well, or 'general'
  also_helps text[] not null default '{}',
  modes text[] not null default '{}' check (modes <@ array['video', 'phone', 'inPerson', 'chat']),
  licensed boolean not null default false, -- set by a verifier only
  approved boolean not null default false, -- set by a verifier only; never shown to students until true
  calendly_connected boolean not null default false, -- set by the server function only
  scheduling_url text, -- their public Calendly booking page, set by the server function only
  created_at timestamptz not null default now()
);

alter table public.helpers enable row level security;

create policy "helpers read their own profile" on public.helpers
  for select to authenticated using (id = auth.uid());
create policy "helpers create their own profile" on public.helpers
  for insert to authenticated with check (id = auth.uid());
create policy "helpers edit their own profile" on public.helpers
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Helpers may only write their own profile fields, never the verifier's or the server's.
revoke insert, update on public.helpers from authenticated, anon;
grant insert (id, name, role, church, helps, also_helps, modes) on public.helpers to authenticated;
grant update (name, role, church, helps, also_helps, modes) on public.helpers to authenticated;
revoke all on public.helpers from anon;

-- Calendly tokens: server functions only (no policies, so no app can read them).
create table public.calendly_tokens (
  helper_id uuid primary key references public.helpers (id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  user_uri text not null,
  event_type_uri text -- the event type whose free times are offered (the first active one)
);
alter table public.calendly_tokens enable row level security;
revoke all on public.calendly_tokens from anon, authenticated;

-- OAuth "state" while a helper is on Calendly's sign-in page (PKCE verifier kept here, never in the app).
create table public.calendly_oauth_states (
  state text primary key,
  helper_id uuid not null references public.helpers (id) on delete cascade,
  verifier text not null,
  created_at timestamptz not null default now()
);
alter table public.calendly_oauth_states enable row level security;
revoke all on public.calendly_oauth_states from anon, authenticated;
