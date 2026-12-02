import { type Href, Redirect, router, useLocalSearchParams } from 'expo-router';
import { BigButton } from '@/components/BigButton';
import { Screen } from '@/components/Screen';
import { StoryRead } from '@/components/StoryRead';
import { content } from '@/content/types';
import { storyById } from '@/lib/stories';

// Read through one story on a single page (Abel's reads.js). Nothing typed, stored or sent.
export default function StoryReadScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const story = storyById(id);
  if (!story) return <Redirect href={'/stories' as Href} />;
  const ui = content.stories.ui;
  return (
    <Screen
      back
      actions={
        <>
          <BigButton
            label={ui.walkInstead}
            onPress={() => router.replace({ pathname: '/story-walk', params: { id: story.id } } as unknown as Href)}
          />
          <BigButton secondary label={ui.allStories} onPress={() => router.dismissTo('/stories' as Href)} />
        </>
      }
    >
      <StoryRead story={story} />
    </Screen>
  );
}
