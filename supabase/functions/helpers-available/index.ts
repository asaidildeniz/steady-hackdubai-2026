// What students see: approved helpers with Calendly connected, and their free times for the next 7 days.
// Public and read-only. The student's app sends nothing here, not even the topic: matching runs on the phone.
// Deploy with --no-verify-jwt (students have no account).
import { admin, calendlyGet, cors, freshToken, json } from '../_shared/calendly.ts';

const DAYS = 7; // Calendly allows a limited range per request; a week is what the matcher looks at first

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const db = admin();
  const { data: helpers, error } = await db
    .from('helpers')
    .select('id, name, role, church, helps, also_helps, modes, licensed, scheduling_url, calendly_tokens(*)')
    .eq('approved', true) // the verification gate: never shown before a verifier approves them
    .eq('calendly_connected', true);
  if (error) return json({ error: 'could not load helpers' }, 500);

  const start = new Date(Date.now() + 5 * 60_000);
  const end = new Date(start.getTime() + DAYS * 86_400_000);
  const people = await Promise.all(
    (helpers ?? []).map(async (h) => {
      const row = Array.isArray(h.calendly_tokens) ? h.calendly_tokens[0] : h.calendly_tokens;
      let times: { start: string; url: string }[] = [];
      if (row?.event_type_uri) {
        try {
          const token = await freshToken(db, row);
          const r = await calendlyGet(token, '/event_type_available_times', {
            event_type: row.event_type_uri,
            start_time: start.toISOString(),
            end_time: end.toISOString(),
          });
          times = (r.collection ?? [])
            .filter((t: { status: string }) => t.status === 'available')
            .map((t: { start_time: string; scheduling_url: string }) => ({
              start: t.start_time,
              url: t.scheduling_url,
            }));
        } catch (e) {
          console.error(`availability for ${h.id}`, e); // one helper's calendly trouble never hides the others
        }
      }
      return {
        id: h.id,
        name: h.name,
        role: h.role,
        church: h.church,
        helps: h.helps,
        alsoHelps: h.also_helps,
        modes: h.modes,
        licensed: h.licensed,
        schedulingUrl: h.scheduling_url,
        times,
      };
    }),
  );
  return json({ helpers: people });
});
