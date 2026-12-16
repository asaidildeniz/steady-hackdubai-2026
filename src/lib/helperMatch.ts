// Matching a student with a pastor or counsellor: Abel's plan (docs/MATCHING_PLAN.md, section 6), on the phone.
// Filter first (yes/no, safe), then score only the people who passed. One pure function, so it is easy to test.
//
// Demo version: the helpers and their office hours come from content.json, and free time is office hours only
// (no calendar, no server). In the real version a server runs this same function with each helper's calendar
// free/busy time, and nothing the student typed is ever part of the request: only the category id.

export type Mode = 'video' | 'phone' | 'inPerson' | 'chat';

export type HelperProfile = {
  approved: boolean; // a verifier checked them (the plan's verification gate); never shown until true
  licensed?: boolean; // licensed counsellor: the only people allowed for the heavy tier
  helps: string[]; // classifier category ids they know well, or 'general' for general support
  alsoHelps?: string[]; // categories they can help with
  modes: Mode[];
  hours: { days: number[]; from: string; to: string }[]; // office hours on the phone's clock; days Mon = 1 … Sun = 7
  weeklyCap: number;
  bookedThisWeek: number;
  reliability?: number; // share of requests confirmed in time; new helpers start at 0.8
  freeTimes?: string[]; // ISO start times from their Calendly; when given, used instead of office hours
};

export type Helper = { id: string; name: string; role: 'pastor' | 'counsellor'; match?: HelperProfile };

export type MatchRequest = {
  category: string; // a classifier category id
  role: 'pastor' | 'counsellor' | 'either';
  mode: Mode | 'any';
  heavy: boolean; // the classifier's "at the limit" tier
};

export type MatchConfig = {
  weights: { soonness: number; expertise: number; preference: number; fairness: number; reliability: number };
  windowHours: number; // how far ahead to look first (a week)
  widerWindowHours: number; // when nobody is free in that time
  slotMinutes: number;
  minNoticeHours: number;
  show: number; // how many people to offer (3)
  slotsEach: number; // free times shown for each (3)
};

// fit: 1 knows it well, 0.6 can help, 0.4 general support only (the card says which).
export type Match<H extends Helper = Helper> = { helper: H; slots: Date[]; score: number; fit: number };

// Never matched: a crisis goes straight to Need help now, before anything here.
const NEVER = ['suicidal', 'none'];

// The next free slots: office hours, starting on the hour or half hour, at least minNotice ahead, inside the window.
function freeSlots(p: HelperProfile, now: Date, cfg: MatchConfig, windowHours: number, max: number): Date[] {
  const slots: Date[] = [];
  const earliest = now.getTime() + cfg.minNoticeHours * 3600_000;
  const latest = now.getTime() + windowHours * 3600_000;
  if (p.freeTimes) {
    return p.freeTimes
      .map((t) => new Date(t))
      .filter((d) => d.getTime() >= earliest && d.getTime() <= latest)
      .sort((a, b) => a.getTime() - b.getTime())
      .slice(0, max);
  }
  const minutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + (m || 0);
  };
  for (let d = 0; d * 24 <= windowHours + 24 && slots.length < max; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
    const weekday = day.getDay() === 0 ? 7 : day.getDay();
    const starts = p.hours
      .filter((h) => h.days.includes(weekday))
      .flatMap((h) => {
        const out: number[] = [];
        for (let m = Math.ceil(minutes(h.from) / 30) * 30; m + cfg.slotMinutes <= minutes(h.to); m += 30) out.push(m);
        return out;
      })
      .sort((a, b) => a - b);
    for (const m of [...new Set(starts)]) {
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(m / 60), m % 60);
      if (at.getTime() >= earliest && at.getTime() <= latest) slots.push(at);
      if (slots.length >= max) break;
    }
  }
  return slots;
}

// How well what they help with fits: known well 1, can help 0.6, general support 0.4, otherwise not shown.
function fit(p: HelperProfile, req: MatchRequest): number {
  if (p.helps.includes(req.category)) return 1;
  if (p.alsoHelps?.includes(req.category)) return 0.6;
  if (!req.heavy && p.helps.includes('general')) return 0.4;
  return 0;
}

function run<H extends Helper>(req: MatchRequest, helpers: H[], now: Date, cfg: MatchConfig, windowHours: number) {
  const w = cfg.weights;
  const passed: Match<H>[] = [];
  for (const helper of helpers) {
    const p = helper.match;
    if (!p || p.approved !== true) continue; // F1: verified only
    if (req.heavy && !(helper.role === 'counsellor' && p.licensed === true)) continue; // F2: heavy tier
    if (!req.heavy && req.role !== 'either' && helper.role !== req.role) continue; // F3: their choice of role
    const expertise = fit(p, req); // F4
    if (!expertise) continue;
    if (req.mode !== 'any' && !p.modes.includes(req.mode)) continue; // F5
    if (p.bookedThisWeek >= p.weeklyCap) continue; // F10
    const slots = freeSlots(p, now, cfg, windowHours, cfg.slotsEach);
    if (!slots.length) continue; // F9: free time in the window
    const hours = (slots[0].getTime() - now.getTime()) / 3600_000;
    const soonness = Math.min(1, Math.max(0, 1 - hours / windowHours));
    const fairness = 1 - p.bookedThisWeek / p.weeklyCap;
    const score =
      w.soonness * soonness +
      w.expertise * expertise +
      w.preference * 1 + // the hard filters already honour every choice the demo asks about
      w.fairness * fairness +
      w.reliability * (p.reliability ?? 0.8);
    passed.push({ helper, slots, score, fit: expertise });
  }
  // Highest score first; ties: earliest slot, then fewest sessions this week, then id. Same inputs, same order.
  return passed
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.slots[0].getTime() - b.slots[0].getTime() ||
        a.helper.match!.bookedThisWeek - b.helper.match!.bookedThisWeek ||
        (a.helper.id < b.helper.id ? -1 : a.helper.id > b.helper.id ? 1 : 0),
    )
    .slice(0, cfg.show);
}

// widened: nobody was free in the first window, so these are from the wider one (the screen says so).
// Safety (heavy tier) and verification are never relaxed.
export function matchHelpers<H extends Helper>(
  req: MatchRequest,
  helpers: H[],
  now: Date,
  cfg: MatchConfig,
): { people: Match<H>[]; widened: boolean } {
  if (NEVER.includes(req.category)) return { people: [], widened: false };
  const people = run(req, helpers, now, cfg, cfg.windowHours);
  if (people.length) return { people, widened: false };
  return { people: run(req, helpers, now, cfg, cfg.widerWindowHours), widened: true };
}
