// The helper server (Supabase). Developer's decision, 2 Dec 2026: pastors and counsellors sign in and connect
// Calendly; students still have no account and send nothing. Off unless EXPO_PUBLIC_SUPABASE_URL and
// EXPO_PUBLIC_SUPABASE_ANON_KEY are set (the anon key is public by design; Calendly secrets live only on the server).
import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Contact } from '@/content/types';
import type { Mode } from '@/lib/helperMatch';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const serverReady = () => !!url && !!anonKey;

let client: SupabaseClient | null = null;
// The sign-in lives in memory only: nothing is written to the phone (steady.welcomeSeen stays the only stored value).
export function supabase() {
  if (!serverReady()) throw new Error('server not set up');
  client ??= createClient(url!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return client;
}

// Where the sign-in email's link sends the helper: back into the app's helper screen (allowed in Supabase's
// redirect list, supabase/config.jsonc).
export const HELPER_LINK = 'steady://helper';

// The sign-in email's link opens the app with the sign-in in its #fragment. Returns 'signed-in', 'failed' (the
// link carried an error, e.g. it expired), or 'none' (any other link, such as Calendly's return).
export async function signInFromLink(link: string | null | undefined): Promise<'signed-in' | 'failed' | 'none'> {
  const hash = link?.split('#')[1];
  if (!hash || !serverReady()) return 'none';
  const params = new URLSearchParams(hash);
  if (params.get('error') || params.get('error_description')) return 'failed';
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (!access_token || !refresh_token) return 'none';
  const { error } = await supabase().auth.setSession({ access_token, refresh_token });
  return error ? 'failed' : 'signed-in';
}

type ServerHelper = {
  id: string;
  name: string;
  role: 'pastor' | 'counsellor';
  church: string;
  helps: string[];
  alsoHelps: string[];
  modes: Mode[];
  licensed: boolean;
  schedulingUrl: string | null;
  times: { start: string; url: string }[];
};

// A helper from the server, shaped like the app's contacts, plus each free time's Calendly booking page.
export type LiveHelper = Contact & { bookAt: Record<string, string> };

// Approved helpers and their Calendly free times. A plain read: the request carries nothing about the student.
export async function liveHelpers(): Promise<LiveHelper[]> {
  const res = await fetch(`${url}/functions/v1/helpers-available`, {
    headers: { apikey: anonKey!, Authorization: `Bearer ${anonKey}` },
  });
  if (!res.ok) throw new Error(`helpers-available ${res.status}`);
  const { helpers } = (await res.json()) as { helpers: ServerHelper[] };
  return helpers.map((h) => ({
    id: h.id,
    name: h.name,
    role: h.role,
    church: h.church,
    canHelpWith: '',
    cannotHelpWith: '',
    phone: '',
    verified: false,
    match: {
      approved: true, // the server only returns approved helpers
      licensed: h.licensed,
      helps: h.helps,
      alsoHelps: h.alsoHelps,
      modes: h.modes,
      hours: [],
      freeTimes: h.times.map((t) => t.start),
      weeklyCap: 1, // Calendly already hides booked times, so no extra cap here
      bookedThisWeek: 0,
    },
    bookAt: Object.fromEntries(h.times.map((t) => [new Date(t.start).getTime(), t.url])),
  }));
}
