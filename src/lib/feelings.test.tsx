import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import CheckIn from '../../app/check-in';
import Results from '../../app/results';
import { content } from '@/content/types';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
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
// The on-phone model can't run in Jest. By default it is "not available" (as in Expo Go); tests swap in answers.
jest.mock('@/lib/embedder', () => ({
  meaningTags: jest.fn(async () => null),
  startEmbedder: jest.fn(),
  embedderStatus: jest.fn(() => ({ state: 'failed', error: 'no native module' })),
  explain: jest.fn(async () => null),
  goldenReport: jest.fn(async () => null),
}));
const { meaningTags } = jest.requireMock('@/lib/embedder') as { meaningTags: jest.Mock };
// The real classifier runs by default; a test can make it unsure to reach the keyword and model fallback.
jest.mock('@/lib/classifier', () => {
  const actual = jest.requireActual('@/lib/classifier');
  return { ...actual, understand: jest.fn(actual.understand) };
});
const { understand } = jest.requireMock('@/lib/classifier') as { understand: jest.Mock };
const unsure = () => understand.mockReturnValueOnce({ kind: 'unsure' });
const category = (id: string) => content.classifier.categories.find((x) => x.id === id)!;

const c = content.checkIn;
const m = content.matching;
const button = (name: string) => screen.getByRole('button', { name });
const results = (f = '', t = '', n = '') => ({ pathname: '/results', params: { f, t, n } });

beforeEach(() => AsyncStorage.clear());
afterEach(() => jest.clearAllMocks());

describe("Abel's check-in", () => {
  test.each(c.chips.map((chip) => [chip.label, chip.feeling]))(
    'tapping the "%s" chip opens its results',
    async (label, id) => {
      await render(<CheckIn />);
      await fireEvent.press(button(label));
      expect(router.push).toHaveBeenCalledWith(results(id));
    },
  );

  test('"I don\'t feel safe right now" always opens Need help now', async () => {
    await render(<CheckIn />);
    await fireEvent.press(button(c.unsafe));
    expect(router.push).toHaveBeenCalledWith('/need-help');
  });

  test('Find is off until something is typed', async () => {
    await render(<CheckIn />);
    expect(button(c.find)).toBeDisabled();
  });

  test('typed words become tags; the text itself never leaves the screen and nothing is saved', async () => {
    const typed = 'I keep panicking about my exams';
    unsure();
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), typed);
    await fireEvent.press(button(c.find));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(results('anxious', 'study')));
    expect(JSON.stringify(jest.mocked(router.push).mock.calls)).not.toContain('panicking');
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
  });

  test('the classifier picks the page: its feelings first, keyword themes kept, the typed text never sent', async () => {
    const typed = "I have no friends here and I'm alone every weekend";
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), typed);
    await fireEvent.press(button(c.find));
    const [href] = jest.mocked(router.push).mock.calls[0] as unknown as [{ params: Record<string, string> }];
    expect(href.params.c).toBe('lonely');
    expect(href.params.f.split(',')[0]).toBe(category('lonely').feelings[0]);
    expect(JSON.stringify(href)).not.toContain('weekend');
    expect(meaningTags).not.toHaveBeenCalled();
  });

  test("the classifier's safety net opens Need help now even without an exact crisis phrase", async () => {
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), "I don't want to exist anymore");
    await fireEvent.press(button(c.find));
    expect(router.push).toHaveBeenCalledWith('/need-help');
  });

  test('a crisis phrase skips the search and opens Need help now', async () => {
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), "honestly I can't go on");
    await fireEvent.press(button(c.find));
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith('/need-help');
  });

  test('with the model ready, meaning tags are added to the keyword tags', async () => {
    unsure();
    meaningTags.mockResolvedValueOnce({ feelings: ['lonely'], themes: ['comparison'], needs: [] });
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), "everyone's moving on without me and I'm stressed");
    await fireEvent.press(button(c.find));
    // keywords: "stressed" and "moving" (change); meaning adds lonely and comparison
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(results('stressed,lonely', 'change,comparison')));
  });

  test('a crisis phrase wins before the model is ever asked', async () => {
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), 'I want to die');
    await fireEvent.press(button(c.find));
    expect(router.push).toHaveBeenCalledWith('/need-help');
    expect(meaningTags).not.toHaveBeenCalled();
  });

  test('if the model fails, the keyword tags are still used', async () => {
    unsure();
    meaningTags.mockRejectedValueOnce(new Error('native crash'));
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), 'so stressed');
    await fireEvent.press(button(c.find));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(results('stressed')));
  });

  test('typed words with no feeling in them ask which is closest, and a choice opens that page', async () => {
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), 'qwerty asdf');
    await fireEvent.press(button(c.find));
    await waitFor(() => expect(screen.getByText(content.classifier.closest)).toBeOnTheScreen());
    expect(router.push).not.toHaveBeenCalled();
    await fireEvent.press(button(category('faith').label));
    const [href] = jest.mocked(router.push).mock.calls[0] as unknown as [{ params: Record<string, string> }];
    expect(href.params).toMatchObject({ c: 'faith', f: category('faith').feelings.join(',') });
  });

  test('"Which is closest?" lists the feelings closest first', async () => {
    understand.mockReturnValueOnce({
      kind: 'unsure',
      ranked: ['faith', 'down', 'lonely'].map((id) => ({ category: category(id), p: 0.1 })),
    });
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), 'something vague');
    await fireEvent.press(button(c.find));
    await waitFor(() => expect(screen.getByText(content.classifier.closest)).toBeOnTheScreen());
    const labels = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel as string);
    const at = (id: string) => labels.indexOf(category(id).label);
    expect(at('faith')).toBeLessThan(at('down'));
    expect(at('down')).toBeLessThan(at('lonely'));
    expect(at('lonely')).toBeLessThan(at('okay'));
  });

  test('"Not quite?" from a page brings Home back with every category to choose from', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ choose: '1' });
    await render(<CheckIn />);
    expect(screen.getByText(content.classifier.closest)).toBeOnTheScreen();
    for (const cat of content.classifier.categories) expect(button(cat.label)).toBeOnTheScreen();
    jest.mocked(useLocalSearchParams).mockReset();
  });

  test('the box is cleared after searching', async () => {
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), 'stressed');
    await fireEvent.press(button(c.find));
    expect(screen.getByLabelText(c.typeLabel).props.value).toBe('');
  });
});

describe('feeling pages', () => {
  const fp = content.feelingPages;
  const tools = content.tools;
  const show = (f = '', t = '', n = '') => jest.mocked(useLocalSearchParams).mockReturnValue({ f, t, n });
  const group = (id: string) => fp.groups.find((g) => g.id === id)!;

  test("every one of Abel's feelings opens exactly one page", () => {
    for (const f of content.taxonomy.feelings) {
      expect(fp.groups.filter((g) => g.feelings.includes(f.id))).toHaveLength(1);
    }
  });

  test('each page offers all three tools once, first tool as in the design', () => {
    for (const g of fp.groups) expect([...g.tools].sort()).toEqual(['breathe', 'reachOut', 'untangle']);
    expect(group('anxious').tools[0]).toBe('breathe');
    expect(group('overwhelmed').tools[0]).toBe('untangle');
    expect(group('low').tools[0]).toBe('reachOut');
    expect(group('okay').tools[0]).toBe('breathe');
  });

  test.each([
    ['anxious', 'anxious'],
    ['afraid', 'anxious'],
    ['stressed', 'overwhelmed'],
    ['lonely', 'low'],
    ['distant-from-god', 'low'],
    ['grateful', 'okay'],
  ])('%s opens the %s page', async (feeling, id) => {
    show(feeling);
    await render(<Results />);
    expect(screen.getByText(group(id).tag)).toBeOnTheScreen();
    expect(screen.getByText(group(id).heading)).toBeOnTheScreen();
  });

  // Abel (2 Dec): a feeling with nothing written yet says so kindly, instead of leaving a gap.
  test('a feeling with no writing says it is coming soon, using what the classifier heard', async () => {
    const angry = category('angry');
    jest.mocked(useLocalSearchParams).mockReturnValue({ f: angry.feelings.join(','), t: '', n: '', c: 'angry' });
    await render(<Results />);
    expect(screen.getByText(fp.noWriting.replace('{label}', angry.soundsLike))).toBeOnTheScreen();
  });

  test('a feeling with writing shows it and no coming-soon line', async () => {
    show('anxious');
    await render(<Results />);
    expect(screen.queryByText(new RegExp(fp.noWritingGeneral.slice(0, 20)))).toBeNull();
    expect(screen.queryByText(new RegExp(fp.noWriting.split('{label}')[1].slice(0, 20)))).toBeNull();
  });

  test.each(['grieving', 'guilty'])('%s now has its own writing', async (feeling) => {
    show(feeling);
    await render(<Results />);
    const writing = content.library.find((i) => i.type === 'reading' && i.tags.feelings.includes(feeling));
    expect(writing).toBeDefined();
    expect(screen.getByText(writing!.title)).toBeOnTheScreen();
  });

  test("a good feeling mixed with a hard one opens the hard one's page", async () => {
    show('stressed,grateful');
    await render(<Results />);
    expect(screen.getByText(group('overwhelmed').heading)).toBeOnTheScreen();
  });

  test('Try this first starts its tool; Or try opens the other two', async () => {
    show('anxious');
    await render(<Results />);
    expect(screen.getByText(fp.tryFirst)).toBeOnTheScreen();
    await fireEvent.press(button(`${fp.start} ${tools.breathe.title}`));
    expect(router.push).toHaveBeenCalledWith('/breathing');
    await fireEvent.press(button(tools.untangle.title));
    expect(router.push).toHaveBeenCalledWith('/untangle');
    await fireEvent.press(button(tools.reachOut.title));
    expect(router.push).toHaveBeenCalledWith('/reach-out'); // Reach Out has its own screen since 11 Nov
  });

  test('the overwhelmed page starts with Untangle', async () => {
    show('stressed');
    await render(<Results />);
    await fireEvent.press(button(`${fp.start} ${tools.untangle.title}`));
    expect(router.push).toHaveBeenCalledWith('/untangle');
  });

  test('matching readings follow under Or try and open their topic', async () => {
    show('anxious');
    await render(<Results />);
    const reading = screen
      .getAllByRole('button')
      .find((b) => (b.props.accessibilityLabel as string)?.startsWith('Anxiety or constant worry'))!;
    await fireEvent.press(reading);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/topic', params: { id: 'anxiety' } });
  });

  test('a page the classifier chose says what it heard, and "Not quite?" goes back to choose', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ f: 'lonely', t: '', n: '', c: 'lonely' });
    await render(<Results />);
    const cl = content.classifier;
    expect(screen.getByText(cl.soundsLike.replace('{label}', category('lonely').soundsLike))).toBeOnTheScreen();
    await fireEvent.press(button(cl.notQuite));
    expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/home', params: { choose: '1' } });
  });

  test('a match that is not sure shows the other close feelings, closest first, and one tap switches', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ f: 'anxious', t: '', n: '', c: 'anxious', r: 'stressed,overwhelmed' });
    await render(<Results />);
    const cl = content.classifier;
    expect(screen.getByText(cl.alsoClose)).toBeOnTheScreen();
    const labels = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel);
    expect(labels.indexOf(category('stressed').label)).toBeLessThan(labels.indexOf(category('overwhelmed').label));
    await fireEvent.press(button(category('stressed').label));
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/results',
      params: { f: category('stressed').feelings.join(','), t: '', n: '', c: 'stressed' },
    });
  });

  test('a heavy match keeps its feeling and adds the quiet line to Need help now', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ f: 'guilty', t: '', n: '', c: 'guilty', h: '1' });
    await render(<Results />);
    const cl = content.classifier;
    await fireEvent.press(button(`${cl.heavyLine} ${cl.heavyLink}`));
    expect(router.push).toHaveBeenCalledWith('/need-help');
  });

  test('typing "I can\'t live with the guilt" opens Guilty with the quiet line, not Need help now', async () => {
    jest.mocked(useLocalSearchParams).mockReset();
    await render(<CheckIn />);
    await fireEvent.changeText(screen.getByLabelText(c.typeLabel), "I can't live with the guilt");
    await fireEvent.press(button(c.find));
    const [href] = jest.mocked(router.push).mock.calls[0] as unknown as [{ params: Record<string, string> }];
    expect(href.params).toMatchObject({ c: 'guilty', h: '1' });
  });

  test('a sure match shows no other feelings', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ f: 'lonely', t: '', n: '', c: 'lonely' });
    await render(<Results />);
    expect(screen.queryByText(content.classifier.alsoClose)).toBeNull();
  });

  test('always says it is not a replacement for professional help', async () => {
    show('sad');
    await render(<Results />);
    expect(screen.getByText(m.notReplacement)).toBeOnTheScreen();
  });

  test('no recognisable feeling opens Breathe, a calm place to start', async () => {
    show('made-up', 'study');
    await render(<Results />);
    expect(screen.getByText('redirect:/breathing')).toBeOnTheScreen();
  });
});

describe('demo model check', () => {
  const { ModelCheck } = require('@/components/ModelCheck');
  const mc = content.demo.modelCheck;

  test('shows why the model is not running', async () => {
    await render(<ModelCheck />);
    expect(screen.getByText(mc.states.failed.replace('{error}', 'no native module'))).toBeOnTheScreen();
  });

  test('a test sentence shows its tags and closest scores', async () => {
    const { explain } = jest.requireMock('@/lib/embedder') as { explain: jest.Mock };
    explain.mockResolvedValueOnce({
      tags: { feelings: ['sad'], themes: ['purpose'], needs: [] },
      top: [{ layer: 'feelings', id: 'sad', score: 0.61 }],
    });
    await render(<ModelCheck />);
    await fireEvent.changeText(screen.getByLabelText(mc.tryLabel), "I don't see the point of anything lately");
    await fireEvent.press(button(mc.run));
    await waitFor(() => expect(screen.getByText(mc.tags.replace('{tags}', 'sad, purpose'))).toBeOnTheScreen());
    expect(screen.getByText(mc.top.replace('{top}', 'sad 0.61'))).toBeOnTheScreen();
  });
});
