// A signed-in helper asks to connect Calendly. Returns Calendly's sign-in address for the in-app browser.
// The PKCE verifier stays here on the server, linked to a one-time "state".
import { createClient } from 'npm:@supabase/supabase-js@2';
import { admin, AUTH, challengeFor, cors, env, json, randomString, SCOPES } from '../_shared/calendly.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  // Who is asking: the helper's own sign-in, checked by Supabase.
  const asHelper = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false },
  });
  const { data } = await asHelper.auth.getUser();
  if (!data.user) return json({ error: 'not signed in' }, 401);

  const db = admin();
  const { data: helper } = await db.from('helpers').select('id').eq('id', data.user.id).maybeSingle();
  if (!helper) return json({ error: 'fill in your profile first' }, 400);

  const state = randomString(24);
  const verifier = randomString(48);
  await db.from('calendly_oauth_states').delete().eq('helper_id', helper.id); // one attempt at a time
  const { error } = await db.from('calendly_oauth_states').insert({ state, helper_id: helper.id, verifier });
  if (error) return json({ error: 'could not start' }, 500);

  const url = new URL(`${AUTH}/oauth/authorize`);
  url.searchParams.set('client_id', env('CALENDLY_CLIENT_ID'));
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', env('CALENDLY_REDIRECT_URI'));
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('code_challenge', await challengeFor(verifier));
  url.searchParams.set('state', state);
  // Read-only, and only what Steady uses: the helper's booking page and their event types' free times.
  url.searchParams.set('scope', SCOPES);
  return json({ url: url.toString() });
});
