import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, TurboModuleRegistry, View } from 'react-native';

// The opening fish (LaunchFish.tsx) need Skia's native part; null where it can't run (older builds, Jest).
function loadLaunchFish(): typeof import('./LaunchFish') | null {
  try {
    if (!TurboModuleRegistry.get('RNSkiaModule')) return null;
    return require('./LaunchFish');
  } catch {
    return null;
  }
}

const Launch = loadLaunchFish();

// Plays once each time the app opens, over everything, straight after the splash. Skipped with reduce motion
// or a screen reader on, and where Skia can't run: then the app simply appears, as before. Nothing is stored.
export function LaunchIntro({ onDone }: { onDone: () => void }) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [play, setPlay] = useState<boolean | null>(Launch ? null : false);

  useEffect(() => {
    if (!Launch) return onDone();
    let alive = true;
    Promise.all([AccessibilityInfo.isReduceMotionEnabled(), AccessibilityInfo.isScreenReaderEnabled()])
      .then(([still, reader]) => alive && setPlay(!still && !reader))
      .catch(() => alive && setPlay(false));
    return () => {
      alive = false;
    };
  }, [onDone]);

  useEffect(() => {
    if (play === false) onDone();
  }, [play, onDone]);

  if (play === false || !Launch) return null;
  return (
    <View
      pointerEvents="none" // taps reach the screen underneath (Need help now stays one tap away)
      style={[StyleSheet.absoluteFill, styles.splash]}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {play && size ? (
        <Launch.LaunchFish width={size.width} height={size.height} onDone={onDone} />
      ) : (
        // While checking (a few milliseconds): the splash's own "i", so the hand-over is seamless.
        <View style={styles.i}>
          <View style={styles.dot} />
          <View style={styles.stem} />
        </View>
      )}
    </View>
  );
}

// splash-icon.png is 456 px square, shown 76 dp wide and centred; these are its shapes at that scale.
const S = 76 / 456;
const styles = StyleSheet.create({
  splash: { backgroundColor: '#F4F7FA', alignItems: 'center', justifyContent: 'center' },
  i: { width: 456 * S, height: 456 * S, alignItems: 'center' },
  dot: { marginTop: 17 * S, width: 118 * S, height: 118 * S, borderRadius: 59 * S, backgroundColor: '#FCCC00' },
  stem: { marginTop: 14 * S, width: 100 * S, height: 288 * S, borderRadius: 50 * S, backgroundColor: '#005C5C' },
});
