import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking } from 'react-native';
import TalkToSomeone from '../../app/talk-to-someone';
import NeedHelp from '../../app/need-help';
import { type Content, content } from '@/content/types';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View };
});
// A private copy of the real content that each test can edit.
jest.mock('@/content/types', () => ({
  content: JSON.parse(JSON.stringify(jest.requireActual('@/content/types').content)),
}));

const shipped: Content = JSON.parse(JSON.stringify(jest.requireActual('@/content/types').content));

beforeEach(() => Object.assign(content, JSON.parse(JSON.stringify(shipped))));
afterEach(() => jest.clearAllMocks());

// Obviously fake test values, never realistic numbers.
const VERIFIED = 'TESTVERIFIED';
const UNVERIFIED = 'TESTUNVERIFIED';

function useMixedContacts() {
  const base = shipped.talkToSomeone.contacts[0];
  content.talkToSomeone.contacts = [
    { ...base, id: 'v', name: 'Verified Person', phone: VERIFIED, verified: true },
    { ...base, id: 'u', name: 'Unverified Person', phone: UNVERIFIED, verified: false },
    { ...base, id: 'e', name: 'Empty Person', phone: '', verified: true },
  ];
  content.needHelp.emergencyNumbers = [{ label: 'Unverified line', number: UNVERIFIED, verified: false }];
  content.needHelp.helplines = [{ label: 'Verified line', number: VERIFIED, verified: true }];
}

describe('S8 Talk to someone', () => {
  test('with the shipped content every Call and Message button is disabled', async () => {
    await render(<TalkToSomeone />);
    const buttons = screen.getAllByRole('button', { name: /^(Call|Message) / });
    expect(buttons.length).toBe(shipped.talkToSomeone.contacts.length * 2);
    buttons.forEach((b) => expect(b).toBeDisabled());
    expect(screen.getAllByText(shipped.talkToSomeone.pending).length).toBe(shipped.talkToSomeone.contacts.length);
  });

  test('a screen reader hears why a button is disabled, and each name is a heading', async () => {
    useMixedContacts();
    await render(<TalkToSomeone />);
    const call = screen.getByRole('button', { name: 'Call Unverified Person' });
    expect(call.props.accessibilityHint).toBe(shipped.talkToSomeone.pending);
    expect(screen.getByRole('header', { name: 'Verified Person' })).toBeOnTheScreen();
  });

  test('only a verified, non-empty contact is tappable', async () => {
    useMixedContacts();
    await render(<TalkToSomeone />);
    expect(screen.getByRole('button', { name: 'Call Verified Person' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Message Verified Person' })).toBeEnabled();
    for (const name of ['Unverified Person', 'Empty Person']) {
      expect(screen.getByRole('button', { name: `Call ${name}` })).toBeDisabled();
      expect(screen.getByRole('button', { name: `Message ${name}` })).toBeDisabled();
    }
    expect(screen.queryByText(new RegExp(UNVERIFIED))).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Call Unverified Person' }));
    expect(Linking.openURL).not.toHaveBeenCalled();
  });
});

describe('S8 with imperfect content from a hand-edited content.json', () => {
  test('no contacts shows a plain empty message, not the "still checking" line', async () => {
    content.talkToSomeone.contacts = [];
    await render(<TalkToSomeone />);
    expect(screen.getByText(shipped.talkToSomeone.noContacts)).toBeOnTheScreen();
    expect(screen.queryByText(shipped.talkToSomeone.pendingWhatNow)).toBeNull();
  });

  test('verified written as the text "true" stays disabled', async () => {
    const base = shipped.talkToSomeone.contacts[0];
    content.talkToSomeone.contacts = [{ ...base, phone: VERIFIED, verified: 'true' as never }];
    await render(<TalkToSomeone />);
    expect(screen.getByRole('button', { name: `Call ${base.name}` })).toBeDisabled();
  });

  test('missing or unknown fields never leave broken text', async () => {
    const base = shipped.talkToSomeone.contacts[0];
    content.talkToSomeone.contacts = [
      { ...base, role: 'youth leader' as never, church: '', cannotHelpWith: '', phone: 501234567 as never },
    ];
    await render(<TalkToSomeone />);
    // As written, both as the group's heading and on the card.
    expect(screen.getByRole('header', { name: 'youth leader' })).toBeOnTheScreen();
    expect(screen.queryByText(/undefined/)).toBeNull();
    expect(screen.queryByText(new RegExp(`${shipped.talkToSomeone.cannotHelpWith}:`))).toBeNull();
  });
});

describe('S8 groups people by role', () => {
  test('pastors and counsellors each get one heading, in that order, with everyone still listed', async () => {
    const base = shipped.talkToSomeone.contacts[0];
    const g = shipped.talkToSomeone.groups;
    content.talkToSomeone.contacts = [
      { ...base, id: 'a', name: 'Counsellor A', role: 'counsellor' },
      { ...base, id: 'b', name: 'Pastor B', role: 'pastor' },
      { ...base, id: 'c', name: 'Counsellor C', role: 'counsellor' },
      { ...base, id: 'd', name: 'Pastor D', role: 'pastor' },
    ];
    await render(<TalkToSomeone />);
    const headings = screen.getAllByRole('header').map((h) => h.props.children);
    const groups = headings.filter((h) => [g.pastor, g.counsellor].includes(h));
    expect(groups).toEqual([g.pastor, g.counsellor]);
    for (const name of ['Pastor B', 'Pastor D', 'Counsellor C', 'Counsellor A'])
      expect(screen.getByRole('button', { name: `Call ${name}` })).toBeOnTheScreen();
    expect(screen.getAllByText(shipped.talkToSomeone.swipeHint)).toHaveLength(2); // both groups have two
  });
});

describe('S9 Need help now', () => {
  test('with no verified numbers at all, nothing is tappable and the pending message shows', async () => {
    content.needHelp.emergencyNumbers = [{ label: 'Unverified line', number: UNVERIFIED, verified: false }];
    content.needHelp.helplines = [];
    await render(<NeedHelp />);
    expect(screen.getByText(shipped.needHelp.pendingMessage)).toBeOnTheScreen();
    const labels = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel);
    expect(labels.sort()).toEqual([shipped.needHelp.home, shipped.needHelp.talk].sort());
  });

  test('the shipped content offers only the verified UAE emergency numbers', async () => {
    await render(<NeedHelp />);
    expect(screen.queryByText(shipped.needHelp.pendingMessage)).toBeNull();
    expect(screen.getByRole('button', { name: 'Call Police, 9 9 9' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Call Ambulance, 9 9 8' })).toBeEnabled();
  });

  test('only verified numbers appear, and unverified ones never show at all', async () => {
    useMixedContacts();
    await render(<NeedHelp />);
    await fireEvent.press(screen.getByRole('button', { name: /^Call Verified line, / }));
    expect(Linking.openURL).toHaveBeenCalledWith(`tel:${VERIFIED}`);
    expect(screen.getByRole('button', { name: /^Call Verified Person, / })).toBeEnabled();
    expect(screen.getByText(`Verified line: ${VERIFIED}`)).toBeOnTheScreen();
    expect(screen.queryByText(new RegExp(UNVERIFIED))).toBeNull();
    expect(screen.queryByText(/Unverified|Empty Person/)).toBeNull();
    expect(screen.queryByText(shipped.needHelp.pendingMessage)).toBeNull();
  });

  test('a failed call shows the number and tells the screen reader', async () => {
    useMixedContacts();
    jest.mocked(Linking.openURL).mockRejectedValueOnce(new Error('no dialler'));
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await render(<NeedHelp />);
    await fireEvent.press(screen.getByRole('button', { name: /^Call Verified line, / }));
    const message = shipped.talkToSomeone.openFailed.replace('{number}', VERIFIED);
    expect(message).toContain(VERIFIED); // the template must keep {number}
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith(message);
  });
});
