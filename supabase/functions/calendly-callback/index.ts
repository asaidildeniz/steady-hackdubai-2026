// Calendly sends the helper back here after they allow access (CALENDLY_REDIRECT_URI points at this function).
// Exchanges the code for tokens, keeps them on the server, and sends the helper back into the app.
// Deploy with --no-verify-jwt: Calendly's redirect carries no Supabase sign-in; the one-time state proves who it is.
import { admin, calendlyGet, tokenRequest } from '../_shared/calendly.ts';

const back = (result: 'connected' | 'failed') =>
  new Response(null, { status: 302, headers: { Location: `steady://helper?calendly=${result}` } });

Deno.serve(async (req) => {
  const params = new URL(req.url).searchParams;
  const code = params.get('code');
  const state = params.get('state');
  if (!code || !state) return back('failed');

  const db = admin();
  const { data: pending } = await db.from('calendly_oauth_states').select('*').eq('state', state).maybeSingle();
  await db.from('calendly_oauth_states').delete().eq('state', state); // one use only
  if (!pending || Date.now() - new Date(pending.created_at).getTime() > 10 * 60_000) return back('failed');

  try {
    const t = await tokenRequest({
      grant_type: 'authorization_code',
      code,
      redirect_uri: Deno.env.get('CALENDLY_REDIRECT_URI') ?? '',
      code_verifier: pending.verifier,
    });
    // Their booking page, and the first active event type: its free times are what students see.
    const me = await calendlyGet(t.access_token, t.owner);
    const types = await calendlyGet(t.access_token, '/event_types', { user: t.owner, active: 'true', count: '20' });
    const eventType = (types.collection ?? []).find((e: { active: boolean }) => e.active);

    await db.from('calendly_tokens').upsert({
      helper_id: pending.helper_id,
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(),
      user_uri: t.owner,
      event_type_uri: eventType?.uri ?? null,
    });
    await db
      .from('helpers')
      .update({
        calendly_connected: true,
        scheduling_url: eventType?.scheduling_url ?? me.resource?.scheduling_url ?? null,
      })
      .eq('id', pending.helper_id);
    return back('connected');
  } catch (e) {
    console.error(e);
    return back('failed');
  }
});
