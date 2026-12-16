import { type Helper, type MatchConfig, matchHelpers, type MatchRequest } from './helperMatch';

// Abel's matching plan (docs/MATCHING_PLAN.md, section 6): filter, then score. These are the places a mistake hurts.

// Wednesday 2 Dec 2026, 10:00 on the phone's clock. Mon = 1 … Sun = 7.
const now = new Date(2026, 11, 2, 10, 0);

const config: MatchConfig = {
  weights: { soonness: 0.4, expertise: 0.3, preference: 0.15, fairness: 0.1, reliability: 0.05 },
  windowHours: 168,
  widerWindowHours: 336,
  slotMinutes: 45,
  minNoticeHours: 2,
  show: 3,
  slotsEach: 3,
};

const helper = (id: string, extra: Partial<Helper['match']> & { role?: Helper['role'] } = {}): Helper => {
  const { role = 'counsellor', ...match } = extra;
  return {
    id,
    name: id,
    role,
    match: {
      approved: true,
      licensed: role === 'counsellor',
      helps: ['anxious'],
      modes: ['video', 'chat'],
      hours: [{ days: [1, 2, 3, 4, 5], from: '16:00', to: '20:00' }],
      weeklyCap: 10,
      bookedThisWeek: 0,
      ...match,
    },
  };
};

const ask = (extra: Partial<MatchRequest> = {}): MatchRequest => ({
  category: 'anxious',
  role: 'either',
  mode: 'any',
  heavy: false,
  ...extra,
});

const ids = (r: ReturnType<typeof matchHelpers>) => r.people.map((p) => p.helper.id);

describe('who can never be shown', () => {
  test('a helper not approved by a verifier is never returned', () => {
    expect(ids(matchHelpers(ask(), [helper('a', { approved: false }), helper('b')], now, config))).toEqual(['b']);
  });

  test('a contact with no matching profile (not signed up for matching) is never returned', () => {
    const plain = { id: 'p', name: 'p', role: 'pastor' as const };
    expect(ids(matchHelpers(ask(), [plain, helper('b')], now, config))).toEqual(['b']);
  });

  test('the heavy tier returns only licensed counsellors, never pastors', () => {
    const people = [
      helper('pastor', { role: 'pastor', licensed: false }),
      helper('unlicensed', { licensed: false }),
      helper('licensed'),
    ];
    expect(ids(matchHelpers(ask({ heavy: true }), people, now, config))).toEqual(['licensed']);
    // Even when the student asked for a pastor.
    expect(ids(matchHelpers(ask({ heavy: true, role: 'pastor' }), people, now, config))).toEqual(['licensed']);
  });

  test('a crisis never reaches matching', () => {
    expect(matchHelpers(ask({ category: 'suicidal' }), [helper('a')], now, config).people).toEqual([]);
  });

  test('a helper with no free time in the window is never returned', () => {
    const noHours = helper('none', { hours: [] });
    expect(ids(matchHelpers(ask(), [noHours, helper('b')], now, config))).toEqual(['b']);
  });

  test('a helper at their weekly limit is not returned', () => {
    expect(ids(matchHelpers(ask(), [helper('full', { bookedThisWeek: 10 }), helper('b')], now, config))).toEqual(['b']);
  });
});

describe('the student’s choices are respected', () => {
  test('pastor or counsellor', () => {
    const people = [helper('c'), helper('p', { role: 'pastor', licensed: false })];
    expect(ids(matchHelpers(ask({ role: 'pastor' }), people, now, config))).toEqual(['p']);
    expect(ids(matchHelpers(ask({ role: 'counsellor' }), people, now, config))).toEqual(['c']);
  });

  test('how to meet', () => {
    const people = [helper('video'), helper('phone', { modes: ['phone'] })];
    expect(ids(matchHelpers(ask({ mode: 'phone' }), people, now, config))).toEqual(['phone']);
  });

  test('what it is about: someone who opted out of it is not shown; "general support" covers ordinary topics', () => {
    const people = [helper('grief', { helps: ['grief'] }), helper('general', { helps: ['general'] })];
    expect(ids(matchHelpers(ask({ category: 'anxious' }), people, now, config))).toEqual(['general']);
  });

  test('general support does not cover the heavy tier', () => {
    const people = [helper('general', { helps: ['general'] }), helper('anx')];
    expect(ids(matchHelpers(ask({ heavy: true }), people, now, config))).toEqual(['anx']);
  });
});

describe('free times', () => {
  test('slots fall inside office hours, at least two hours ahead, on the hour or half hour', () => {
    const [p] = matchHelpers(ask(), [helper('a')], now, config).people;
    expect(p.slots).toHaveLength(3);
    for (const s of p.slots) {
      expect(s.getTime() - now.getTime()).toBeGreaterThanOrEqual(2 * 3600_000);
      expect([0, 30]).toContain(s.getMinutes());
      expect(s.getHours()).toBeGreaterThanOrEqual(16);
      expect(s.getHours() * 60 + s.getMinutes() + 45).toBeLessThanOrEqual(20 * 60);
    }
    expect(p.slots[0]).toEqual(new Date(2026, 11, 2, 16, 0)); // today, 16:00
  });

  test('nobody free this week: the window widens, and says so', () => {
    // Free only on Sundays, from next week: Wed 2 Dec + 168 h ends Wed 9 Dec, Sunday 13 Dec is in the wider window.
    const later = helper('later', { hours: [{ days: [7], from: '10:00', to: '12:00' }], bookedThisWeek: 0 });
    const r = matchHelpers(ask(), [later], new Date(2026, 11, 7, 10, 0), config); // Monday 7 Dec
    expect(ids(r)).toEqual(['later']);
    expect(r.widened).toBe(false);
    const r2 = matchHelpers(ask(), [helper('x', { hours: [{ days: [7], from: '10:00', to: '12:00' }] })], now, {
      ...config,
      windowHours: 24,
    });
    expect(r2.widened).toBe(true);
    expect(ids(r2)).toEqual(['x']);
  });
});

describe('free times from Calendly', () => {
  test('a helper with Calendly times is offered those times, not office hours', () => {
    const t1 = new Date(2026, 11, 2, 11, 0); // too soon: under two hours away
    const t2 = new Date(2026, 11, 3, 9, 15);
    const t3 = new Date(2026, 11, 4, 14, 0);
    const p = helper('cal', { hours: [], freeTimes: [t3, t1, t2].map((d) => d.toISOString()) });
    const [m] = matchHelpers(ask(), [p], now, config).people;
    expect(m.slots).toEqual([t2, t3]);
  });

  test('Calendly times past the window are not offered', () => {
    const far = new Date(2026, 11, 30, 10, 0).toISOString();
    expect(matchHelpers(ask(), [helper('cal', { hours: [], freeTimes: [far] })], now, config).people).toEqual([]);
  });
});

describe('order', () => {
  test('sooner and better-fitting helpers come first; at most three are shown', () => {
    const people = [
      helper('tomorrow', { hours: [{ days: [4], from: '16:00', to: '20:00' }] }),
      helper('today'),
      helper('secondary', { helps: ['down'], alsoHelps: ['anxious'] }),
      helper('general', { helps: ['general'] }),
    ];
    const r = matchHelpers(ask(), people, now, config);
    expect(ids(r)).toHaveLength(3);
    expect(ids(r)[0]).toBe('today');
    expect(ids(r)).not.toContain('general'); // same time as the others but the weakest fit
  });

  test('the busiest helper does not get everyone', () => {
    const people = [helper('busy', { bookedThisWeek: 9 }), helper('quiet', { bookedThisWeek: 0 })];
    expect(ids(matchHelpers(ask(), people, now, config))).toEqual(['quiet', 'busy']);
  });

  test('same inputs always give the same order, ties included', () => {
    const people = ['c', 'a', 'b'].map((id) => helper(id));
    const first = ids(matchHelpers(ask(), people, now, config));
    expect(first).toEqual(['a', 'b', 'c']);
    expect(ids(matchHelpers(ask(), [...people].reverse(), now, config))).toEqual(first);
  });
});
