import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Chip } from '@/components/Bits';
import { Screen } from '@/components/Screen';
import { content, type Story } from '@/content/types';
import { fill, storiesFor } from '@/lib/stories';
import { colors, radius, space, text } from '@/theme';

const s = content.stories;
const names = { companion: s.cast.companion.name, pip: s.cast.pip.name };

// Classifier category labels for a story's feelings: the ones it is made for, then the ones it also helps.
const feelingLabels = (story: Story) =>
  [...story.feelings.main, ...story.feelings.also].flatMap((id) =>
    content.classifier.categories.filter((c) => c.id === id).map((c) => c.label),
  );

// Abel's stories, one card each. With ?f= (classifier category ids) the ones for that feeling come first.
export default function Stories() {
  const { f } = useLocalSearchParams<{ f?: string }>();
  const first = storiesFor((f ?? '').split(',').filter(Boolean));
  const ordered = [...first, ...s.list.filter((story) => !first.includes(story))];
  return (
    <Screen back>
      <Text accessibilityRole="header" style={text.heading}>
        {s.ui.listHeading}
      </Text>
      <Text style={[text.body, styles.soft]}>{s.ui.listIntro}</Text>
      <View style={styles.list}>
        {ordered.map((story) => {
          const labels = feelingLabels(story);
          return (
            <Pressable
              key={story.id}
              onPress={() => router.push({ pathname: '/story', params: { id: story.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${story.title}. ${story.intro}. ${s.ui.forFeeling} ${labels.join(', ')}`}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <Text style={text.title}>{story.title}</Text>
              <Text style={[text.body, styles.soft]}>{story.intro}</Text>
              {labels.length > 0 && (
                <View style={styles.chips} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                  {labels.map((label) => (
                    <Chip key={label} label={label} />
                  ))}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <Text style={text.note}>{fill(s.ui.draftNote, names)}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  soft: { color: colors.muted },
  list: { gap: space.gap - 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.screen - 4,
    gap: space.gap / 2,
    minHeight: space.tap,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.gap / 2, marginTop: 4 },
  pressed: { opacity: 0.85 },
});
