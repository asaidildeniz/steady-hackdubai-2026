// The student side of the helper server: reading helpers must carry nothing about the student.
const URL_ = 'https://example.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_URL = URL_;
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'public-anon-key';

jest.mock('react-native-url-polyfill/auto', () => ({}));
jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { liveHelpers } = require('./server') as typeof import('./server');

test('reading helpers is a plain GET to one fixed address: no body, no query, no topic', async () => {
  const fetchMock = jest.fn(async () => ({
    ok: true,
    json: async () => ({
      helpers: [
        {
          id: 'h1',
          name: 'A',
          role: 'pastor',
          church: '',
          helps: ['faith'],
          alsoHelps: [],
          modes: ['chat'],
          licensed: false,
          schedulingUrl: 'https://calendly.com/a',
          times: [{ start: '2026-12-03T10:00:00Z', url: 'https://calendly.com/a/x' }],
        },
      ],
    }),
  }));
  global.fetch = fetchMock as unknown as typeof fetch;
  const people = await liveHelpers();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [address, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(address).toBe(`${URL_}/functions/v1/helpers-available`);
  expect(init.method ?? 'GET').toBe('GET');
  expect(init.body).toBeUndefined();
  // What comes back is matched on the phone, approved only, with each time's Calendly page.
  expect(people[0].match?.approved).toBe(true);
  expect(people[0].match?.freeTimes).toEqual(['2026-12-03T10:00:00Z']);
  expect(people[0].bookAt[new Date('2026-12-03T10:00:00Z').getTime()]).toBe('https://calendly.com/a/x');
});

// The sign-in email's link: only a link carrying a sign-in signs anyone in.
test('a sign-in link signs the helper in; other links do nothing; a broken link says so', async () => {
  const setSession = jest.fn(async () => ({ error: null }));
  const { createClient } = jest.requireMock('@supabase/supabase-js') as { createClient: jest.Mock };
  createClient.mockReturnValue({ auth: { setSession } });
  const { signInFromLink } = require('./server') as typeof import('./server');

  expect(await signInFromLink(null)).toBe('none');
  expect(await signInFromLink('steady://helper?calendly=connected')).toBe('none');
  expect(await signInFromLink('steady://helper#error=access_denied&error_description=Email+link+is+invalid')).toBe(
    'failed',
  );
  expect(setSession).not.toHaveBeenCalled();
  expect(await signInFromLink('steady://helper#access_token=a1&refresh_token=r1&type=magiclink')).toBe('signed-in');
  expect(setSession).toHaveBeenCalledWith({ access_token: 'a1', refresh_token: 'r1' });
});
