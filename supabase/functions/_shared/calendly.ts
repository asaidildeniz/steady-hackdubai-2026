// Shared by the Calendly server functions. Runs on Supabase (Deno), never in the app.
// Secrets (set with `supabase secrets set`): CALENDLY_CLIENT_ID, CALENDLY_CLIENT_SECRET, CALENDLY_REDIRECT_URI.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';

export const env = (name: string) => {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`missing secret ${name}`);
  return v;
};

// Service role: can read the token tables, which no app can.
export const admin = () =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

export const AUTH = 'https://auth.calendly.com';
export const API = 'https://api.calendly.com';
// The OAuth app's scopes (set the same two when creating the app at calendly.com/app/developer).
export const SCOPES = 'users:read event_types:read';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export const randomString = (n = 48) => b64url(crypto.getRandomValues(new Uint8Array(n)));

// PKCE: Calendly requires an S256 code challenge on every authorization request.
export async function challengeFor(verifier: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return b64url(new Uint8Array(digest));
}

type TokenResponse = { access_token: string; refresh_token: string; expires_in: number; owner: string };

export async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  // Server apps authenticate with the client ID and secret as HTTP Basic auth (Calendly's current rule).
  const basic = btoa(`${env('CALENDLY_CLIENT_ID')}:${env('CALENDLY_CLIENT_SECRET')}`);
  const res = await fetch(`${AUTH}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basic}` },
    body: new URLSearchParams({ client_id: env('CALENDLY_CLIENT_ID'), ...body }),
  });
  if (!res.ok) throw new Error(`Calendly token request failed: ${res.status}`);
  return await res.json();
}

export async function calendlyGet(token: string, path: string, params: Record<string, string> = {}) {
  const url = new URL(path.startsWith('http') ? path : `${API}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Calendly ${url.pathname} failed: ${res.status}`);
  return await res.json();
}

type TokenRow = {
  helper_id: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  user_uri: string;
  event_type_uri: string | null;
};

// A fresh access token for a helper, refreshing (and saving) it when it is about to expire.
export async function freshToken(db: ReturnType<typeof admin>, row: TokenRow) {
  if (new Date(row.expires_at).getTime() - Date.now() > 60_000) return row.access_token;
  const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: row.refresh_token });
  await db
    .from('calendly_tokens')
    .update({
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(),
    })
    .eq('helper_id', row.helper_id);
  return t.access_token;
}
