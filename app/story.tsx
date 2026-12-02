import { type Href, Redirect, router, useLocalSearchParams } from 'expo-router';
import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { content, type Story } from '@/content/types';
import { fill, storyById } from '@/lib/stories';
import { colors, fonts, radius, space, text, type } from '@/theme';

const s = content.stories;
const names = { companion: s.cast.companion.name, pip: s.cast.pip.name };
// Bundled with the app (copied from Abel's img/characters), so they show offline.
const pip = require('../assets/images/characters/pip.webp');
const companionFace = require('../assets/images/characters/companion-face.webp');
const pipFace = require('../assets/images/characters/pip-face.webp');

const feelingLabels = (story: Story) =>
  [...story.feelings.main, ...story.feelings.also].flatMap((id) =>
    content.classifier.categories.filter((c) => c.id === id).map((c) => c.label),
  );

type CardProps = { title: string; body: string; meta: string; images: ImageSourcePropType[]; onPress: () => void };

function WayCard({ title, body, meta, images, onPress }: CardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body} ${meta}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.figures}>
        {images.map((img, i) => (
          <Image
            key={i}
            source={img}
            style={images.length > 1 ? styles.face : styles.figure}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            accessible={false}
          />
        ))}
      </View>
      <View style={styles.cardText}>
        <Text style={text.title}>{title}</Text>
        <Text style={text.body}>{body}</Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
    </Pressable>
  );
}

// One story: read it on one page, or walk through it step by step. Neither is the default.
export default function StoryChoice() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const story = storyById(id);
  if (!story) return <Redirect href="/stories" />;
  const open = (pathname: '/story-read' | '/story-walk') => router.push({ pathname, params: { id: story.id } });
  return (
    <Screen back>
      <Text accessibilityRole="header" style={text.heading}>
        {story.title}
      </Text>
      <Text style={[text.body, styles.soft]}>{fill(s.ui.forWhen, { feelings: feelingLabels(story).join(', ') })}</Text>
      <Text style={text.note}>{s.ui.howQ}</Text>
      <View style={styles.ways}>
        <WayCard
          title={s.ui.readTitle}
          body={s.ui.readBody}
          meta={fill(s.ui.readMeta, { min: story.read.minutes })}
          images={[pip]}
          onPress={() => open('/story-read')}
        />
        <WayCard
          title={fill(s.ui.walkTitle, names)}
          body={s.ui.walkBody}
          meta={s.ui.walkMeta}
          images={[companionFace, pipFace]}
          onPress={() => open('/story-walk')}
        />
      </View>
      <Pressable
        onPress={() => router.dismissTo('/stories' as Href)}
        accessibilityRole="button"
        accessibilityLabel={s.ui.allStories}
        style={styles.link}
      >
        <Text style={styles.linkText}>{s.ui.allStories}</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  soft: { color: colors.muted },
  ways: { gap: space.gap - 4 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.gap,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.screen - 4,
    minHeight: space.tap,
  },
  figures: { flexDirection: 'row', width: 80, justifyContent: 'center' },
  figure: { width: 72, height: 80 },
  face: { width: 40, height: 40, borderRadius: 20 },
  cardText: { flex: 1, gap: 4 },
  meta: { fontSize: type.small, lineHeight: 20, fontFamily: fonts.medium, color: colors.primary },
  pressed: { opacity: 0.85 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: type.small, fontFamily: fonts.medium, color: colors.muted, textDecorationLine: 'underline' },
});
