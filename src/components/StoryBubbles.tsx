import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { content, type StorySpeaker } from '@/content/types';
import { colors, fonts, radius, space, type } from '@/theme';

// Maya and Pip, bundled so they show offline. Drawn pictures, not real people.
const faces: Record<StorySpeaker, number> = {
  companion: require('../../assets/images/characters/companion-face.webp'),
  pip: require('../../assets/images/characters/pip-face.webp'),
};
const figures: Record<StorySpeaker, number> = {
  companion: require('../../assets/images/characters/companion.webp'),
  pip: require('../../assets/images/characters/pip.webp'),
};

// Abel's pacing: the first line after 150 ms, each next one after 700 ms plus 32 ms a letter (at most 2.4 s).
export function lineDelays(say: [StorySpeaker, string][]): { delays: number[]; done: number } {
  let at = 150;
  const delays = say.map(([, t]) => {
    const d = at;
    at += 700 + Math.min(t.length * 32, 2400);
    return d;
  });
  return { delays, done: say.length ? at : 0 }; // the buttons wait until the last line has had its time, as Abel's do
}

// A soft fade, or nothing at all when motion is reduced or a screen reader is on.
export function FadeIn({ instant, children }: { instant: boolean; children: ReactNode }) {
  const opacity = useRef(new Animated.Value(instant ? 1 : 0)).current;
  useEffect(() => {
    if (instant) return;
    const a = Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [instant, opacity]);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

type Props = {
  say: [StorySpeaker, string][];
  scene?: boolean; // the full figures above the bubbles instead of faces
  instant: boolean; // every line at once
  onDone: () => void; // the last line is showing
};

// One step's lines, one after another. Remount it (key) for each step to restart the pacing.
export function StoryBubbles({ say, scene, instant, onDone }: Props) {
  const [shown, setShown] = useState(instant ? say.length : 0);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (instant) {
      setShown(say.length);
      done.current();
      return;
    }
    const { delays, done: end } = lineDelays(say);
    const timers = delays.map((d, i) => setTimeout(() => setShown(i + 1), d));
    timers.push(setTimeout(() => done.current(), end));
    return () => timers.forEach(clearTimeout);
  }, [say, instant]);

  const cast = content.stories.cast;
  const speakers = (['companion', 'pip'] as const).filter((w) => say.some(([s]) => s === w));

  return (
    <View style={styles.list}>
      {scene && (
        <FadeIn instant={instant}>
          <View style={styles.scene}>
            {speakers.map((w) => (
              <Image
                key={w}
                source={figures[w]}
                style={styles.figure}
                resizeMode="contain"
                accessible
                accessibilityRole="image"
                accessibilityLabel={cast[w].alt}
                accessibilityIgnoresInvertColors
              />
            ))}
          </View>
        </FadeIn>
      )}
      {say.slice(0, shown).map(([who, line], i) => (
        <FadeIn key={i} instant={instant}>
          <View style={styles.row}>
            {!scene && (
              <Image
                source={faces[who]}
                style={styles.face}
                accessible={false}
                importantForAccessibility="no"
                accessibilityIgnoresInvertColors
              />
            )}
            <View
              style={[styles.bubble, who === 'pip' && styles.pipBubble]}
              accessible
              accessibilityLabel={`${cast[who].name}: ${line}`}
            >
              <Text style={styles.name}>{cast[who].name}</Text>
              <Text style={styles.line}>{line}</Text>
            </View>
          </View>
        </FadeIn>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.gap - 4 },
  scene: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', minHeight: 110 },
  figure: { width: 110, height: 110 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.gap / 2 + 2 },
  face: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.chip },
  bubble: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.row,
    paddingVertical: 12,
    paddingHorizontal: space.gap,
    gap: 2,
  },
  // Pip's bubble: soft sage with a thin line of the brand yellow (an accent only, never behind white text).
  pipBubble: { backgroundColor: colors.chip, borderLeftWidth: 3, borderLeftColor: colors.brandYellow },
  name: { fontSize: type.small, lineHeight: 20, fontFamily: fonts.medium, color: colors.chipText },
  line: { fontSize: type.body, lineHeight: 26, fontFamily: fonts.regular, color: colors.text },
});
