import { fireEvent, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import FindHelper from '../../app/find-helper';
import { content } from '@/content/types';
import { demo } from '@/lib/demo';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View };
});

const f = content.findHelper;
const roles = content.talkToSomeone.roles;
beforeEach(() => {
  demo.on = true;
});
afterAll(() => {
  demo.on = false;
});

test('the heavy tier skips the pastor-or-counsellor question and offers licensed counsellors only', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ c: 'anxious', h: '1' });
  await render(<FindHelper />);
  expect(screen.getByText(f.heavyNote)).toBeOnTheScreen();
  expect(screen.queryByText(f.whoQ)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: f.find }));
  expect(screen.queryByText(new RegExp(`^${roles.pastor}`))).toBeNull();
  const licensed = content.demo.contacts.filter((p) => p.role === 'counsellor' && p.match?.licensed);
  for (const p of content.demo.contacts.filter((x) => !licensed.includes(x)))
    expect(screen.queryByText(p.name)).toBeNull();
});

test('picking a time says plainly that nothing was sent', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ c: 'faith' });
  await render(<FindHelper />);
  await fireEvent.press(screen.getByRole('button', { name: f.find }));
  await fireEvent.press(screen.getAllByRole('button', { name: /^First available/ })[0]);
  expect(screen.getByText(/Nothing was sent\./)).toBeOnTheScreen();
});

test('nothing can be searched before a topic is chosen', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  await render(<FindHelper />);
  expect(screen.getByRole('button', { name: f.find })).toBeDisabled();
});
