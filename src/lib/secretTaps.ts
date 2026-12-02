import { router } from 'expo-router';
import { serverReady } from './server';

// Counts quick taps: true on the `count`-th tap when all fell within `withinMs` of the first. Nothing is stored.
export function tapCounter(count: number, withinMs: number) {
  let taps: number[] = [];
  return (now: number) => {
    taps = taps.filter((t) => now - t < withinMs);
    taps.push(now);
    if (taps.length < count) return false;
    taps = [];
    return true;
  };
}

// Three quick taps on the YOUiKI logo, then, within 10 seconds, three quick taps on the orange fish (Check in).
// `fish` returns true when the whole sequence is done. Kept in memory only.
export function helperSequence(withinMs = 1500, armedMs = 10000) {
  const logoTaps = tapCounter(3, withinMs);
  const fishTaps = tapCounter(3, withinMs);
  let armedAt: number | null = null;
  return {
    logo(now: number) {
      if (logoTaps(now)) armedAt = now;
      return false;
    },
    fish(now: number) {
      const done = fishTaps(now);
      if (armedAt === null || now - armedAt > armedMs) return false;
      if (!done) return false;
      armedAt = null;
      return true;
    },
  };
}

// Helper sign-in is hidden from students (2 Dec 2026): three taps on the logo, then three on the orange fish
// on Check in. Only when the helper server is set up. Hiding is not security: helpers still only show in
// Find someone once a verifier approves them on the server.
const sequence = helperSequence();
export const helperLogoTap = () => {
  sequence.logo(Date.now());
};
export const helperFishTap = () => {
  if (sequence.fish(Date.now()) && serverReady()) router.push('/helper');
};
