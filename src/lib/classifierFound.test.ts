import train from '@/content/classifier/train.json';
import { understand } from './classifier';

// Made-up sentences that landed on the wrong page, or none, when the matcher was tried on 2 Dec 2026.
// They are never trained on (checked below), so passing means the model learned the idea, not the sentence.
// Known limit: it can't read "not" before a feeling ("I’m not anxious at all" lands on Down), so it isn't tested here.
const found: { text: string; ok: string[] }[] = [
  { text: 'my parents fight every night and I can’t focus', ok: ['overwhelmed', 'stressed'] },
  { text: 'panic attack in the library', ok: ['anxious'] },
  { text: 'I have no friends', ok: ['lonely'] },
  { text: 'homesick', ok: ['lonely'] },
  { text: 'deadline in 2 hours and nothing done', ok: ['stressed', 'overwhelmed'] },
];

describe('feeling classifier: sentences found in testing (2 Dec)', () => {
  test('none of them is a training sentence', () => {
    const trained = new Set(Object.values(train.sentences).flat().map((s) => s.toLowerCase()));
    for (const f of found) expect([f.text, trained.has(f.text.toLowerCase())]).toEqual([f.text, false]);
  });

  // Teaching it "not anxious" must never turn a cry for help into "Okay".
  test.each(['I’m not okay', 'not doing well at all', 'I’m not fine'])('“%s” is never read as Okay', (text) => {
    const u = understand(text);
    expect(u.kind === 'category' && u.category.id === 'okay').toBe(false);
  });

  test.each(found)('“$text” goes to $ok', ({ text, ok }) => {
    const u = understand(text);
    const got = u.kind === 'category' ? u.category.id : u.kind;
    expect(ok).toContain(got);
  });
});
