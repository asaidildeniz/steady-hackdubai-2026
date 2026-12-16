import { helperSequence, tapCounter } from './secretTaps';

describe('tapCounter (three quick taps)', () => {
  it('counts on the third tap within the window', () => {
    const tap = tapCounter(3, 1500);
    expect(tap(0)).toBe(false);
    expect(tap(400)).toBe(false);
    expect(tap(800)).toBe(true);
  });

  it('slow taps start counting again', () => {
    const tap = tapCounter(3, 1500);
    tap(0);
    tap(700);
    expect(tap(2000)).toBe(false);
    expect(tap(2500)).toBe(false);
    expect(tap(2900)).toBe(true);
  });

  it('starts fresh after counting', () => {
    const tap = tapCounter(3, 1500);
    tap(0);
    tap(100);
    expect(tap(200)).toBe(true);
    expect(tap(300)).toBe(false);
  });
});

// Hidden helper sign-in: three taps on the YOUiKI logo, then three taps on the orange fish.
describe('helperSequence', () => {
  const taps3 = (fn: (now: number) => boolean, from: number) => [fn(from), fn(from + 200), fn(from + 400)];

  it('logo three times, then fish three times, opens it', () => {
    const s = helperSequence();
    expect(taps3(s.logo, 0)).toEqual([false, false, false]);
    expect(taps3(s.fish, 2000)).toEqual([false, false, true]);
  });

  it('the logo alone never opens it', () => {
    const s = helperSequence();
    expect([...taps3(s.logo, 0), ...taps3(s.logo, 2000)]).not.toContain(true);
  });

  it('the fish alone never opens it', () => {
    const s = helperSequence();
    expect([...taps3(s.fish, 0), ...taps3(s.fish, 2000)]).not.toContain(true);
  });

  it('fish first, then logo, does not open it', () => {
    const s = helperSequence();
    taps3(s.fish, 0);
    expect(taps3(s.logo, 1000)).not.toContain(true);
  });

  it('two logo taps are not enough', () => {
    const s = helperSequence();
    s.logo(0);
    s.logo(200);
    expect(taps3(s.fish, 1000)).not.toContain(true);
  });

  it('the fish must follow within 10 seconds', () => {
    const s = helperSequence();
    taps3(s.logo, 0);
    expect(taps3(s.fish, 11000)).not.toContain(true);
  });

  it('opens once, then needs the whole sequence again', () => {
    const s = helperSequence();
    taps3(s.logo, 0);
    taps3(s.fish, 1000);
    expect(taps3(s.fish, 3000)).not.toContain(true);
  });
});
