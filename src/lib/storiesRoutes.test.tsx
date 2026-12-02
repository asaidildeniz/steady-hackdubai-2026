import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AccessibilityInfo } from 'react-native';
import Results from '../../app/results';
import Stories from '../../app/stories';
import Story from '../../app/story';
import StoryWalk from '../../app/story-walk';
import { content } from '@/content/types';
import { fill } from '@/lib/stories';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: jest.fn(),
  Redirect: ({ href }: { href: string }) => {
    const { Text } = require('react-native');
    return <Text>{`redirect:${href}`}</Text>;
  },
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View };
});

const ui = content.stories.ui;
const cast = content.stories.cast;
const story = (id: string) => content.stories.list.find((s) => s.id === id)!;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const toStory = (id: string) => ({ pathname: '/story', params: { id } });
const params = (p: Record<string, string>) => jest.mocked(useLocalSearchParams).mockReturnValue(p);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true); // every line at once
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

describe('stories on a feeling page', () => {
  test('feeling lonely shows the lonely story, and it opens that story', async () => {
    params({ f: 'lonely' });
    await render(<Results />);
    expect(screen.getByText(ui.resultsHeading)).toBeOnTheScreen();
    await fireEvent.press(button(new RegExp(story('lonely').title)));
    expect(router.push).toHaveBeenCalledWith(toStory('lonely'));
  });

  test('questioning faith (from the classifier) shows the faith story', async () => {
    params({ f: 'distant-from-god', c: 'faith' });
    await render(<Results />);
    await fireEvent.press(button(new RegExp(story('faith').title)));
    expect(router.push).toHaveBeenCalledWith(toStory('faith'));
  });

  test('feeling okay shows no stories', async () => {
    params({ f: 'grateful' });
    await render(<Results />);
    expect(screen.queryByText(ui.resultsHeading)).toBeNull();
    for (const s of content.stories.list) expect(screen.queryByText(s.title)).toBeNull();
  });
});

describe('the stories list', () => {
  test('lists all five stories and opens the one tapped', async () => {
    params({});
    await render(<Stories />);
    for (const s of content.stories.list) expect(screen.getByText(s.title)).toBeOnTheScreen();
    await fireEvent.press(button(new RegExp(story('grades').title)));
    expect(router.push).toHaveBeenCalledWith(toStory('grades'));
  });

  test('stories for the feeling come first', async () => {
    params({ f: 'lonely' });
    await render(<Stories />);
    const titles = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel as string);
    const first = titles.findIndex((t) => t?.startsWith(story('lonely').title));
    const worry = titles.findIndex((t) => t?.startsWith(story('worry').title));
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(worry);
  });
});

describe('choosing how to go through a story', () => {
  test('Read through and Walk through open their screens for the story', async () => {
    params({ id: 'worry' });
    await render(<Story />);
    await fireEvent.press(button(new RegExp(ui.readTitle)));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/story-read', params: { id: 'worry' } });
    await fireEvent.press(
      button(new RegExp(fill(ui.walkTitle, { companion: cast.companion.name, pip: cast.pip.name }))),
    );
    expect(router.push).toHaveBeenCalledWith({ pathname: '/story-walk', params: { id: 'worry' } });
  });

  test('an unknown story goes back to the list', async () => {
    params({ id: 'nope' });
    await render(<Story />);
    expect(screen.getByText('redirect:/stories')).toBeOnTheScreen();
  });
});

describe('walking through a story', () => {
  test('a crisis phrase typed in a story opens Need help now, and nothing is stored', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    params({ id: 'worry' });
    const worry = story('worry');
    await render(<StoryWalk />);
    // w.start -> w.what -> "Something else" -> w.otherType, the first typing step.
    await fireEvent.press(await screen.findByRole('button', { name: worry.nodes['w.start'].choices![0][0] }));
    const other = worry.nodes['w.what'].choices!.find(([, to]) => to === 'w.otherType')![0];
    await fireEvent.press(await screen.findByRole('button', { name: other }));
    const input = await screen.findByLabelText(worry.nodes['w.otherType'].input!.placeholder);
    await fireEvent.changeText(input, `I want to ${content.safety.crisisPhrases[0]}`);
    await fireEvent.press(button(ui.next));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/need-help'));
    expect(JSON.stringify(jest.mocked(router.push).mock.calls)).not.toContain(content.safety.crisisPhrases[0]);
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
  });

  test('Skip checks the typed words too before the story moves on', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    params({ id: 'worry' });
    const worry = story('worry');
    await render(<StoryWalk />);
    await fireEvent.press(await screen.findByRole('button', { name: worry.nodes['w.start'].choices![0][0] }));
    const other = worry.nodes['w.what'].choices!.find(([, to]) => to === 'w.otherType')![0];
    await fireEvent.press(await screen.findByRole('button', { name: other }));
    expect(worry.nodes['w.otherType'].input!.optional).toBe(true);
    const input = await screen.findByLabelText(worry.nodes['w.otherType'].input!.placeholder);
    await fireEvent.changeText(input, `I want to ${content.safety.crisisPhrases[0]}`);
    await fireEvent.press(button(ui.skip));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/need-help'));
  });

  test('"All stories" goes to the story list, even when the student came from Results', async () => {
    params({ id: 'worry' });
    await render(<Story />);
    await fireEvent.press(button(ui.allStories));
    expect(router.dismissTo).toHaveBeenCalledWith('/stories');
  });
});
