import { router, useFocusEffect } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useRef } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { BigButton } from '@/components/BigButton';
import { LivingFish } from '@/components/BreathOrb';
import { Screen } from '@/components/Screen';
import { content, type FinishedOption } from '@/content/types';
import { colors, space, text } from '@/theme';

// Routing lives in each option's `next` in content.json; anything unexpected goes to a person, the safe side.
const go = (next: FinishedOption['next']) =>
  next === 'home' ? router.dismissTo('/home') : router.push('/talk-to-someone');

// S7. The answer is not saved anywhere.
export default function Finished() {
  const c = content.finished;
  const { width } = useWindowDimensions();
  const question = useRef<ComponentRef<typeof Text>>(null);
  const answered = useRef(false); // the first answer wins; a fast second tap does nothing
  const options = c.options.filter((o) => o.label?.trim()); // content.json is hand-edited

  // Back from Talk to someone returns to this same screen, so the answers must work again.
  useFocusEffect(
    useCallback(() => {
      answered.current = false;
    }, []),
  );

  // Start screen readers on the question once the screen has slid in.
  useEffect(() => {
    const id = setTimeout(() => {
      const tag = Platform.OS !== 'web' && question.current && findNodeHandle(question.current);
      if (tag) AccessibilityInfo.setAccessibilityFocus(tag);
      else AccessibilityInfo.announceForAccessibility(c.prompt);
    }, 500);
    return () => clearTimeout(id);
  }, [c.prompt]);

  const answer = (next: FinishedOption['next']) => {
    if (answered.current) return;
    answered.current = true;
    go(next);
  };

  return (
    <Screen
      calm
      // As in the v3 design: the first answer is the teal one. Both go somewhere kind; neither is wrong.
      actions={options.map((o, i) => (
        <BigButton
          key={`${o.label}-${i}`}
          secondary={i > 0}
          label={o.label}
          hint={o.hint || undefined}
          onPress={() => answer(o.next)}
        />
      ))}
    >
      <View style={styles.hero}>
        <LivingFish width={width} height={260} dropletSize={130} />
      </View>
      <Text ref={question} accessibilityRole="header" style={[text.heading, styles.center]}>
        {c.prompt}
      </Text>
      {!!c.message?.trim() && <Text style={[text.body, styles.center, styles.soft]}>{c.message}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Edge to edge, so the light runs off the screen rather than ending in a line.
  hero: { alignItems: 'center', marginHorizontal: -space.screen, paddingTop: space.screen, paddingBottom: space.gap / 2 },
  center: { textAlign: 'center' },
  soft: { color: colors.muted },
});
