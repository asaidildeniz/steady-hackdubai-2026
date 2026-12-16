import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { content } from '@/content/types';
import { helperLogoTap } from '@/lib/secretTaps';
import { colors, fonts, radius, space, text, type } from '@/theme';

// Small shared pieces from the v3 screens.

type ChipProps = { label: string; onPress?: () => void; a11yLabel?: string; selected?: boolean };

export function Chip({ label, onPress, a11yLabel, selected }: ChipProps) {
  if (!onPress) {
    return (
      <View style={[styles.chip, styles.tag]}>
        <Text style={styles.chipText}>{label}</Text>
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
    >
      <Text style={[styles.chipText, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

export function BackButton({ onPress = () => router.back() }: { onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={content.common.back}
      hitSlop={8}
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}
    >
      <Icon name="back" size={22} />
    </Pressable>
  );
}

// The YOUiKI wordmark (rebrand, 2 Dec 2026), bundled so it shows offline. Screen readers hear the name.
const wordmark = require('../../assets/images/youiki-wordmark.png');

// Three quick taps here, then three on the orange fish on Check in, open helper sign-in (hidden from students).
// It still reads as a plain header.
export function LogoRow() {
  return (
    <Pressable
      onPress={helperLogoTap}
      style={styles.logo}
      accessible
      accessibilityRole="header"
      accessibilityLabel={content.home.title}
    >
      <Image source={wordmark} style={styles.wordmark} resizeMode="contain" accessibilityIgnoresInvertColors />
    </Pressable>
  );
}

// At the limit but not a crisis (Abel, 2026-11-20): one quiet line, and one tap to Need help now.
export function HeavyLine() {
  const cl = content.classifier;
  return (
    <Pressable
      onPress={() => router.push('/need-help')}
      accessibilityRole="button"
      accessibilityLabel={`${cl.heavyLine} ${cl.heavyLink}`}
    >
      <Text style={text.note}>
        {cl.heavyLine} <Text style={styles.heavyLink}>{cl.heavyLink}</Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heavyLink: { fontFamily: fonts.medium, color: colors.primary, textDecorationLine: 'underline' },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.chip,
  },
  tag: { alignSelf: 'flex-start', minHeight: 32 },
  chipText: { fontSize: type.small, fontFamily: fonts.medium, color: colors.chipText },
  selected: { backgroundColor: colors.primary },
  selectedText: { color: colors.onPrimary },
  pressed: { opacity: 0.8 },
  back: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { flexDirection: 'row', alignItems: 'center', gap: space.gap / 2 + 4 },
  wordmark: { height: 30, width: 112 }, // the PNG is 448 x 120
});
